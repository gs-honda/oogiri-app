import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  const body = await req.json();
  const postToken = String(body.postToken ?? "");

  const { data: participant, error: pErr } = await supabaseAdmin
    .from("participants")
    .select("event_id")
    .eq("post_token", postToken)
    .single();

  if (pErr || !participant) return NextResponse.json({ error: "invalid token" }, { status: 401 });

  const { data: prompt } = await supabaseAdmin
    .from("prompts")
    .select("id,text,created_at")
    .eq("event_id", participant.event_id)
    .eq("is_current", true)
    .maybeSingle();

  return NextResponse.json({
    eventId: participant.event_id,
    currentPrompt: prompt ? { id: prompt.id, text: prompt.text } : null
  });
}
