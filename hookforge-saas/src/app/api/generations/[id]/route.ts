import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/usage";
import { UpdateGenerationSchema, type ApiError, type Generation } from "@/lib/types";

function fail(status: number, body: ApiError) {
  return NextResponse.json(body, { status });
}

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, { error: "Please sign in.", code: "UNAUTHORIZED" });

  const parsed = UpdateGenerationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return fail(400, { error: parsed.error.issues[0]?.message ?? "Invalid update.", code: "INVALID" });
  }

  // The status tracker (draft → scheduled → published) is a Pro feature.
  if (parsed.data.status) {
    const usage = await getUsage(supabase, user.id);
    if (!usage.isPro) {
      return fail(402, { error: "The status tracker is part of HookForge Pro ($9.90/mo).", code: "PAYWALL" });
    }
  }

  const update: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.content) {
    update.virality_score = Math.max(0, Math.min(100, Math.round(parsed.data.content.twitter.viralityScore)));
  }

  const { data, error } = await supabase.from("generations").update(update).eq("id", id).select("*").maybeSingle();
  if (error) return fail(500, { error: "Couldn't save your changes." });
  if (!data) return fail(404, { error: "Content pack not found.", code: "INVALID" });
  return NextResponse.json({ generation: data as Generation });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, { error: "Please sign in.", code: "UNAUTHORIZED" });

  const { error, count } = await supabase.from("generations").delete({ count: "exact" }).eq("id", id);
  if (error) return fail(500, { error: "Couldn't delete that content pack." });
  if (!count) return fail(404, { error: "Content pack not found.", code: "INVALID" });
  return NextResponse.json({ ok: true });
}
