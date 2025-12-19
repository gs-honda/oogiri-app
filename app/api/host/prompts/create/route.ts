import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireHost } from "@/lib/hostAuth";

export async function POST(req: Request) {
  const body = await req.json();
  const eventId = String(body.eventId ?? "");
  const token = String(body.token ?? "");
  const text = String(body.text ?? "").trim();

  if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });

  try {
    await requireHost(eventId, token);
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("prompts")
    .insert({ event_id: eventId, text, is_current: false })
    .select("id,text,created_at")
    .single();

  if (error || !data) return NextResponse.json({ error: error?.message ?? "insert failed" }, { status: 500 });
  return NextResponse.json({ prompt: data });
}
