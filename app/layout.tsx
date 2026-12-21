import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import PwaRegister from "@/components/PwaRegister";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "毛轉轉 — 香港寵物二手市集",
  description: "香港寵物用品二手買賣平台。轉讓閒置用品，給毛孩一個更好的家。",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "毛轉轉", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fff9f5",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 通知紅點：近 7 日收到的評價
  let notifyCount = 0;
  if (user) {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { count } = await supabase
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("reviewee_id", user.id)
      .gte("created_at", since);
    notifyCount = count || 0;
  }

  return (
    <html lang="zh-HK">
      <body className="min-h-full flex flex-col app-shell">
        <PwaRegister />
        <Header />
        <main style={{ flex: 1 }}>{children}</main>
        <footer className="site-footer">
          <div>© 2026 毛轉轉 · 香港寵物二手市集</div>
          <div className="foot-note">
            本平台只容許寵物用品交易，嚴禁活體買賣、認養配對或任何形式的動物轉讓。面交請注意安全。
          </div>
        </footer>
        <BottomNav userId={user?.id ?? null} notifyCount={notifyCount} />
      </body>
    </html>
  );
}
