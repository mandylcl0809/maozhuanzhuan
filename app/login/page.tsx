import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";

export const dynamic = 'force-dynamic'

export default async function LoginPage() {
  const user = await getCurrentUser()
  if (user) redirect('/')

  return (
    <div className="container post">
      <h1>登入毛轉轉</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>
        登入後就可以刊登物品、收藏同管理你嘅刊登。
      </p>
      <LoginForm />
      <p style={{ textAlign: 'center', marginTop: 18, fontSize: 13 }}>
        <Link href="/" style={{ color: 'var(--primary)' }}>← 返回瀏覽</Link>
      </p>
    </div>
  );
}
