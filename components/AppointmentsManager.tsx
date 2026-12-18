"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, Clock, MapPin, Plus, UserRound, XCircle } from "lucide-react";

export type AppointmentItem = {
  id: string;
  title: string;
  doctorOrClinic: string;
  location: string;
  date: string;
  time: string;
  memberName?: string;
  note?: string;
  status: "upcoming" | "completed" | "cancelled";
};

type AppointmentsManagerProps = {
  role: "caregiver" | "elder";
  initialAppointments?: AppointmentItem[];
  members?: { id: string; full_name: string }[];
};

export default function AppointmentsManager({
  role,
  initialAppointments = [],
  members = [],
}: AppointmentsManagerProps) {
  const [appointments, setAppointments] = useState<AppointmentItem[]>(initialAppointments);
  const [title, setTitle] = useState("");
  const [doctorOrClinic, setDoctorOrClinic] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [memberName, setMemberName] = useState(members[0]?.full_name || "");
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function handleAddAppointment(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !date) {
      setErrorMsg("กรุณากรอกหัวนัดหมายและวันที่นัดหมายครับ");
      return;
    }

    setErrorMsg(null);
    const newItem: AppointmentItem = {
      id: `apt-${Date.now()}`,
      title: title.trim(),
      doctorOrClinic: doctorOrClinic.trim() || "แผนกตรวจทั่วไป",
      location: location.trim() || "โรงพยาบาล / คลินิก",
      date,
      time: time || "09:00",
      memberName: role === "caregiver" && memberName.trim() ? memberName.trim() : undefined,
      note: note.trim() || undefined,
      status: "upcoming",
    };

    setAppointments((prev) => [newItem, ...prev]);
    setTitle("");
    setDoctorOrClinic("");
    setLocation("");
    setDate("");
    setTime("09:00");
    setNote("");
  }

  function updateStatus(id: string, status: AppointmentItem["status"]) {
    setAppointments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <section id="tour-appointment-add" className="card lg:col-span-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Plus aria-hidden className="size-5 text-indigo" />
          <h2 className="text-lg font-bold text-navy">เพิ่มรายการนัดหมาย</h2>
        </div>

        <form onSubmit={handleAddAppointment} className="mt-4 space-y-3.5">
          {role === "caregiver" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-navy">
                ผู้สูงอายุที่เข้ารับบริการ
              </label>
              {members.length > 0 ? (
                <select
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.full_name}>
                      {m.full_name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="ระบุชื่อผู้สูงอายุ"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
                />
              )}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-navy">
              หัวนัดหมาย *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น ตรวจติดตามความดันโลหิต"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-navy">
                วันที่นัด *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy">
                เวลา
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-navy">
              แผนก / คลินิก
            </label>
            <input
              type="text"
              value={doctorOrClinic}
              onChange={(e) => setDoctorOrClinic(e.target.value)}
              placeholder="เช่น อายุรกรรมทั่วไป"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-navy">
              สถานที่
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="เช่น โรงพยาบาลใกล้บ้าน ชั้น 2"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-navy">
              หมายเหตุเพิ่มเติม
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น เตรียมสมุดบันทึกความดันหรือผลตรวจเดิม"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-danger">{errorMsg}</p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-95"
          >
            <Plus aria-hidden className="size-4" />
            <span>บันทึกนัดหมาย</span>
          </button>
        </form>
      </section>

      <section id="tour-appointment-list" className="card lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Calendar aria-hidden className="size-5 text-indigo" />
            <h2 className="text-lg font-bold text-navy">รายการนัดหมาย</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-navy">
            {appointments.length} รายการ
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {appointments.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">
              ยังไม่มีรายการนัดหมาย กรอกฟอร์มด้านซ้ายเพื่อเพิ่มนัดหมายแรกได้เลยครับ
            </p>
          ) : (
            appointments.map((apt) => {
              const badgeStyle =
                apt.status === "completed"
                  ? "bg-emerald-100 text-emerald-800"
                  : apt.status === "cancelled"
                  ? "bg-danger-soft text-danger"
                  : "bg-indigo-soft text-navy";

              const statusLabel =
                apt.status === "completed"
                  ? "เสร็จสิ้นแล้ว"
                  : apt.status === "cancelled"
                  ? "ยกเลิกแล้ว"
                  : "รอนัดหมาย";

              return (
                <div
                  key={apt.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-navy">{apt.title}</h3>
                      <p className="mt-0.5 text-xs font-medium text-indigo">
                        {apt.doctorOrClinic}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${badgeStyle}`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar aria-hidden className="size-3.5 text-indigo" />
                      {apt.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock aria-hidden className="size-3.5 text-indigo" />
                      {apt.time} น.
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin aria-hidden className="size-3.5 text-indigo" />
                      {apt.location}
                    </span>
                    {apt.memberName && (
                      <span className="inline-flex items-center gap-1">
                        <UserRound aria-hidden className="size-3.5 text-indigo" />
                        {apt.memberName}
                      </span>
                    )}
                  </div>

                  {apt.note && (
                    <p className="mt-2 rounded-xl bg-white px-3 py-2 text-xs text-ink">
                      {apt.note}
                    </p>
                  )}

                  {apt.status === "upcoming" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => updateStatus(apt.id, "completed")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
                      >
                        <CheckCircle2 aria-hidden className="size-3.5" />
                        <span>ทำเครื่องหมายว่าเสร็จสิ้น</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStatus(apt.id, "cancelled")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-danger/30 bg-white px-3 py-1.5 text-xs font-bold text-danger transition hover:bg-danger-soft"
                      >
                        <XCircle aria-hidden className="size-3.5" />
                        <span>ยกเลิกนัด</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}