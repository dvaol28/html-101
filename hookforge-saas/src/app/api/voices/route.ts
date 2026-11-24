import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AIError, analyzeWritingStyle } from "@/lib/anthropic";
import { getUsage } from "@/lib/usage";
import { CreateVoiceSchema, type ApiError, type BrandVoice } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_VOICES = 10;

function fail(status: number, body: ApiError) {
  return NextResponse.json(body, { status });
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, { error: "Please sign in.", code: "UNAUTHORIZED" });

  const { data, error } = await supabase.from("brand_voices").select("*").order("created_at", { ascending: false });
  if (error) return fail(500, { error: "Couldn't load your Brand Voices." });
  return NextResponse.json({ voices: (data ?? []) as BrandVoice[] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, { error: "Please sign in.", code: "UNAUTHORIZED" });

  const usage = await getUsage(supabase, user.id);
  if (!usage.isPro) {
    return fail(402, { error: "Custom Brand Voices are part of HookForge Pro ($9.90/mo).", code: "PAYWALL" });
  }

  const parsed = CreateVoiceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(400, { error: parsed.error.issues[0]?.message ?? "Invalid request.", code: "INVALID" });
  }

  const { count } = await supabase.from("brand_voices").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAX_VOICES) {
    return fail(400, { error: `You can keep up to ${MAX_VOICES} Brand Voices. Delete one to add another.`, code: "INVALID" });
  }

  try {
    const styleGuide = await analyzeWritingStyle(parsed.data.samples);
    const { data, error } = await supabase
      .from("brand_voices")
      .insert({ user_id: user.id, name: parsed.data.name, samples: parsed.data.samples, style_guide: styleGuide })
      .select("*")
      .single();
    if (error || !data) return fail(500, { error: "Couldn't save your Brand Voice. Please try again." });
    return NextResponse.json({ voice: data as BrandVoice });
  } catch (error) {
    if (error instanceof AIError) return fail(error.status, { error: error.message, code: "AI_ERROR" });
    console.error("[voices] unexpected error", error);
    return fail(500, { error: "Something went wrong while analyzing your writing.", code: "AI_ERROR" });
  }
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, { error: "Please sign in.", code: "UNAUTHORIZED" });

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return fail(400, { error: "Missing voice id.", code: "INVALID" });

  const { error, count } = await supabase.from("brand_voices").delete({ count: "exact" }).eq("id", id);
  if (error) return fail(500, { error: "Couldn't delete that Brand Voice." });
  if (!count) return fail(404, { error: "Brand Voice not found.", code: "INVALID" });
  return NextResponse.json({ ok: true });
}
