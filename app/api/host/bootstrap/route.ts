import { NextResponse } from "next/server";
import { requireHost } from "@/lib/hostAuth";

export async function POST(req: Request) {
  const body = await req.json();
  const eventId = String(body.eventId ?? "");
  const token = String(body.token ?? "");

  try {
    const ev = await requireHost(eventId, token);
    return NextResponse.json({ event: ev });
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
}
