"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { API_URL } from "@/lib/config";
import { formatAttendanceDate, formatAttendanceTime, type AttendanceFetcher, type Punch, type Workday } from "@/lib/attendance";

export function AttendanceSelfies({ fetcher, row, children, showWorkingHours = false }: {
  fetcher: AttendanceFetcher;
  row: Workday;
  children: ReactNode;
  showWorkingHours?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const regionId = useId();
  if (!row.sessions?.length) return children;

  return <>
    {!expanded && children}
    <button type="button" aria-expanded={expanded} aria-controls={regionId}
      className="w-fit py-2 text-sm font-semibold text-[#205090] hover:underline"
      onClick={() => setExpanded(value => !value)}>{expanded ? "Hide Selfies" : "View Selfie"}</button>
    <div id={regionId} hidden={!expanded}>
      {expanded && row.sessions.map((session, index) => <section key={session.id} className="space-y-2 border-t border-slate-200 py-3">
        <p className="text-sm font-semibold">
          Session {index + 1}
          {session.status === "missing_checkout" ? " · Missing Check Out"
            : showWorkingHours && ` · ${sessionDuration(session.working_seconds)}`}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <SessionSelfie key={session.check_in.id} fetcher={fetcher} label="Check In" punch={session.check_in} />
          <SessionSelfie key={session.check_out?.id ?? "no-checkout"} fetcher={fetcher} label="Check Out"
            punch={session.check_out} missingCheckout={session.status === "missing_checkout"} />
        </div>
        {session.correction && <div className="text-sm text-slate-700">
          <p>Corrected by {session.correction.administrator} · {formatAttendanceDate(Date.parse(session.correction.corrected_at))} {formatAttendanceTime(session.correction.corrected_at)}</p>
          <p>{session.correction.reason}</p>
        </div>}
      </section>)}
      {expanded && showWorkingHours && <p className="text-sm font-semibold">Total Working Hours · {sessionDuration(row.working_seconds)}</p>}
    </div>
  </>;
}

function SessionSelfie({ fetcher, label, punch, missingCheckout }: {
  fetcher: AttendanceFetcher;
  label: string;
  punch: Punch | null;
  missingCheckout?: boolean;
}) {
  const timestamp = Date.parse(punch?.timestamp ?? "");
  const coordinates = punch?.latitude != null && punch.longitude != null
    ? `${punch.latitude}, ${punch.longitude}` : null;
  const address = punch?.location?.trim() || coordinates;

  return <figure className="min-w-0 space-y-1.5">
    <figcaption className="text-[13px] font-semibold leading-[18px] text-slate-900">{label}</figcaption>
    {punch?.has_selfie ? <RecordedSelfie fetcher={fetcher} id={punch.id} label={label} /> :
      <p className="text-[13px] text-[#58687d]">
        {missingCheckout || punch?.corrected ? "Not Captured" : punch ? "Selfie unavailable" : "Not Checked Out"}
      </p>}
    {(punch || missingCheckout) && <p className="text-[13px] tabular-nums text-[#58687d]">
      {Number.isFinite(timestamp) ? <time dateTime={punch?.timestamp}>{formatAttendanceTime(timestamp)}</time>
        : missingCheckout ? "--:--" : "Time unavailable"}
    </p>}
    {punch && <p className="break-words text-[13px] leading-[18px] text-[#58687d]">{address || "Location unavailable"}</p>}
  </figure>;
}

function RecordedSelfie({ fetcher, id, label }: { fetcher: AttendanceFetcher; id: number; label: string }) {
  const [attempt, setAttempt] = useState(0);
  const [photo, setPhoto] = useState<string>();
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let objectUrl: string | undefined;

    async function load() {
      try {
        const response = await fetcher(`${API_URL}/api/attendance/punches/${id}/selfie/`, { signal, cache: "no-store" });
        if (response.status === 404) {
          if (!signal.aborted) setError("Selfie unavailable.");
          return;
        }
        if (!response.ok || response.headers.get("Content-Type") !== "image/jpeg") throw new Error();
        const blob = await response.blob();
        if (!signal.aborted) {
          objectUrl = URL.createObjectURL(blob);
          setPhoto(objectUrl);
        }
      } catch {
        if (!signal.aborted) setError("Could not load the selfie.");
      }
    }

    void load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attempt, fetcher, id]);

  return error ? <div className="space-y-1 text-[13px] text-[#58687d]">
      <p role="status">{error}</p>
      <button type="button" className="font-semibold text-[#205090] hover:underline"
        onClick={() => { setError(""); setPhoto(undefined); setAttempt(value => value + 1); }}>Retry</button>
    </div> : photo ? <Image src={photo} alt={label} width={150} height={180} unoptimized
      className="aspect-[5/6] h-auto w-[150px] max-w-full rounded-lg border border-slate-200 object-contain"
      onError={() => setError("Could not display the selfie.")} />
      : <p role="status" className="flex items-center gap-2 text-[13px] text-[#58687d]">
        <Loader2 aria-hidden="true" className="size-4 animate-spin text-[#205090]" /> Loading selfie…
      </p>;
}

function sessionDuration(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, "0")).join(":");
}
