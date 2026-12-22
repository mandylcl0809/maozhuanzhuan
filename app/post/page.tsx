import { getCurrentUser } from "@/lib/auth";
import PostListingForm from "@/components/PostListingForm";

export const dynamic = 'force-dynamic'

export default async function PostPage() {
  const user = await getCurrentUser()
  const profile = user
    ? { whatsapp: user.whatsapp, wechat_id: user.wechat_id, district: user.district }
    : null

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
