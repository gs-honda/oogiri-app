import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireHost } from "@/lib/hostAuth";

export async function POST(req: Request) {
  const body = await req.json();
  const eventId = String(body.eventId ?? "");
  const token = String(body.token ?? "");
  const promptId = String(body.promptId ?? "");

  try {
    await requireHost(eventId, token);
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { error: offErr } = await supabaseAdmin
    .from("prompts")
    .update({ is_current: false })
    .eq("event_id", eventId)
    .eq("is_current", true);

  if (offErr) return NextResponse.json({ error: offErr.message }, { status: 500 });

  const { error: onErr } = await supabaseAdmin
    .from("prompts")
    .update({ is_current: true })
    .eq("id", promptId)
    .eq("event_id", eventId);

  if (onErr) return NextResponse.json({ error: onErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
