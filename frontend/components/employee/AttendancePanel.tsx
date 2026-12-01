"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  attendanceDate, attendanceRequest, attendanceStatus, formatAttendanceDate, formatAttendanceDuration,
  formatAttendanceTime, readAttendanceClock, sampleAttendanceClock, submitAttendance,
  type AttendanceAction, type AttendanceFetcher, type ClockSample, type Punch, type Today, type Workday, type WorkMode,
} from "@/lib/attendance";
import AttendanceCamera from "./AttendanceCamera";

const periods = ["Day", "Week", "Month"] as const;
const modes = { on_site: "On-site", wfh: "WFH", client_site: "Client Site" };
type HistoryResponse = { results: { results: Workday[] }; next: string | null; previous: string | null };

function Location({ punch }: { punch: Punch | null }) {
  if (!punch || punch.latitude == null || punch.longitude == null) return <span>—</span>;
  const coords = `${Number(punch.latitude).toFixed(5)}, ${Number(punch.longitude).toFixed(5)}`;
  const query = encodeURIComponent(`${punch.latitude},${punch.longitude}`);
  return <a className="inline-flex items-start gap-1 break-all text-[#205090] underline" target="_blank" rel="noreferrer"
    href={`https://maps.google.com/?q=${query}`}><MapPin className="mt-0.5 size-3.5 shrink-0" />
    {punch.location && punch.location !== `${punch.latitude},${punch.longitude}` ? punch.location : coords}</a>;
}

function WorkingHours({ sample, elapsedSeconds, activeSince }: {
  sample: ClockSample | null; elapsedSeconds: number; activeSince?: string;
}) {
  const [tick, setTick] = useState<number | null>(null);
  useEffect(() => {
    if (!activeSince) return;
    const update = () => setTick(performance.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [activeSince]);

  const seconds = sample && activeSince && tick !== null
    ? (readAttendanceClock(sample, tick) - Date.parse(activeSince)) / 1000
    : elapsedSeconds;
  return <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
    <span className="text-sm font-medium text-[#58687d]">Total Working Hours</span>
    <span className="font-bold tabular-nums text-slate-900">{formatAttendanceDuration(seconds, true)}</span>
  </div>;
}

export default function AttendancePanel({ fetcher, adminEmployeeId, onRecorded }: {
  fetcher: AttendanceFetcher; adminEmployeeId?: string | number; onRecorded?: () => void;
}) {
  const admin = adminEmployeeId != null;
  const [today, setToday] = useState<Today | null>(null);
  const [clock, setClock] = useState<ClockSample | null>(null);
  const [period, setPeriod] = useState<(typeof periods)[number]>("Week");
  const [selectedDate, setSelectedDate] = useState("");
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [statusError, setStatusError] = useState(false);
  const [statusLoading, setStatusLoading] = useState(!admin);
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState<WorkMode>("on_site");
  const [camera, setCamera] = useState<{ action: AttendanceAction; checkInId?: number } | null>(null);
  const [sending, setSending] = useState<AttendanceAction | null>(null);
  const submission = useRef<AbortController | null>(null);

  useEffect(() => () => submission.current?.abort(), []);
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(onVisible, 60000);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (admin || sending) return;
    const controller = new AbortController();
    const { signal } = controller;
    setStatusLoading(true);
    setStatusError(false);
    void attendanceRequest<Today>(fetcher, "attendance/today/", { signal }).then(data => {
      if (!signal.aborted) setToday(data);
    }).catch((error: Error) => {
      if (signal.aborted) return;
      setStatusError(true);
      toast.error(error.message, {
        action: { label: "Retry", onClick: () => setRevision(current => current + 1) },
      });
    }).finally(() => {
      if (!signal.aborted) setStatusLoading(false);
    });
    return () => controller.abort();
  }, [admin, fetcher, revision, sending]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void sampleAttendanceClock(signal).then(sample => {
      if (!signal.aborted) setClock(sample);
    }).catch(() => {});
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (adminEmployeeId == null) return;
    const controller = new AbortController();
    const { signal } = controller;
    setHistory(null);
    setHistoryError("");
    const query = new URLSearchParams({ period: period.toLowerCase(), page: String(page) });
    if (period === "Month" && month) query.set("month", month);
    if (period !== "Month" && selectedDate) query.set("date", selectedDate);
    const path = `admin/attendance/employee/${encodeURIComponent(adminEmployeeId)}/`;
    void attendanceRequest<HistoryResponse>(fetcher, `${path}?${query}`, { signal }).then(data => {
      if (!Array.isArray(data.results?.results)) throw new Error("Could not load attendance records. Try again.");
      if (!signal.aborted) setHistory(data);
    }).catch((error: Error) => {
      if (!signal.aborted) setHistoryError(error.message);
    });
    return () => controller.abort();
  }, [adminEmployeeId, fetcher, month, page, period, revision, selectedDate]);

  const active = today?.active_record ?? (today?.active_since ? today : null);
  const workday = active ?? today;
  const latest = workday?.sessions?.at(-1);
  const value = active?.open_session?.work_mode ?? mode;
  const checkInId = active?.open_session?.id;
  const blocked = Boolean(sending || statusLoading || statusError || !today);
  const canCheckIn = !blocked && !active;
  const canCheckOut = !blocked && Boolean(checkInId);
  const handleCameraError = useCallback((message: string) => {
    setCamera(null);
    toast.error(message);
  }, []);

  async function send(action: AttendanceAction, photo: Blob, expectedCheckInId?: number) {
    if (submission.current || (action === "check-out" && !expectedCheckInId)) return;
    const controller = new AbortController();
    const { signal } = controller;
    submission.current = controller;
    setCamera(null);
    setSending(action);
    try {
      const result = await submitAttendance(fetcher, action, value, photo, signal, expectedCheckInId);
      if (signal.aborted) return;
      setClock(result.sample);
      setToday(previous => {
        const date = attendanceDate(readAttendanceClock(result.sample));
        if (action === "check-in") {
          return { ...result.record, active_record: result.record, active_since: result.record.open_session?.check_in.timestamp };
        }
        return result.record.date === date ? result.record : {
          date, check_in: null, check_out: null, working_seconds: 0,
          status: previous?.date === date && !previous.active_since ? previous.status : "absent",
        };
      });
      toast.success(result.message);
      onRecorded?.();
    } catch (error) {
      if (signal.aborted) return;
      toast.error(error instanceof Error ? error.message : "Attendance could not be recorded.");
    } finally {
      submission.current = null;
      if (!signal.aborted) {
        setStatusLoading(true);
        setSending(null);
        setRevision(current => current + 1);
      }
    }
  }

  const rows = history?.results.results ?? [];
  const defaultDate = today?.date ?? (clock ? attendanceDate(clock.timestamp) : "");

  if (!admin) return <div className="min-w-0">
    <Card className="rounded-2xl border-slate-200 shadow-sm">
      <CardHeader className="px-4 py-4 sm:px-5">
        <CardTitle role="heading" aria-level={3} className="text-xl font-bold text-slate-900">Attendance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 px-4 pb-4 sm:px-5" aria-busy={Boolean(sending) || statusLoading}>
        <fieldset className="flex flex-wrap gap-2" disabled={!canCheckIn || Boolean(camera)}>
          <legend className="mb-2 text-sm font-medium text-[#58687d]">Work Mode</legend>
          {Object.entries(modes).map(([key, label]) => <button type="button" key={key} aria-pressed={value === key}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-70 ${value === key ? "border-[#205090] bg-[#edf3fa] text-[#205090]" : "border-slate-200 text-[#58687d]"}`}
            onClick={() => setMode(key as WorkMode)}>{label}</button>)}
        </fieldset>
        {(["check-in", "check-out"] as const).map(action => {
          const isCheckIn = action === "check-in";
          const label = isCheckIn ? "Check In" : "Check Out";
          const punch = isCheckIn ? latest?.check_in ?? workday?.check_in : latest ? latest.check_out : workday?.check_out;
          return <div key={action} className="grid grid-cols-2 items-center gap-2">
            <Button type="button" className={`min-h-11 rounded-[10px] font-bold text-white ${isCheckIn ? "bg-[#16704e] hover:bg-[#125e42]" : "bg-[#b4232f] hover:bg-[#9a1d27]"}`}
              disabled={Boolean(camera) || !(isCheckIn ? canCheckIn : canCheckOut)}
              onClick={() => setCamera({ action, checkInId })}>
              {sending === action ? (isCheckIn ? "Checking in…" : "Checking out…") : label}
            </Button>
            <time dateTime={punch?.timestamp} className="text-center text-sm font-bold tabular-nums">
              <span className="sr-only">{label} time </span>{formatAttendanceTime(punch?.timestamp)}
            </time>
          </div>;
        })}
        <WorkingHours sample={clock} elapsedSeconds={workday?.working_seconds ?? 0} activeSince={today?.active_since} />
      </CardContent>
    </Card>
    <Dialog open={Boolean(camera)} onOpenChange={open => { if (!open) setCamera(null); }}>
      {camera && <DialogContent className="w-[calc(100%_-_2rem)] rounded-xl" aria-describedby={undefined}>
        <DialogTitle>Take an attendance selfie</DialogTitle>
        <AttendanceCamera onCancel={() => setCamera(null)} onError={handleCameraError}
          onCapture={photo => {
            if (camera.action === "check-out" ? camera.checkInId !== checkInId : Boolean(active)) {
              handleCameraError("Attendance changed while the camera was open. Review your punches and try again.");
              return;
            }
            void send(camera.action, photo, camera.checkInId);
          }} />
      </DialogContent>}
    </Dialog>
    <Toaster position="bottom-center" richColors />
  </div>;

  return <div className="min-w-0">
    <Card className="rounded-2xl border-slate-200 shadow-sm">
      <CardHeader className="px-4 py-4 sm:px-5"><CardTitle className="text-xl font-bold text-slate-900">Attendance History</CardTitle></CardHeader>
      <CardContent className="space-y-3 px-4 pb-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Attendance period" className="inline-flex rounded-xl bg-[#edf3fa] p-1">
            {periods.map(option => <button type="button" key={option} aria-pressed={option === period}
              onClick={() => { setPeriod(option); setPage(1); }}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${option === period ? "bg-[#205090] text-white" : "text-[#205090]"}`}>{option}</button>)}
          </div>
          {period === "Month" ? <input aria-label="Attendance month" type="month" value={month || defaultDate.slice(0, 7)}
            className="min-w-0 max-w-full rounded-lg border border-slate-200 p-2 text-sm" onChange={event => { setMonth(event.target.value); setPage(1); }} />
            : <input aria-label={period === "Week" ? "Date within attendance week" : "Attendance date"} type="date" value={selectedDate || defaultDate}
              className="min-w-0 max-w-full rounded-lg border border-slate-200 p-2 text-sm" onChange={event => { setSelectedDate(event.target.value); setPage(1); }} />}
        </div>
        {historyError ? <div className="flex flex-wrap items-center gap-2"><p role="alert" className="text-sm text-red-700">{historyError}</p>
          <Button variant="outline" size="sm" onClick={() => setRevision(current => current + 1)}>Retry</Button></div>
          : !history ? <p role="status" className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="size-4 animate-spin" /> Loading records…</p>
          : rows.length === 0 && <p className="py-3 text-sm text-[#58687d]">No attendance records in this period.</p>}
        <ul className="space-y-2">
          {rows.map(row => <li key={row.date} className="space-y-2 rounded-xl border border-slate-200 bg-[#f7f9fc] p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="font-bold text-slate-900">{formatAttendanceDate(Date.parse(`${row.date}T00:00:00Z`))}</p>
                {row.employee && <p className="text-[#58687d]">{row.employee.name} · {row.employee.employee_id}</p>}</div>
              <span className="rounded-full bg-[#edf3fa] px-2 py-1 text-xs font-semibold text-[#205090]">{attendanceStatus(row)}</span>
            </div>
            <dl className="grid grid-cols-2 gap-2">
              <div><dt className="text-[#58687d]">Check In</dt><dd className="font-semibold tabular-nums">{formatAttendanceTime(row.check_in?.timestamp)}</dd>
                {row.check_in && <dd><Location punch={row.check_in} /></dd>}</div>
              <div><dt className="text-[#58687d]">Check Out</dt><dd className="font-semibold tabular-nums">{formatAttendanceTime(row.check_out?.timestamp)}</dd>
                {row.check_out && <dd><Location punch={row.check_out} /></dd>}</div>
              <div className="col-span-2 flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-2"><dt className="text-[#58687d]">Working hours</dt><dd className="font-semibold tabular-nums">{formatAttendanceDuration(row.working_seconds)}</dd></div>
            </dl>
          </li>)}
        </ul>
        {(page > 1 || history?.next) && <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={!history?.previous && !(historyError && page > 1)} onClick={() => setPage(current => current - 1)}>Previous</Button>
          <span className="text-xs text-slate-600">Page {page}</span>
          <Button variant="outline" size="sm" disabled={!history?.next} onClick={() => setPage(current => current + 1)}>Next</Button>
        </div>}
      </CardContent>
    </Card>
  </div>;
}
