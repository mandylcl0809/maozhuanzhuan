import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AuthButton from "./AuthButton";

export default async function Header() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from('profiles').select('avatar_url').eq('id', user.id).maybeSingle()
    : { data: null };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="logo">
          <span className="logo-mark">🐾</span>
          <span className="logo-text">
            <span className="logo-title">毛<em>轉轉</em></span>
            <span className="logo-subtitle">給閒置用品，找新主人 🐾🐾</span>
          </span>
        </Link>
        <nav className="nav-links">
          <Link href="/">瀏覽</Link>
          <Link href="/search">查找</Link>
          <Link href="/post">刊登</Link>
          {user && <Link href="/notifications">通知</Link>}
          {user && <Link href="/mine">我的刊登</Link>}
        </nav>
        <div className="header-spacer" />
        <div className="header-auth">
          <AuthButton email={user?.email ?? null} userId={user?.id ?? null} avatarUrl={profile?.avatar_url ?? null} />
        </div>
      </div>
    </header>
  );
}
