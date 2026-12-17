import { createClient } from "@/lib/supabase/server";
import PostListingForm from "@/components/PostListingForm";

export const dynamic = 'force-dynamic'

export default async function PostPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = user
    ? await supabase.from("profiles").select("whatsapp, wechat_id, district").eq("id", user.id).maybeSingle()
    : { data: null }

  return (
    <div className="container post">
      <h1>刊登物品</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>
        將閒置嘅寵物用品轉讓俾有需要嘅毛孩家庭。
      </p>
      <PostListingForm
        signedIn={!!user}
        defaultWhatsapp={profile?.whatsapp || ""}
        defaultWechatId={profile?.wechat_id || ""}
        defaultDistrict={profile?.district || ""}
        profileId={user?.id || ""}
      />
    </div>
  );
}
