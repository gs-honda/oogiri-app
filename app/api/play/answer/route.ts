import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  const body = await req.json();
  const postToken = String(body.postToken ?? "");
  const participantId = String(body.participantId ?? "");
  const answerBody = String(body.body ?? "").trim();

  if (!postToken || !participantId || !answerBody) {
    return NextResponse.json({ error: "missing fields" }, { status: 400 });
  }

  const { data: participant, error: pErr } = await supabaseAdmin
    .from("participants")
    .select("id,event_id")
    .eq("post_token", postToken)
    .single();

  if (pErr || !participant) return NextResponse.json({ error: "invalid token" }, { status: 401 });
  if (participant.id !== participantId) return NextResponse.json({ error: "participant mismatch" }, { status: 403 });

  const { data: ev } = await supabaseAdmin.from("events").select("ends_at").eq("id", participant.event_id).single();
  if (ev && new Date(ev.ends_at).getTime() < Date.now()) return NextResponse.json({ error: "event ended" }, { status: 403 });

  const { data: prompt } = await supabaseAdmin
    .from("prompts")
    .select("id")
    .eq("event_id", participant.event_id)
    .eq("is_current", true)
    .maybeSingle();

  if (!prompt) return NextResponse.json({ error: "no current prompt" }, { status: 409 });

  const { data: inserted, error: insErr } = await supabaseAdmin
    .from("answers")
    .insert({
      event_id: participant.event_id,
      prompt_id: prompt.id,
      participant_id: participant.id,
      body: answerBody
    })
    .select("id,created_at")
    .single();

  if (insErr || !inserted) return NextResponse.json({ error: insErr?.message ?? "insert failed" }, { status: 500 });

  return NextResponse.json({ ok: true, answerId: inserted.id });
}
