import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AuthButton from "./AuthButton";

export default async function Header() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="logo">
          <span className="logo-mark">🐾</span>
          <span>毛<em>轉轉</em></span>
        </Link>
        <nav className="nav-links">
          <Link href="/">瀏覽</Link>
          <Link href="/post">刊登</Link>
          {user && <Link href="/mine">我的刊登</Link>}
        </nav>
        <div className="header-spacer" />
        <AuthButton email={user?.email ?? null} userId={user?.id ?? null} />
      </div>
    </header>
  );
}
