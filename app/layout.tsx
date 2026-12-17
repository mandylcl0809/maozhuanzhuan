import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import PwaRegister from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "毛轉轉 — 香港寵物二手市集",
  description: "香港寵物用品二手買賣平台。轉讓閒置用品，給毛孩一個更好的家。",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "毛轉轉", statusBarStyle: "default" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-HK">
      <body className="min-h-full flex flex-col">
        <PwaRegister />
        <Header />
        <main style={{ flex: 1 }}>{children}</main>
        <footer className="site-footer">
          <div>© 2026 毛轉轉 · 香港寵物二手市集</div>
          <div className="foot-note">
            本平台只容許寵物用品交易，嚴禁活體買賣、認養配對或任何形式的動物轉讓。面交請注意安全。
          </div>
        </footer>
      </body>
    </html>
  );
}
