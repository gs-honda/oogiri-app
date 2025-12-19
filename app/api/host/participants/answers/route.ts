import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireHost } from "@/lib/hostAuth";

export async function POST(req: Request) {
  const body = await req.json();
  const eventId = String(body.eventId ?? "");
  const token = String(body.token ?? "");
  const participantId = String(body.participantId ?? "");

  try {
    await requireHost(eventId, token);
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: answers, error } = await supabaseAdmin
    .from("answers")
    .select("id,body,is_featured,created_at,prompt_id")
    .eq("event_id", eventId)
    .eq("participant_id", participantId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: prompts } = await supabaseAdmin
    .from("prompts")
    .select("id,text")
    .eq("event_id", eventId);

  const promptMap = new Map((prompts ?? []).map((p) => [p.id, p.text]));
  const rows = (answers ?? []).map((a) => ({ ...a, prompt_text: promptMap.get(a.prompt_id) ?? "？" }));

  return NextResponse.json({ answers: rows });
}
