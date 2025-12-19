"use client";

import { useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

export default function PlayPage({ params }: { params: { postToken: string } }) {
  const postToken = params.postToken;
  const storageKey = useMemo(() => `oogiri:${postToken}:participant`, [postToken]);

  const [name, setName] = useState("");
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState<string>("");
  const [eventId, setEventId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<{ id: string; text: string } | null>(null);
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<string>("");

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const obj = JSON.parse(saved);
      setName(obj.displayName ?? "");
      setParticipantId(obj.participantId ?? null);
      setEventTitle(obj.eventTitle ?? "");
      setEventId(obj.eventId ?? null);
    }
  }, [storageKey]);

  async function init() {
    setMsg("");
    const r = await fetch("/api/play/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postToken, displayName: name }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "init failed");

    setParticipantId(j.participantId);
    setEventTitle(j.eventTitle);
    setEventId(j.eventId);
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        participantId: j.participantId,
        displayName: name,
        eventTitle: j.eventTitle,
        eventId: j.eventId,
      })
    );
    await refreshPrompt();
  }

  async function refreshPrompt() {
    const r = await fetch("/api/play/current", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postToken }),
    });
    const j = await r.json();
    setPrompt(j.currentPrompt);
    if (j.eventId) setEventId(j.eventId);
  }

  async function submit() {
    setMsg("");
    if (!participantId) return setMsg("まず名前を登録してください");
    if (!prompt) return setMsg("お題がまだ出ていません");
    const r = await fetch("/api/play/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postToken, participantId, body }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "post failed");
    setBody("");
    setMsg("送信しました！");
  }

  // Realtime: prompts の変更で即反映（eventIdが分かったら購読）
  useEffect(() => {
    if (!eventId) return;

    const channel = supabaseBrowser
      .channel(`play:${eventId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "prompts", filter: `event_id=eq.${eventId}` },
        () => refreshPrompt()
      )
      .subscribe();

    return () => {
      supabaseBrowser.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  return (
    <div style={{ maxWidth: 720, margin: "24px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 22, marginBottom: 8 }}>大喜利 投稿</h1>
      <div style={{ opacity: 0.8, marginBottom: 16 }}>{eventTitle ? `イベント：${eventTitle}` : ""}</div>

      {!participantId && (
        <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>まず名前を入力してください（必須）</div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：ほんだ"
            style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #ccc" }}
          />
          <button
            onClick={init}
            style={{ marginTop: 10, padding: "10px 14px", borderRadius: 10, border: "1px solid #333", cursor: "pointer" }}
          >
            はじめる
          </button>
        </div>
      )}

      <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>いまのお題</div>
            <div style={{ fontSize: 18, marginTop: 4 }}>{prompt ? prompt.text : "（まだ出ていません）"}</div>
          </div>
          <button
            onClick={refreshPrompt}
            style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #999", cursor: "pointer", height: 40 }}
          >
            更新
          </button>
        </div>
      </div>

      <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12 }}>
        <div style={{ fontSize: 12, opacity: 0.7 }}>回答（複数OK）</div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="思いついたら送る！"
          rows={4}
          style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #ccc", marginTop: 6 }}
        />
        <button
          onClick={submit}
          style={{ marginTop: 10, padding: "10px 14px", borderRadius: 10, border: "1px solid #333", cursor: "pointer" }}
        >
          送信
        </button>
        {msg && <div style={{ marginTop: 10, color: "#333" }}>{msg}</div>}
      </div>
    </div>
  );
}
