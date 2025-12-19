"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type ParticipantRow = {
  id: string;
  display_name: string;
  created_at: string;
  answer_count: number;
};

export default function HostParticipantsPage({ params }: { params: { eventId: string } }) {
  const eventId = params.eventId;
  const sp = useSearchParams();
  const token = sp.get("token") ?? "";

  const [rows, setRows] = useState<ParticipantRow[]>([]);
  const [msg, setMsg] = useState("");

  async function load() {
    setMsg("");
    const r = await fetch("/api/host/participants/list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    setRows(j.participants ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ maxWidth: 980, margin: "24px auto", padding: 16, fontFamily: "system-ui" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ fontSize: 22, margin: 0 }}>参加者一覧</h1>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href={`/host/${eventId}?token=${token}`} style={{ textDecoration: "underline" }}>
            ← 主催者トップ
          </Link>
          <button onClick={load} style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #999", cursor: "pointer" }}>
            更新
          </button>
        </div>
      </div>

      {msg && <div style={{ marginTop: 12, color: "#b00" }}>{msg}</div>}

      <div style={{ marginTop: 16, border: "1px solid #ddd", borderRadius: 12, overflow: "hidden" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 120px 200px",
            padding: 12,
            background: "#fafafa",
            borderBottom: "1px solid #eee",
          }}
        >
          <div>名前</div>
          <div style={{ textAlign: "right" }}>回答数</div>
          <div style={{ textAlign: "right" }}>詳細</div>
        </div>

        {rows.map((p) => (
          <div
            key={p.id}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 120px 200px",
              padding: 12,
              borderBottom: "1px solid #eee",
              alignItems: "center",
            }}
          >
            <div style={{ fontSize: 16 }}>{p.display_name}</div>
            <div style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{p.answer_count}</div>
            <div style={{ textAlign: "right" }}>
              <Link href={`/host/${eventId}/participants/${p.id}?token=${token}`} style={{ textDecoration: "underline" }}>
                回答一覧 →
              </Link>
            </div>
          </div>
        ))}

        {rows.length === 0 && <div style={{ padding: 12, opacity: 0.8 }}>まだ参加者がいません（URL生成後、名前入力で反映）</div>}
      </div>
    </div>
  );
}
