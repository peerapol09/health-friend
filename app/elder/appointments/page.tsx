import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Shell from "@/components/Shell";
import AppointmentsManager from "@/components/AppointmentsManager";
import { requireUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ElderAppointmentsPage() {
  const { sb, user } = await requireUser();

  const { data: profile } = await sb
    .from("profiles")
    .select("full_name, role, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const resolvedName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "ผู้ใช้งาน";

  const resolvedAvatar =
    profile?.avatar_url || user.user_metadata?.avatar_url || null;

  return (
    <Shell
      title="นัดหมายของฉัน"
      profile={{
        full_name: resolvedName,
        role: profile?.role,
        avatar_url: resolvedAvatar,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/elder/dashboard" className="btn-soft !py-2 !text-xs">
          <ArrowLeft aria-hidden className="size-4" />
          <span>กลับไปหน้าหลัก</span>
        </Link>
      </div>

      <AppointmentsManager role="elder" />
    </Shell>
  );
}