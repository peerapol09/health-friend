import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Shell from "@/components/Shell";
import AppointmentsManager from "@/components/AppointmentsManager";
import { requireUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CaregiverAppointmentsPage() {
  const { sb, user } = await requireUser();

  const [{ data: profile }, { data: members }] = await Promise.all([
    sb
      .from("profiles")
      .select("full_name, role, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    sb
      .from("managed_members")
      .select("id, full_name, relationship")
      .eq("caregiver_id", user.id)
      .order("created_at", { ascending: true }),
  ]);

  const resolvedName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "ผู้ใช้งาน";

  const resolvedAvatar =
    profile?.avatar_url || user.user_metadata?.avatar_url || null;

  return (
    <Shell
      title="นัดหมายพบแพทย์"
      profile={{
        full_name: resolvedName,
        role: profile?.role,
        avatar_url: resolvedAvatar,
      }}
      managedMembers={members ?? []}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/caregiver/dashboard" className="btn-soft !py-2 !text-xs">
          <ArrowLeft aria-hidden className="size-4" />
          <span>กลับไปหน้าภาพรวม</span>
        </Link>
      </div>

      <AppointmentsManager role="caregiver" members={members ?? []} />
    </Shell>
  );
}