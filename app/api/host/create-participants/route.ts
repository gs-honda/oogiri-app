import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireHost } from "@/lib/hostAuth";
import { randomToken } from "@/lib/tokens";

export async function POST(req: Request) {
  const body = await req.json();
  const eventId = String(body.eventId ?? "");
  const token = String(body.token ?? "");
  const count = Math.min(200, Math.max(1, Number(body.count ?? 1)));

  try {
    await requireHost(eventId, token);
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const base = process.env.APP_BASE_URL ?? "http://localhost:3000";

  const rows = Array.from({ length: count }).map(() => ({
    event_id: eventId,
    display_name: "（未入力）",
    post_token: randomToken(24),
  }));

  const { data, error } = await supabaseAdmin.from("participants").insert(rows).select("id,post_token");

  if (error || !data) return NextResponse.json({ error: error?.message ?? "insert failed" }, { status: 500 });

  const urls = data.map((p) => `${base}/play/${p.post_token}`);
  return NextResponse.json({ urls });
}
