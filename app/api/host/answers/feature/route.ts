import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireHost } from "@/lib/hostAuth";

export async function POST(req: Request) {
  const body = await req.json();
  const eventId = String(body.eventId ?? "");
  const token = String(body.token ?? "");
  const answerId = String(body.answerId ?? "");
  const isFeatured = Boolean(body.isFeatured);

  try {
    await requireHost(eventId, token);
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { error } = await supabaseAdmin
    .from("answers")
    .update({ is_featured: isFeatured, featured_at: isFeatured ? new Date().toISOString() : null })
    .eq("id", answerId)
    .eq("event_id", eventId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
