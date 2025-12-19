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

  const { data: parts, error } = await supabaseAdmin
    .from("participants")
    .select("id,display_name,created_at")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: answers } = await supabaseAdmin
    .from("answers")
    .select("participant_id")
    .eq("event_id", eventId);

  const counts = new Map<string, number>();
  for (const a of answers ?? []) {
    counts.set(a.participant_id, (counts.get(a.participant_id) ?? 0) + 1);
  }

  const rows = (parts ?? []).map((p) => ({ ...p, answer_count: counts.get(p.id) ?? 0 }));
  return NextResponse.json({ participants: rows });
}
