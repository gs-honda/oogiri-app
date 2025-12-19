export default function Home() {
  return (
    <div style={{ maxWidth: 760, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24 }}>Oogiri App</h1>
      <p style={{ opacity: 0.85 }}>
        これは「大喜利」用の当日イベントアプリです。主催者URL（hostUrl）を作成して、参加者URLを配布してください。
      </p>
      <ol style={{ lineHeight: 1.8 }}>
        <li><code>/api/admin/create-event</code> でイベント作成</li>
        <li>返ってきた <code>hostUrl</code> を開く</li>
        <li>参加人数分の投稿URLを生成して配布</li>
      </ol>
    </div>
  );
}
