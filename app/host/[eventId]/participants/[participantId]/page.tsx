"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

type AnswerRow = {
  id: string;
  body: string;
  is_featured: boolean;
  created_at: string;
  prompt_text: string;
};

export default function HostParticipantAnswersPage({ params }: { params: { eventId: string; participantId: string } }) {
  const eventId = params.eventId;
  const participantId = params.participantId;
  const sp = useSearchParams();
  const token = sp.get("token") ?? "";

  const [answers, setAnswers] = useState<AnswerRow[]>([]);
  const [msg, setMsg] = useState("");

  async function load() {
    setMsg("");
    const r = await fetch("/api/host/participants/answers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token, participantId }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    setAnswers(j.answers ?? []);
  }

  async function toggleFeatured(answerId: string, next: boolean) {
    setMsg("");
    const r = await fetch("/api/host/answers/feature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token, answerId, isFeatured: next }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    await load();
  }

  useEffect(() => {
    load();

    const channel = supabaseBrowser
      .channel(`host-participant:${eventId}:${participantId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "answers", filter: `event_id=eq.${eventId}` },
        (payload) => {
          // participantIdの回答だけに限定して更新したいが、payload.newがないケースもあるため、簡潔に再読込
          load();
        }
      )
      .subscribe();

    return () => {
      supabaseBrowser.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ maxWidth: 980, margin: "24px auto", padding: 16, fontFamily: "system-ui" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ fontSize: 22, margin: 0 }}>参加者の回答一覧</h1>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href={`/host/${eventId}/participants?token=${token}`} style={{ textDecoration: "underline" }}>
            ← 参加者一覧
          </Link>
          <button onClick={load} style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #999", cursor: "pointer" }}>
            更新
          </button>
        </div>
      </div>

      {msg && <div style={{ marginTop: 12, color: "#b00" }}>{msg}</div>}

      <div style={{ marginTop: 16, border: "1px solid #ddd", borderRadius: 12, padding: 12 }}>
        {answers.map((a) => (
          <div key={a.id} style={{ borderTop: "1px solid #eee", padding: "12px 0" }}>
            <div style={{ fontSize: 12, opacity: 0.75 }}>お題：{a.prompt_text}</div>
            <div style={{ fontSize: 20, marginTop: 6 }}>{a.body}</div>

            <div style={{ marginTop: 8, display: "flex", gap: 10, alignItems: "center" }}>
              <button
                onClick={() => toggleFeatured(a.id, !a.is_featured)}
                style={{ padding: "6px 10px", borderRadius: 10, border: "1px solid #333", cursor: "pointer" }}
              >
                {a.is_featured ? "ピックアップ解除" : "ピックアップ"}
              </button>
              {a.is_featured && <span style={{ fontSize: 12, opacity: 0.8 }}>★ スクリーン表示対象</span>}
            </div>
          </div>
        ))}

        {answers.length === 0 && <div style={{ opacity: 0.8 }}>この参加者はまだ回答していません。</div>}
      </div>
    </div>
  );
}
