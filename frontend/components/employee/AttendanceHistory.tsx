"use client";

import { useEffect, useState } from "react";
import { CircleX, Clock3, History, ListChecks, Loader2, MapPin, Timer } from "lucide-react";
import { AttendanceSelfies } from "@/components/attendance/AttendanceSelfies";
import {
  attendanceRequest, attendanceStatus, formatAttendanceDate, formatAttendanceDuration, formatAttendanceTime,
  readAttendanceClock, sampleAttendanceClock,
  type AttendanceFetcher, type ClockSample, type Punch, type Today, type Workday,
} from "@/lib/attendance";

const filters = ["Day", "Week", "Month"] as const;
type Filter = (typeof filters)[number];
type HistoryData = { filter: Filter; today: string; records: Workday[]; lateDays: number | null };
const badgeStyles = "rounded-[10px] px-[9px] py-1 text-xs font-bold";
const workModes = {
  on_site: { label: "On-Site", color: "bg-[#edf3fa] text-[#205090]" },
  wfh: { label: "WFH", color: "bg-[#e0f5ea] text-[#126648]" },
  client_site: { label: "Client-Site", color: "bg-[#f3eafe] text-[#694098]" },
};

async function loadHistory(fetcher: AttendanceFetcher, filter: Filter, signal: AbortSignal): Promise<HistoryData> {
  const today = await attendanceRequest<Today>(fetcher, "attendance/today/", { signal });
  const start = new Date(`${today.date}T00:00:00Z`);
  if (filter === "Week") start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
  if (filter === "Month") start.setUTCDate(1);
  const first = start.toISOString().slice(0, 10);

  const query = new URLSearchParams({ period: filter.toLowerCase(), page_size: "40" });
  if (filter === "Month") query.set("month", today.date.slice(0, 7));
  else query.set("date", today.date);

  const data = await attendanceRequest<{ results: { results: Workday[]; summary?: { late_arrival_days?: number } } }>(
    fetcher, `attendance/history/?${query}`, { signal },
  );
  if (!Array.isArray(data.results?.results)) throw new Error("Could not load attendance records. Try again.");

  const days = [...data.results.results];
  const active = today.active_record;
  if (!days.some(record => record.date === today.date) && !active) days.push(today);
  if (active) {
    const matchingPunch = days.findIndex(record =>
      record.date === active.date && record.check_in?.id === active.check_in?.id,
    );
    const index = matchingPunch >= 0 ? matchingPunch : days.findIndex(record =>
      record.date === active.date && !record.check_in && !record.check_out,
    );
    const checkedIn = { ...active, status: "checked_in" };
    if (index < 0) days.push(checkedIn);
    else if (!days[index].check_out) days[index] = checkedIn;
  }

  const records = days.filter(record => record.date >= first && record.date <= today.date)
    .sort((left, right) => {
      const byDate = right.date.localeCompare(left.date);
      if (byDate !== 0) return byDate;
      const leftTime = left.check_in ? Date.parse(left.check_in.timestamp) : -Infinity;
      const rightTime = right.check_in ? Date.parse(right.check_in.timestamp) : -Infinity;
      return leftTime === rightTime ? 0 : rightTime - leftTime;
    });
  return { filter, today: today.date, records, lateDays: data.results.summary?.late_arrival_days ?? null };
}

function workingSeconds(record: Workday, now: number | null) {
  if (!record.check_in) return 0;
  if (["incomplete", "missing_checkout"].includes(record.status)) return record.working_seconds;
  if (record.check_out) return record.working_seconds;
  return now === null ? 0 : Math.max(0, (now - Date.parse(record.check_in.timestamp)) / 1000);
}

function RecordedLocation({ label, punch }: { label: string; punch: Punch | null }) {
  const hasLocation = punch && punch.latitude !== null && punch.longitude !== null && punch.accuracy !== null;
  const address = hasLocation
    ? punch.location?.trim() || `${Number(punch.latitude).toFixed(6)}, ${Number(punch.longitude).toFixed(6)}`
    : "—";
  return <div className="flex min-w-0 flex-col gap-0.5">
    <p className="text-[13px] leading-[18px] text-[#58687d]">{label}</p>
    <p className="flex items-start gap-1.5 break-all text-[13px] leading-[18px] text-slate-900">
      {hasLocation && <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-[#205090]" />}{address}
    </p>
  </div>;
}

export default function AttendanceHistory({ fetcher, attendanceRevision }: {
  fetcher: AttendanceFetcher; attendanceRevision: number;
}) {
  const [filter, setFilter] = useState<Filter>("Week");
  const [refresh, setRefresh] = useState(0);
  const [history, setHistory] = useState<HistoryData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [clock, setClock] = useState<ClockSample | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const reload = () => setRefresh(current => current + 1);
    const onVisible = () => { if (document.visibilityState === "visible") reload(); };
    window.addEventListener("focus", reload);
    window.addEventListener("online", reload);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(onVisible, 60000);
    return () => {
      window.removeEventListener("focus", reload);
      window.removeEventListener("online", reload);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    setLoading(true);
    void loadHistory(fetcher, filter, signal).then(data => {
      if (!signal.aborted) setHistory(data);
    }).catch((failure: Error) => {
      if (!signal.aborted) setError(failure.message);
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [fetcher, filter, attendanceRevision, refresh]);

  useEffect(() => {
    const controller = new AbortController();
    void sampleAttendanceClock(controller.signal).then(sample => {
      if (!controller.signal.aborted) setClock(sample);
    }).catch(() => {});
    return () => controller.abort();
  }, [attendanceRevision, refresh]);

  const current = history?.filter === filter ? history : null;
  const records = current?.records ?? [];
  const running = records.some(record => record.check_in && !record.check_out && !["incomplete", "missing_checkout"].includes(record.status));

  useEffect(() => {
    if (!clock || !running) return;
    const update = () => setNow(readAttendanceClock(clock));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [clock, running]);

  const present = records.filter(record => record.check_in);
  const stats = [
    { label: "Present Days", value: present.length, Icon: ListChecks },
    { label: "Absent Days", value: records.filter(record => !record.check_in && record.status === "absent" && record.date !== current?.today).length, Icon: CircleX },
    { label: "Late Arrivals", value: current?.lateDays ?? "—", Icon: Timer },
    { label: "Total Working Hours", value: formatAttendanceDuration(present.reduce((total, record) => total + workingSeconds(record, now), 0)), Icon: Clock3 },
  ];

  return <div className="min-w-0 space-y-[18px]">
    {current && <section aria-labelledby="employee-attendance-summary" className="space-y-3">
      <h2 id="employee-attendance-summary" className="font-bold text-slate-900">Attendance Summary</h2>
      <dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {stats.map(({ label, value, Icon }) => <div key={label} className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-3">
          <Icon aria-hidden="true" className="size-[19px] text-[#205090]" />
          <dt className="order-last text-[13px] leading-[18px] text-[#58687d]">{label}</dt>
          <dd className="text-[19px] font-bold tabular-nums text-slate-900">{value}</dd>
        </div>)}
      </dl>
    </section>}
    <section aria-labelledby="employee-attendance-history" className="space-y-[13px]" aria-busy={loading}>
      <h2 id="employee-attendance-history" className="flex items-center gap-2 text-[21px] font-bold text-slate-900">
        <History aria-hidden="true" className="size-[21px] text-[#205090]" /> Attendance History
      </h2>
      <div role="group" aria-label="Attendance history period" className="grid grid-cols-3 gap-1 rounded-xl bg-[#edf3fa] p-1">
        {filters.map(option => <button type="button" key={option} aria-pressed={option === filter}
          onClick={() => setFilter(option)}
          className={`min-h-11 rounded-[9px] px-2 text-sm font-semibold ${option === filter ? "bg-[#205090] text-white" : "text-[#205090]"}`}>
          {option}
        </button>)}
      </div>
      {error && <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <p role="alert" className="text-red-700">{error}</p>
        <button type="button" className="font-semibold text-[#205090] underline" onClick={() => setRefresh(value => value + 1)}>Retry</button>
      </div>}
      {loading && !current && <p role="status" className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-[13px] text-[#58687d]">
        <Loader2 aria-hidden="true" className="size-4 animate-spin text-[#205090]" /> Loading attendance records…
      </p>}
      {current && records.length === 0 && <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-4 text-center">
        <p className="text-sm font-bold text-slate-900">No attendance records</p>
        <p className="text-[13px] leading-[18px] text-[#58687d]">Confirmed attendance for this period will appear here.</p>
      </div>}
      {records.length > 0 && <ul className="grid grid-cols-1 gap-2.5">
        {records.map((record, index) => {
          const mode = workModes[record.check_in?.work_mode ?? record.check_out?.work_mode ?? "on_site"] ?? workModes.on_site;
          const metrics = [
            { label: "Check In", value: formatAttendanceTime(record.check_in?.timestamp) },
            { label: "Check Out", value: formatAttendanceTime(record.check_out?.timestamp) },
            { label: "Working Hours", value: formatAttendanceDuration(workingSeconds(record, now)) },
          ];
          return <li key={`${record.date}-${record.check_in?.id ?? record.check_out?.id ?? `unpunched-${index}`}`} className="min-w-0 space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <time dateTime={record.date} className="text-sm font-bold text-slate-900">{formatAttendanceDate(Date.parse(`${record.date}T00:00:00Z`))}</time>
              <div className="flex flex-wrap gap-1">
                <span className={`${badgeStyles} ${mode.color}`}>{mode.label}</span>
                <span className={`${badgeStyles} bg-[#edf3fa] text-[#205090]`}>{attendanceStatus(record)}</span>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-2">
              {metrics.map(({ label, value }) => <div key={label} className="space-y-0.5">
                <dt className="text-[13px] leading-[18px] text-[#58687d]">{label}</dt>
                <dd className="text-[13px] font-semibold tabular-nums text-slate-900">{value}</dd>
              </div>)}
            </dl>
            <AttendanceSelfies fetcher={fetcher} row={record}>
              <div className="grid gap-1.5 border-t border-slate-200 pt-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <RecordedLocation label="Check In location" punch={record.check_in} />
                <RecordedLocation label="Check Out location" punch={record.check_out} />
              </div>
            </AttendanceSelfies>
          </li>;
        })}
      </ul>}
    </section>
  </div>;
}
