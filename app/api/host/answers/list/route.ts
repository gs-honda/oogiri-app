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

  const { data, error } = await supabaseAdmin
    .from("answers")
    .select("id,body,is_featured,created_at,prompt_id,participant_id")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: parts } = await supabaseAdmin
    .from("participants")
    .select("id,display_name")
    .eq("event_id", eventId);

  const { data: prompts } = await supabaseAdmin
    .from("prompts")
    .select("id,text,is_current")
    .eq("event_id", eventId);

  const partMap = new Map((parts ?? []).map((p) => [p.id, p.display_name]));
  const promptMap = new Map((prompts ?? []).map((p) => [p.id, p.text]));

  const rows = (data ?? []).map((a) => ({
    ...a,
    participant_name: partMap.get(a.participant_id) ?? "？",
    prompt_text: promptMap.get(a.prompt_id) ?? "？",
  }));

  return NextResponse.json({ answers: rows, prompts: prompts ?? [] });
}
