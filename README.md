# Oogiri App (Next.js + Supabase + Realtime)

## 1. Supabase
1) Supabaseでプロジェクト作成  
2) SQL Editor で `supabase/schema.sql` を実行  
3) Dashboard > Database > Replication > Realtime で `prompts` と `answers` をON

## 2. ローカル起動
```bash
npm i
cp .env.example .env.local
npm run dev
```

## 3. イベント作成（当日用）
`MASTER_ADMIN_TOKEN` を設定した上で、ブラウザで以下を開きます：

`/api/admin/create-event?master=MASTER_ADMIN_TOKEN&title=忘年会大喜利&minutes=240`

返り値のJSONに `hostUrl` と `screenUrl` が入っています。

## 4. 画面
- 参加者: `/play/[postToken]`
- 主催者: `/host/[eventId]?token=HOST_TOKEN`
- スクリーン: `/screen/[eventId]?token=HOST_TOKEN`

## セキュリティ方針
- DBへの書き込み/読み取りは基本API経由（Service Role）
- Realtimeは「変更通知」を受けるだけ（anon key）
