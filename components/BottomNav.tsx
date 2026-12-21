"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = {
  href: string;
  label: string;
  icon: React.ReactNode;
  match: (path: string) => boolean;
};

const ICONS = {
  home: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9.5 21v-6.5h5V21" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  ),
  sell: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14" />
      <circle cx="12" cy="12" r="9" />
    </svg>
  ),
  bell: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  ),
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  ),
};

export default function BottomNav({ userId, notifyCount = 0 }: { userId: string | null; notifyCount?: number }) {
  const pathname = usePathname();

  const tabs: Tab[] = [
    {
      href: "/",
      label: "主頁",
      icon: ICONS.home,
      match: (p) => p === "/" || p.startsWith("/listings/"),
    },
    {
      href: "/search",
      label: "查找",
      icon: ICONS.search,
      match: (p) => p.startsWith("/search"),
    },
    {
      href: "/post",
      label: "賣野",
      icon: ICONS.sell,
      match: (p) => p.startsWith("/post"),
    },
    {
      href: "/notifications",
      label: "通知",
      icon: ICONS.bell,
      match: (p) => p.startsWith("/notifications"),
    },
    {
      href: userId ? `/users/${userId}` : "/login",
      label: "我的",
      icon: ICONS.user,
      match: (p) => p.startsWith("/users/") || p === "/mine" || p === "/login",
    },
  ];

  return (
    <nav className="bottom-nav" aria-label="主要功能">
      {tabs.map((tab) => {
        const active = tab.match(pathname);
        const isSell = tab.label === "賣野";
        return (
          <Link
            key={tab.label}
            href={tab.href}
            className={`bottom-nav-item ${active ? "active" : ""} ${isSell ? "sell" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="bn-icon">
              {tab.icon}
              {tab.label === "通知" && notifyCount > 0 && (
                <span className="bn-badge">{notifyCount > 9 ? "9+" : notifyCount}</span>
              )}
            </span>
            <span className="bn-label">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
