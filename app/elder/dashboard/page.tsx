import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  HeartPulse,
  Pill,
} from "lucide-react";
import Shell from "@/components/Shell";
import { requireUser } from "@/lib/supabase/server";

// บังคับให้เรนเดอร์แบบ dynamic เพื่อแสดงข้อมูลยาและนัดหมายล่าสุดเสมอ
export const dynamic = "force-dynamic";

type MedicationRow = {
  id: string;
  medicine_name: string;
  dosage: string | null;
  times: string[] | null;
  is_active?: boolean | null;
};

type AppointmentRow = {
  id: string;
  hospital_name: string | null;
  doctor_name: string | null;
  appointment_date: string;
  notes: string | null;
};

// แยกชื่อยาหลักกับรายละเอียดเสริมออกจาก medicine_name
function parseMedRow(row: MedicationRow) {
  const fullName = row.medicine_name ?? "";
  const [cleanName, ...rest] = fullName.split(" — ");
  const extra = rest.join(" — ");
  return {
    id: row.id,
    name: cleanName || fullName,
    dosage: row.dosage,
    timeSlots: Array.isArray(row.times) ? row.times : [],
    extra,
  };
}

// ค้นหามื้อยาถัดไปจากเวลาปัจจุบัน (หากเลยมื้อสุดท้ายของวันนี้แล้ว จะชี้ไปมื้อแรกของวันถัดไป)
function getNextDoseInfo(medications: MedicationRow[]): {
  medName: string;
  timeLabel: string;
  subLabel: string;
} {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const candidates: {
    medName: string;
    slot: string;
    minutes: number;
    dosage?: string | null;
  }[] = [];

  for (const row of medications) {
    const med = parseMedRow(row);
    for (const rawSlot of med.timeSlots) {
      const match = String(rawSlot).trim().match(/^(\d{1,2}):(\d{2})/);
      if (!match) continue;
      const hh = Number(match[1]);
      const mm = Number(match[2]);
      if (hh >= 0 && hh < 24 && mm >= 0 && mm < 60) {
        candidates.push({
          medName: med.name,
          slot: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
          minutes: hh * 60 + mm,
          dosage: med.dosage,
        });
      }
    }
  }

  if (candidates.length === 0) {
    return {
      medName: "ยังไม่มีตารางยา",
      timeLabel: "–",
      subLabel: "เพิ่มรายการยาเพื่อรับการแจ้งเตือน",
    };
  }

  candidates.sort((a, b) => a.minutes - b.minutes);

  const upcomingToday = candidates.find((c) => c.minutes >= nowMinutes);
  const target = upcomingToday ?? candidates[0];

  return {
    medName: target.medName,
    timeLabel: `${target.slot} น.`,
    subLabel: upcomingToday
      ? target.dosage
        ? `วันนี้ · ครั้งละ ${target.dosage}`
        : "มื้อถัดไปวันนี้"
      : `พรุ่งนี้ · ${target.dosage ? `ครั้งละ ${target.dosage}` : "มื้อแรกของวัน"}`,
  };
}

// คัดกรองรายการยาที่มีคำแนะนำหรือเงื่อนไขพิเศษเพื่อแสดงเตือน
function getSpecialMedInfo(medications: MedicationRow[]): {
  title: string;
  detail: string;
} {
  const specialKeywords = [
    "ก่อนอาหาร",
    "ท้องว่าง",
    "ก่อนนอน",
    "ฉีด",
    "พ่น",
    "พิเศษ",
    "ระวัง",
  ];

  for (const row of medications) {
    const med = parseMedRow(row);
    const text = `${med.name} ${med.dosage ?? ""} ${med.extra}`;
    if (specialKeywords.some((kw) => text.includes(kw))) {
      return {
        title: med.name,
        detail: med.extra || med.dosage || "ตรวจสอบวิธีทานก่อนมื้ออาหาร",
      };
    }
  }

  return {
    title: "ไม่มีรายการเฉพาะ",
    detail: "ตรวจสอบฉลากยาหรือคำแนะนำแพทย์ก่อนทาน",
  };
}

export default async function ElderDashboardPage() {
  const { sb, user } = await requireUser();

  // ดึงข้อมูลโปรไฟล์ของผู้ใช้ที่ล็อกอินอยู่
  const { data: profile } = await sb
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  // ดึงรายการยาทั้งหมดของผู้ใช้
  const { data: rawMeds } = await sb
    .from("medications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  // ดึงนัดหมายแพทย์ที่กำลังจะมาถึงลำดับถัดไป
  const { data: nextAppt } = await sb
    .from("appointments")
    .select("*")
    .eq("user_id", user.id)
    .gte("appointment_date", new Date().toISOString())
    .order("appointment_date", { ascending: true })
    .limit(1)
    .maybeSingle();

  const medications = (rawMeds ?? []) as MedicationRow[];
  const appointment = (nextAppt ?? null) as AppointmentRow | null;

  // รวมจำนวนมื้อย่อยทั้งหมดในแต่ละวัน
  const totalSlotsCount = medications.reduce(
    (sum, m) => sum + (Array.isArray(m.times) ? m.times.length : 0),
    0
  );

  const nextDose = getNextDoseInfo(medications);
  const specialMed = getSpecialMedInfo(medications);

  const userName =
    profile?.full_name || user.user_metadata?.full_name || "คุณผู้ใช้งาน";

  return (
    <Shell title="หน้าหลัก" profile={profile}>
      {/* แบนเนอร์ต้อนรับ (เป้าหมาย Tour #tour-elder-welcome) */}
      <div
        id="tour-elder-welcome"
        className="rounded-2xl bg-navy p-4 text-white shadow-lg sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-center gap-2 text-indigo-soft">
          <HeartPulse aria-hidden className="size-4 text-indigo-300 sm:size-6" />
          <span className="text-xs font-semibold tracking-wide sm:text-sm">
            Smart Elder Care
          </span>
        </div>
        <h1 className="mt-1.5 text-lg font-extrabold sm:mt-2 sm:text-3xl">
          สวัสดี, {userName}
        </h1>
        <p className="mt-1 text-xs text-slate-300 sm:text-base">
          ยินดีต้อนรับสู่ระบบติดตามสุขภาพประจำวันและตารางการทานยา
        </p>
      </div>

      {/* การ์ดสรุป 4 ช่อง (เป้าหมาย Tour #tour-elder-stats) */}
      <section
        id="tour-elder-stats"
        aria-label="สรุปการทานยาและนัดหมาย"
        className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
      >
        {/* 1. มื้อยาถัดไป */}
        <div className="card flex flex-col justify-between gap-1.5 border-l-4 border-l-indigo !p-3 sm:gap-2 sm:!p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted sm:text-xs">
            <Clock aria-hidden className="size-3.5 text-indigo sm:size-4" />
            <span>มื้อยาถัดไป</span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-navy sm:text-base">
              {nextDose.medName}
            </p>
            <p className="text-xs font-bold text-indigo sm:text-sm">
              {nextDose.timeLabel}
            </p>
          </div>
          <p className="truncate text-[11px] text-muted sm:text-xs">
            {nextDose.subLabel}
          </p>
        </div>

        {/* 2. สรุปจำนวนมื้อยาวันนี้ */}
        <div className="card flex flex-col justify-between gap-1.5 border-l-4 border-l-ok !p-3 sm:gap-2 sm:!p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted sm:text-xs">
            <CheckCircle2 aria-hidden className="size-3.5 text-ok sm:size-4" />
            <span>ทานแล้ววันนี้</span>
          </div>
          <div>
            <p className="text-base font-extrabold text-navy sm:text-xl">
              {totalSlotsCount > 0 ? `0/${totalSlotsCount} มื้อ` : "0 มื้อ"}
            </p>
          </div>
          <p className="truncate text-[11px] text-muted sm:text-xs">
            {medications.length > 0
              ? `ตั้งเตือนไว้ ${medications.length} รายการยา`
              : "ยังไม่มีรอบเวลาที่ตั้งไว้"}
          </p>
        </div>

        {/* 3. ยานัดพิเศษ / ก่อนอาหาร */}
        <div className="card flex flex-col justify-between gap-1.5 border-l-4 border-l-warn !p-3 sm:gap-2 sm:!p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted sm:text-xs">
            <AlertCircle aria-hidden className="size-3.5 text-warn sm:size-4" />
            <span className="truncate">ยานัดพิเศษ / ก่อนอาหาร</span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-navy sm:text-base">
              {specialMed.title}
            </p>
          </div>
          <p className="line-clamp-2 text-[11px] text-muted sm:text-xs">
            {specialMed.detail}
          </p>
        </div>

        {/* 4. นัดหมอนัดถัดไป */}
        <div className="card flex flex-col justify-between gap-1.5 border-l-4 border-l-navy !p-3 sm:gap-2 sm:!p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted sm:text-xs">
            <Calendar aria-hidden className="size-3.5 text-navy sm:size-4" />
            <span>นัดหมอนัดถัดไป</span>
          </div>
          {appointment ? (
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-navy sm:text-sm">
                {new Date(appointment.appointment_date).toLocaleDateString(
                  "th-TH",
                  {
                    dateStyle: "medium",
                    timeZone: "Asia/Bangkok",
                  }
                )}
              </p>
              <p className="truncate text-[11px] text-muted sm:text-xs">
                {appointment.hospital_name ||
                  appointment.doctor_name ||
                  "นัดหมายพบแพทย์"}
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-extrabold text-navy sm:text-base">
                ยังไม่มีวันนัด
              </p>
            </div>
          )}
          <Link
            href="/elder/appointments"
            className="text-[11px] font-bold text-indigo hover:underline sm:text-xs"
          >
            {appointment ? "ดูรายละเอียดนัดหมาย ➔" : "+ จัดการตารางนัดแพทย์"}
          </Link>
        </div>
      </section>

      {/* ปุ่มเมนูลัดหลัก 3 ปุ่ม (เป้าหมาย Tour #tour-elder-actions) */}
      <section
        id="tour-elder-actions"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
      >
        <Link
          href="/elder/record"
          className="card group flex flex-col items-center justify-center p-4 text-center transition hover:-translate-y-1 hover:border-indigo/40 hover:shadow-lg sm:p-6"
        >
          <div className="flex size-11 items-center justify-center rounded-2xl bg-indigo-soft text-indigo transition group-hover:bg-indigo group-hover:text-white sm:size-14">
            <HeartPulse className="size-5 sm:size-7" />
          </div>
          <h3 className="mt-2.5 text-sm font-bold text-navy sm:mt-4 sm:text-lg">
            บันทึกสุขภาพ
          </h3>
          <p className="mt-0.5 text-[11px] text-muted sm:mt-1 sm:text-xs">
            ความดัน น้ำตาล น้ำหนัก
          </p>
        </Link>

        <Link
          href="/caregiver/medications"
          className="card group flex flex-col items-center justify-center p-4 text-center transition hover:-translate-y-1 hover:border-indigo/40 hover:shadow-lg sm:p-6"
        >
          <div className="flex size-11 items-center justify-center rounded-2xl bg-indigo-soft text-indigo transition group-hover:bg-indigo group-hover:text-white sm:size-14">
            <Pill className="size-5 sm:size-7" />
          </div>
          <h3 className="mt-2.5 text-sm font-bold text-navy sm:mt-4 sm:text-lg">
            ตารางยา/วิตามิน
          </h3>
          <p className="mt-0.5 text-[11px] text-muted sm:mt-1 sm:text-xs">
            {medications.length > 0
              ? `มีตารางยา ${medications.length} รายการ`
              : "รายการยาที่ต้องทานตามเวลา"}
          </p>
        </Link>

        <Link
          href="/elder/appointments"
          className="card group flex flex-col items-center justify-center p-4 text-center transition hover:-translate-y-1 hover:border-indigo/40 hover:shadow-lg sm:p-6"
        >
          <div className="flex size-11 items-center justify-center rounded-2xl bg-indigo-soft text-indigo transition group-hover:bg-indigo group-hover:text-white sm:size-14">
            <Calendar className="size-5 sm:size-7" />
          </div>
          <h3 className="mt-2.5 text-sm font-bold text-navy sm:mt-4 sm:text-lg">
            นัดหมายแพทย์
          </h3>
          <p className="mt-0.5 text-[11px] text-muted sm:mt-1 sm:text-xs">
            วันนัดและสถานที่พบแพทย์
          </p>
        </Link>
      </section>

      {/* รายการยาและวิตามินวันนี้ (เป้าหมาย Tour #tour-elder-meds-preview) */}
      <section id="tour-elder-meds-preview" className="card space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 sm:pb-3">
          <div className="flex items-center gap-2">
            <Pill className="size-4 text-indigo sm:size-5" />
            <h2 className="h2 !mb-0 !text-sm sm:!text-lg">
              รายการยา / วิตามินวันนี้
            </h2>
          </div>
          <Link
            href="/caregiver/medications"
            className="text-[11px] font-bold text-indigo hover:underline sm:text-xs"
          >
            จัดการตารางยา ➔
          </Link>
        </div>

        {medications.length > 0 ? (
          <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
            {medications.map((row) => {
              const med = parseMedRow(row);
              return (
                <div
                  key={med.id}
                  className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 sm:gap-3 sm:p-4"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white text-indigo shadow-sm sm:size-10">
                    <Pill className="size-4 sm:size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-bold text-navy sm:text-base">
                      {med.name}
                    </h4>
                    {med.dosage && (
                      <p className="text-[11px] text-muted sm:text-xs">
                        ทานครั้งละ: {med.dosage}
                      </p>
                    )}
                    {med.extra && (
                      <p className="text-[11px] text-muted sm:text-xs">
                        {med.extra}
                      </p>
                    )}
                    {med.timeSlots.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1 sm:mt-2 sm:gap-1.5">
                        <Clock className="size-3 text-indigo sm:size-3.5" />
                        {med.timeSlots.map((t, idx) => (
                          <span
                            key={idx}
                            className="rounded-lg bg-indigo-soft px-1.5 py-0.5 text-[10px] font-bold text-navy sm:px-2 sm:text-xs"
                          >
                            {t} น.
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-5 text-center sm:p-6">
            <p className="text-xs font-semibold text-muted sm:text-sm">
              ยังไม่มีการตั้งค่าตารางยาหรือวิตามิน
            </p>
            <Link
              href="/caregiver/medications"
              className="btn-soft mt-3 inline-flex !py-2 !text-xs"
            >
              + เพิ่มตารางเตือนกินยา
            </Link>
          </div>
        )}
      </section>
    </Shell>
  );
}