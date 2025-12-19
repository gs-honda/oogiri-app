export const metadata = {
  title: "Oogiri App",
  description: "Realtime Oogiri app (Vercel + Supabase)"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
