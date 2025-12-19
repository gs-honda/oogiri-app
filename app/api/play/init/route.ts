import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  const body = await req.json();
  const postToken = String(body.postToken ?? "");
  const displayName = String(body.displayName ?? "").trim();

  if (!postToken || !displayName) {
    return NextResponse.json({ error: "postToken and displayName required" }, { status: 400 });
  }

  const { data: participant, error: pErr } = await supabaseAdmin
    .from("participants")
    .select("id,event_id,display_name,post_token")
    .eq("post_token", postToken)
    .single();

  if (pErr || !participant) return NextResponse.json({ error: "invalid token" }, { status: 401 });

  const { error: uErr } = await supabaseAdmin
    .from("participants")
    .update({ display_name: displayName })
    .eq("id", participant.id);

  if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });

  const { data: ev, error: eErr } = await supabaseAdmin
    .from("events")
    .select("ends_at,title")
    .eq("id", participant.event_id)
    .single();

  if (eErr || !ev) return NextResponse.json({ error: "event not found" }, { status: 404 });
  if (new Date(ev.ends_at).getTime() < Date.now()) return NextResponse.json({ error: "event ended" }, { status: 403 });

  return NextResponse.json({
    participantId: participant.id,
    eventId: participant.event_id,
    eventTitle: ev.title,
    displayName
  });
}
