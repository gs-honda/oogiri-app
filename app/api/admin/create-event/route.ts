import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { randomToken } from "@/lib/tokens";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const master = searchParams.get("master") ?? "";
  const title = searchParams.get("title") ?? "Oogiri Event";
  const minutes = Number(searchParams.get("minutes") ?? "180");

  if (!process.env.MASTER_ADMIN_TOKEN) {
    return NextResponse.json({ error: "MASTER_ADMIN_TOKEN missing" }, { status: 500 });
  }
  if (master !== process.env.MASTER_ADMIN_TOKEN) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const host_token = randomToken(24);
  const ends_at = new Date(Date.now() + minutes * 60 * 1000).toISOString();

  const { data, error } = await supabaseAdmin
    .from("events")
    .insert({ title, ends_at, host_token })
    .select("id,host_token")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "insert failed" }, { status: 500 });
  }

  const base = process.env.APP_BASE_URL ?? "http://localhost:3000";
  const hostUrl = `${base}/host/${data.id}?token=${data.host_token}`;
  const screenUrl = `${base}/screen/${data.id}?token=${data.host_token}`;

  return NextResponse.json({ eventId: data.id, hostUrl, screenUrl });
}
