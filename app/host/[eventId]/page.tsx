"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

export default function HostPage({ params }: { params: { eventId: string } }) {
  const eventId = params.eventId;
  const sp = useSearchParams();
  const token = sp.get("token") ?? "";

  const [eventTitle, setEventTitle] = useState("");
  const [count, setCount] = useState(10);
  const [urls, setUrls] = useState<string[]>([]);
  const [promptText, setPromptText] = useState("");
  const [prompts, setPrompts] = useState<any[]>([]);
  const [answers, setAnswers] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  async function bootstrap() {
    const r = await fetch("/api/host/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "unauthorized");
    setEventTitle(j.event.title);
    setMsg("");
    await refreshAnswers();
  }

  async function createParticipants() {
    setMsg("");
    const r = await fetch("/api/host/create-participants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token, count }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    setUrls(j.urls ?? []);
  }

  async function createPrompt() {
    const r = await fetch("/api/host/prompts/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token, text: promptText }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    setPromptText("");
    await refreshAnswers();
  }

  async function switchPrompt(promptId: string) {
    const r = await fetch("/api/host/prompts/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token, promptId }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    await refreshAnswers();
  }

  async function toggleFeatured(answerId: string, next: boolean) {
    const r = await fetch("/api/host/answers/feature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token, answerId, isFeatured: next }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    await refreshAnswers();
  }

  async function refreshAnswers() {
    const r = await fetch("/api/host/answers/list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, token }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "failed");
    setAnswers(j.answers ?? []);
    setPrompts(j.prompts ?? []);
  }

  useEffect(() => {
    bootstrap();

    const channel = supabaseBrowser
      .channel(`host:${eventId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "answers", filter: `event_id=eq.${eventId}` },
        () => refreshAnswers()
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "answers", filter: `event_id=eq.${eventId}` },
        () => refreshAnswers()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "prompts", filter: `event_id=eq.${eventId}` },
        () => refreshAnswers()
      )
      .subscribe();

    return () => {
      supabaseBrowser.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ maxWidth: 980, margin: "24px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 22, marginBottom: 8 }}>主催者画面</h1>
      <div style={{ opacity: 0.8, marginBottom: 16 }}>{eventTitle ? `イベント：${eventTitle}` : ""}</div>

      {msg && <div style={{ marginBottom: 12, color: "#b00" }}>{msg}</div>}

      <section style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>参加者URL生成</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
          <input
            type="number"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            style={{ width: 120, padding: 8, borderRadius: 10, border: "1px solid #ccc" }}
          />
          <button onClick={createParticipants} style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #333", cursor: "pointer" }}>
            生成
          </button>
          <Link href={`/host/${eventId}/participants?token=${token}`} style={{ textDecoration: "underline" }}>
            参加者一覧へ →
          </Link>
          <Link href={`/screen/${eventId}?token=${token}`} style={{ textDecoration: "underline" }}>
            スクリーン表示へ →
          </Link>
        </div>
        {urls.length > 0 && (
          <textarea
            readOnly
            value={urls.join("\n")}
            rows={6}
            style={{ width: "100%", marginTop: 10, padding: 10, borderRadius: 10, border: "1px solid #ccc" }}
          />
        )}
      </section>

      <section style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>お題</h2>
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <input
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            placeholder="お題を入力"
            style={{ flex: 1, minWidth: 240, padding: 10, borderRadius: 10, border: "1px solid #ccc" }}
          />
          <button onClick={createPrompt} style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #333", cursor: "pointer" }}>
            追加
          </button>
        </div>
        <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 8 }}>
          {prompts.map((p) => (
            <button
              key={p.id}
              onClick={() => switchPrompt(p.id)}
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid #999",
                cursor: "pointer",
                background: p.is_current ? "#111" : "#fff",
                color: p.is_current ? "#fff" : "#111",
              }}
              title="これを今のお題にする"
            >
              {p.is_current ? "★ " : ""}
              {p.text}
            </button>
          ))}
        </div>
      </section>

      <section style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>回答一覧</h2>
          <button onClick={refreshAnswers} style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #999", cursor: "pointer" }}>
            手動更新
          </button>
        </div>

        <div style={{ marginTop: 10 }}>
          {answers.map((a) => (
            <div key={a.id} style={{ borderTop: "1px solid #eee", padding: "10px 0" }}>
              <div style={{ fontSize: 12, opacity: 0.7 }}>
                {a.participant_name} / お題：{a.prompt_text}
              </div>
              <div style={{ fontSize: 18, marginTop: 4 }}>{a.body}</div>
              <button
                onClick={() => toggleFeatured(a.id, !a.is_featured)}
                style={{ marginTop: 6, padding: "6px 10px", borderRadius: 10, border: "1px solid #333", cursor: "pointer" }}
              >
                {a.is_featured ? "ピックアップ解除" : "ピックアップ"}
              </button>
            </div>
          ))}
          {answers.length === 0 && <div style={{ opacity: 0.8, padding: "10px 0" }}>まだ回答がありません。</div>}
        </div>
      </section>
    </div>
  );
}
