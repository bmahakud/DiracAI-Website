"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { History, Loader2, MapPin, Search } from "lucide-react";
import useAuth from "@/hooks/useAuth";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { AttendanceSelfies } from "@/components/attendance/AttendanceSelfies";
import {
  attendanceDate, attendanceRequest, attendanceStatus, formatAttendanceDate, formatAttendanceTime,
  sampleAttendanceClock, type AttendanceFetcher, type AttendanceSession, type Punch, type Workday,
} from "@/lib/attendance";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type AttendanceRow = Omit<Workday, "employee"> & {
  employee?: { id: number; name: string; employee_id: string; department?: string; designation?: string };
  employee_id?: string;
  working_hours?: number | string | null;
  late_arrival?: boolean;
};

const badgeStyles = "rounded-[10px] px-[9px] py-1 text-xs font-bold";
const adminStatusLabels: Record<string, string | undefined> = {
  absent: "Absent",
  pending: "Attendance Pending",
  holiday: "Holiday",
};
const workModes = {
  on_site: { label: "On-Site", color: "bg-[#edf3fa] text-[#205090]" },
  wfh: { label: "WFH", color: "bg-[#e0f5ea] text-[#126648]" },
  client_site: { label: "Client-Site", color: "bg-[#f3eafe] text-[#694098]" },
};

function formatWorkingHours(value: unknown) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return "—";
  const hours = Number(value);
  return Number.isFinite(hours) && hours >= 0 ? hours.toFixed(2) : "—";
}

function RecordedLocation({ label, punch }: { label: string; punch: Punch | null }) {
  return <div className="flex min-w-0 flex-col gap-0.5">
    <p className="text-[13px] leading-[18px] text-[#58687d]">{label}</p>
    {punch?.latitude != null && punch.longitude != null ? <>
      <a target="_blank" rel="noreferrer" className="flex w-fit items-start gap-1.5 break-all text-[13px] leading-[18px] text-[#205090] hover:underline"
        href={`https://maps.google.com/?q=${encodeURIComponent(`${punch.latitude},${punch.longitude}`)}`}>
        <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        {punch.location?.trim() || `${punch.latitude}, ${punch.longitude}`}
      </a>
      <p className="text-xs text-[#58687d]">{punch.latitude}, {punch.longitude}{punch.accuracy != null && ` · ±${punch.accuracy} m`}</p>
    </> : <p className="text-[13px] text-slate-900">—</p>}
  </div>;
}

function CheckoutCorrection({ fetcher, session, day, onSaved }: {
  fetcher: AttendanceFetcher; session: AttendanceSession; day: string; onSaved: () => void;
}) {
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !time || !reason.trim()) return;
    setSaving(true);
    setError("");
    try {
      await attendanceRequest<Workday>(fetcher, `admin/attendance/check-ins/${session.id}/correct-check-out/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkout_at: `${day}T${time.length === 5 ? `${time}:00` : time}+05:30`, reason }),
      });
      onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not correct the check-out.");
    } finally {
      setSaving(false);
    }
  }

  return <details className="rounded-md bg-orange-50 p-2">
    <summary className="cursor-pointer text-sm font-semibold text-orange-900">Correct Missing Check Out · {formatAttendanceTime(session.check_in.timestamp)}</summary>
    <form onSubmit={submit} className="mt-2 grid gap-2">
      <label className="text-sm">Check Out time on {day} (IST)
        <Input type="time" step={1} required value={time} onChange={event => setTime(event.target.value)} />
      </label>
      <label className="text-sm">Correction reason
        <textarea required maxLength={500} value={reason} onChange={event => setReason(event.target.value)}
          className="block w-full rounded-md border border-slate-300 bg-white p-2" />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <Button type="submit" size="sm" className="w-fit" disabled={saving || !reason.trim()}>Save correction</Button>
    </form>
  </details>;
}

export default function AdminAttendancePage() {
  const auth = useAuth("admin");
  const authFetch = auth.authFetch;
  const admin = auth.adminUser as { username?: string } | null;
  const [period, setPeriod] = useState("week");
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [month, setMonth] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [status, setStatus] = useState("");
  const [missingCheckout, setMissingCheckout] = useState(false);
  const [lateArrivals, setLateArrivals] = useState(false);
  const [absent, setAbsent] = useState(false);
  const [ordering, setOrdering] = useState("-date");
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [correctionSaved, setCorrectionSaved] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void sampleAttendanceClock(controller.signal).then(sample => {
      if (!controller.signal.aborted) setToday(attendanceDate(sample.timestamp));
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  const rangeStart = startDate || today;
  const rangeEnd = endDate || today;


  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true); setError("");
    try {
      const query = new URLSearchParams({ period, page: String(page), ordering, ...(period === "month" && month ? { month } : period === "custom" ? { start_date: rangeStart, end_date: rangeEnd } : date ? { date } : {}), ...(search ? { search } : {}), ...(department ? { department } : {}), ...(designation ? { designation } : {}), ...(status ? { status } : {}) });
      if (missingCheckout) query.set("missing_checkout", "true");
      if (lateArrivals) query.set("late_arrivals", "true");
      if (absent) query.set("absent", "true");
      const data = await attendanceRequest<{
        results: { results: AttendanceRow[]; summary: Record<string, number> };
        next: string | null;
        previous: string | null;
      }>(authFetch, `admin/attendance/?${query}`, { signal });
      if (signal.aborted) return;
      const payload = data?.results || {};
      setRows(payload.results || []); setSummary(payload.summary || {});
      setHasNext(Boolean(data.next)); setHasPrevious(Boolean(data.previous));
    } catch (failure) {
      if (signal.aborted) return;
      setError(failure instanceof Error ? failure.message : "Could not load attendance records.");
      setRows([]);
      setHasNext(false);
      setHasPrevious(false);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [authFetch, period, page, month, rangeStart, rangeEnd, date, search, department, designation, status, missingCheckout, lateArrivals, absent, ordering]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, revision]);

  const change = (fn: () => void) => { fn(); setPage(1); };
  return <div className="relative flex h-dvh min-w-0 overflow-hidden bg-slate-50/70">
    <AdminSidebar username={admin?.username || "Admin"} />
    <main className="flex min-w-0 flex-1 flex-col pt-32 lg:pl-64 lg:pt-24">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="container mx-auto min-w-0 space-y-4 px-4 pb-6 lg:px-6">
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Attendance Management</h1>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full min-w-0 sm:w-72">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
              <Input className="bg-white pl-9" aria-label="Search Employee" placeholder="Search Employee"
                value={search} onChange={event => change(() => setSearch(event.target.value))} />
            </div>
            <div role="group" aria-label="Attendance period" className="grid w-full grid-cols-3 gap-1 rounded-xl bg-[#edf3fa] p-1 sm:w-auto">
              {["Day", "Week", "Month"].map(label => {
                const value = label.toLowerCase();
                return <button type="button" key={label} aria-pressed={period === value}
                  onClick={() => change(() => setPeriod(value))}
                  className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${period === value ? "bg-[#205090] text-white" : "text-[#205090]"}`}>
                  {label}
                </button>;
              })}
            </div>
          </div>
          <details className="rounded-xl border border-slate-200 bg-white px-3">
            <summary className="cursor-pointer py-2 text-sm font-medium text-slate-700">More options</summary>
            <div className="space-y-3 border-t border-slate-200 pb-3 pt-3">
              <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <select aria-label="Period" value={period} onChange={event => change(() => setPeriod(event.target.value))}
                  className="h-10 min-w-0 rounded-md border border-slate-300 bg-white px-3 text-sm">
                  <option value="day">Day</option><option value="week">Week</option><option value="month">Month</option><option value="custom">Custom range</option>
                </select>
                {period === "month" ? <Input className="min-w-0" type="month" aria-label="Month" value={month || today.slice(0, 7)} onChange={e => change(() => setMonth(e.target.value))}/> : period === "custom" ? <><Input className="min-w-0" type="date" aria-label="Start date" value={rangeStart} onChange={e => change(() => setStartDate(e.target.value))}/><Input className="min-w-0" type="date" aria-label="End date" value={rangeEnd} onChange={e => change(() => setEndDate(e.target.value))}/></> : <Input className="min-w-0" type="date" aria-label="Date" value={date || today} onChange={e => change(() => setDate(e.target.value))}/>}
                <Input aria-label="Department" placeholder="Department" value={department} onChange={e => change(() => setDepartment(e.target.value))}/>
                <Input aria-label="Designation" placeholder="Designation" value={designation} onChange={e => change(() => setDesignation(e.target.value))}/>
                <select aria-label="Sort attendance" value={ordering} onChange={e => change(() => setOrdering(e.target.value))} className="h-10 min-w-0 rounded-md border border-slate-300 bg-white px-3 text-sm"><option value="-date">Newest date first</option><option value="date">Oldest date first</option><option value="employee">Employee A–Z</option><option value="-employee">Employee Z–A</option></select>
                <select aria-label="Attendance status" value={status} onChange={e => change(() => setStatus(e.target.value))} className="h-10 min-w-0 rounded-md border border-slate-300 bg-white px-3 text-sm"><option value="">All statuses</option><option value="present">Present</option><option value="checked_in">Checked In</option><option value="missing_checkout">Missing Check Out</option><option value="absent">Absent</option><option value="leave">On Leave</option><option value="weekly_off">Weekly Off</option></select>
                <div role="group" aria-label="Attendance conditions" className="flex min-w-0 items-center gap-3 overflow-x-auto sm:col-span-2">
                  {[
                    { label: "Missing Check Out", checked: missingCheckout, setChecked: setMissingCheckout },
                    { label: "Late Arrivals", checked: lateArrivals, setChecked: setLateArrivals },
                    { label: "Absent", checked: absent, setChecked: setAbsent },
                  ].map(({ label, checked, setChecked }) => (
                    <label key={label} className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm text-slate-700">
                      <input type="checkbox" checked={checked} onChange={event => change(() => setChecked(event.target.checked))} />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                {[
                  ["Employees", summary.total_employees], ["Present", summary.present], ["Checked In", summary.checked_in],
                  ["Checked Out", summary.checked_out], ["Absent", summary.absent], ["Working Hours", summary.working_hours],
                ].map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-2">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="font-semibold tabular-nums">{label === "Working Hours" ? formatWorkingHours(value) : value ?? 0}</dd>
                </div>)}
              </dl>
            </div>
          </details>
          <section aria-labelledby="admin-attendance-records" className="min-w-0 space-y-2.5">
            <h2 id="admin-attendance-records" className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <History aria-hidden="true" className="size-5 text-[#205090]" /> Attendance Records
            </h2>
            {correctionSaved && <p role="status" className="text-sm text-green-800">Check Out correction saved.</p>}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {loading && <p role="status" className="flex items-center gap-2 text-[13px] text-[#58687d]">
              <Loader2 aria-hidden="true" className="size-4 animate-spin text-[#205090]" /> Loading attendance records…
            </p>}
            {!rows.length && !loading && !error && <p className="rounded-xl border border-slate-200 p-4 text-center text-sm text-[#58687d]">
              No attendance records match these filters.
            </p>}
            {rows.length > 0 && <ul className="grid grid-cols-1 gap-2.5" aria-busy={loading}>
              {rows.map(row => {
                const mode = row.check_in?.work_mode ?? row.check_out?.work_mode;
                const modeBadge = mode ? workModes[mode] : undefined;
                const employeeId = row.employee_id || row.employee?.employee_id;
                const missing = row.sessions?.slice().reverse().find(session => session.status === "missing_checkout");
                const metrics = [
                  { label: "Check In", value: formatAttendanceTime(missing?.check_in.timestamp ?? row.check_in?.timestamp) },
                  { label: "Check Out", value: missing ? "--:--" : formatAttendanceTime(row.check_out?.timestamp) },
                  { label: "Working Hours", value: row.check_in
                    ? formatWorkingHours(row.working_hours) : "—" },
                ];
                return <li key={`${row.employee?.id ?? employeeId}-${row.date}`}
                  className="min-w-0 space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <time dateTime={row.date} className="text-sm font-bold text-slate-900">
                      {formatAttendanceDate(Date.parse(`${row.date}T00:00:00Z`))}
                    </time>
                    <div className="flex flex-wrap gap-1">
                      <span className={`${badgeStyles} ${modeBadge?.color ?? "bg-slate-100 text-[#58687d]"}`}>
                        {modeBadge?.label ?? "Work mode —"}
                      </span>
                      <span className={`${badgeStyles} ${missing ? "bg-orange-100 text-orange-900" : "bg-[#edf3fa] text-[#205090]"}`}>{adminStatusLabels[row.status] ?? attendanceStatus(row)}</span>
                      {row.late_arrival && <span className={`${badgeStyles} bg-amber-100 text-amber-900`}>Late Arrival</span>}
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="break-words text-sm font-bold text-slate-900">{row.employee?.name || "—"}</p>
                    <p className="break-words text-[13px] leading-[18px] text-[#58687d]">Employee ID {employeeId || "—"}</p>
                    {(row.employee?.department || row.employee?.designation) && <p className="break-words text-[13px] leading-[18px] text-[#58687d]">
                      {[row.employee.department, row.employee.designation].filter(Boolean).join(" · ")}
                    </p>}
                  </div>
                  <dl className="grid grid-cols-3 gap-2">
                    {metrics.map(({ label, value }) => <div key={label} className="space-y-0.5">
                      <dt className="text-[13px] leading-[18px] text-[#58687d]">{label}</dt>
                      <dd className="text-[13px] font-semibold tabular-nums text-slate-900">{value}</dd>
                    </div>)}
                  </dl>
                  <AttendanceSelfies fetcher={authFetch} row={row} showWorkingHours>
                    <div className="grid gap-1.5 border-t border-slate-200 pt-2 sm:grid-cols-2">
                      <RecordedLocation label="Check In location" punch={missing?.check_in ?? row.check_in} />
                      <RecordedLocation label="Check Out location" punch={missing ? null : row.check_out} />
                    </div>
                  </AttendanceSelfies>
                  {row.sessions?.filter(session => session.status === "missing_checkout").map(session => (
                    <CheckoutCorrection key={session.id} fetcher={authFetch} session={session} day={row.date}
                      onSaved={() => { setCorrectionSaved(true); setRevision(value => value + 1); }} />
                  ))}
                </li>;
              })}
            </ul>}
            <div className="flex items-center justify-end gap-3"><Button variant="outline" size="sm" disabled={!hasPrevious || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>Previous</Button><span className="text-xs text-slate-500">Page {page}</span><Button variant="outline" size="sm" disabled={!hasNext || loading} onClick={() => setPage(p => p + 1)}>{loading ? <Loader2 className="h-4 w-4 animate-spin"/> : "Next"}</Button></div>
          </section>
        </div>
      </div>
    </main>
  </div>;
}
