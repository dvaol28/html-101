import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { AIError, atomizeContent, fetchUrlText } from "@/lib/anthropic";
import { FREE_LIMIT, getUsage } from "@/lib/usage";
import { GenerateRequestSchema, type ApiError, type BrandVoice, type Generation } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

function fail(status: number, body: ApiError) {
  return NextResponse.json(body, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, { error: "Please sign in to generate content.", code: "UNAUTHORIZED" });

  const json = await request.json().catch(() => null);
  const parsed = GenerateRequestSchema.safeParse(json);
  if (!parsed.success) {
    return fail(400, { error: parsed.error.issues[0]?.message ?? "Invalid request.", code: "INVALID" });
  }
  const { inputType, input, audience, voiceId } = parsed.data;

  // Load the brand voice first (RLS guarantees it belongs to this user).
  let voice: Pick<BrandVoice, "id" | "name" | "style_guide"> | null = null;
  if (voiceId) {
    const { data } = await supabase.from("brand_voices").select("id, name, style_guide").eq("id", voiceId).maybeSingle();
    if (!data) return fail(404, { error: "That Brand Voice no longer exists.", code: "INVALID" });
    voice = data as Pick<BrandVoice, "id" | "name" | "style_guide">;
  }

  // Custom Brand Voices are a Pro feature.
  const usageBefore = await getUsage(supabase, user.id);
  if (voice && !usageBefore.isPro) {
    return fail(402, { error: "Custom Brand Voices are part of HookForge Pro ($9.90/mo).", code: "PAYWALL" });
  }

  // Atomically reserve a free credit (no-op for Pro). Prevents parallel requests from bypassing the cap.
  const { data: allowed, error: creditError } = await supabase.rpc("consume_generation_credit", {
    p_free_limit: FREE_LIMIT,
  });
  if (creditError) return fail(500, { error: "We couldn't verify your credits. Please try again." });
  if (!allowed) {
    return fail(402, {
      error: `You've used all ${FREE_LIMIT} free content packs. Upgrade to Pro for unlimited generations.`,
      code: "PAYWALL",
    });
  }

  const refund = async () => {
    if (usageBefore.isPro) return;
    try {
      await createAdminClient().rpc("refund_generation_credit", { p_user_id: user.id });
    } catch (e) {
      console.error("[generate] credit refund failed", e);
    }
  };

  try {
    const source = inputType === "url" ? await fetchUrlText(input) : input;
    const pack = await atomizeContent({
      inputType,
      source,
      audience,
      voice: voice ? { name: voice.name, styleGuide: voice.style_guide } : null,
    });

    const { data: generation, error: insertError } = await supabase
      .from("generations")
      .insert({
        user_id: user.id,
        title: pack.title,
        input_type: inputType,
        input_text: input,
        audience: audience || null,
        voice_id: voice?.id ?? null,
        content: pack,
        virality_score: pack.twitter.viralityScore,
        status: "draft",
      })
      .select("*")
      .single();

    if (insertError || !generation) {
      console.error("[generate] insert failed", insertError);
      await refund();
      return fail(500, { error: "Your content was generated but couldn't be saved. Please try again." });
    }

    const usage = await getUsage(supabase, user.id);
    return NextResponse.json({ generation: generation as Generation, usage });
  } catch (error) {
    await refund();
    if (error instanceof AIError) return fail(error.status, { error: error.message, code: "AI_ERROR" });
    console.error("[generate] unexpected error", error);
    return fail(500, { error: "Something went wrong. Your credit was not used.", code: "AI_ERROR" });
  }
}
