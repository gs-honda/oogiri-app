import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireHost } from "@/lib/hostAuth";

export async function POST(req: Request) {
  const body = await req.json();
  const eventId = String(body.eventId ?? "");
  const token = String(body.token ?? "");

  try {
    await requireHost(eventId, token);
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: prompt } = await supabaseAdmin
    .from("prompts")
    .select("id,text")
    .eq("event_id", eventId)
    .eq("is_current", true)
    .maybeSingle();

  const { data: featured } = await supabaseAdmin
    .from("answers")
    .select("id,body,featured_at,participant_id")
    .eq("event_id", eventId)
    .eq("is_featured", true)
    .order("featured_at", { ascending: false })
    .limit(50);

  const { data: parts } = await supabaseAdmin
    .from("participants")
    .select("id,display_name")
    .eq("event_id", eventId);

  const partMap = new Map((parts ?? []).map((p) => [p.id, p.display_name]));

  return NextResponse.json({
    prompt: prompt ? prompt.text : null,
    featured: (featured ?? []).map((f) => ({
      id: f.id,
      body: f.body,
      name: partMap.get(f.participant_id) ?? "？"
    }))
  });
}
