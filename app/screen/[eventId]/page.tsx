"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

export default function ScreenPage({ params }: { params: { eventId: string } }) {
  const eventId = params.eventId;
  const sp = useSearchParams();
  const token = sp.get("token") ?? "";

  const [prompt, setPrompt] = useState<string | null>(null);
  const [featured, setFeatured] = useState<Array<{ id: string; body: string; name: string }>>([]);
  const [msg, setMsg] = useState<string>("");

  async function refresh() {
    const r = await fetch("/api/screen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token }),
    });
    const j = await r.json();
    if (!r.ok) {
      setMsg(j.error ?? "failed");
      return;
    }
    setMsg("");
    setPrompt(j.prompt);
    setFeatured(j.featured ?? []);
  }

  useEffect(() => {
    refresh();

    const channel = supabaseBrowser
      .channel(`screen:${eventId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "prompts", filter: `event_id=eq.${eventId}` },
        () => refresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "answers", filter: `event_id=eq.${eventId}` },
        () => refresh()
      )
      .subscribe();

    return () => {
      supabaseBrowser.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, token]);

  return (
    <div style={{ padding: 24, fontFamily: "system-ui" }}>
      {msg && <div style={{ color: "#b00", marginBottom: 12 }}>{msg}</div>}
      <div style={{ fontSize: 18, opacity: 0.7 }}>いまのお題</div>
      <div style={{ fontSize: 44, marginTop: 8, marginBottom: 24 }}>{prompt ?? "（お題待ち）"}</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {featured.map((f) => (
          <div key={f.id} style={{ border: "1px solid #ddd", borderRadius: 18, padding: 16 }}>
            <div style={{ fontSize: 14, opacity: 0.7 }}>{f.name}</div>
            <div style={{ fontSize: 30, marginTop: 8 }}>{f.body}</div>
          </div>
        ))}
        {featured.length === 0 && <div style={{ opacity: 0.8 }}>ピックアップされた回答がまだありません。</div>}
      </div>
    </div>
  );
}
