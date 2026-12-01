import { API_URL } from "@/lib/config";

export const attendanceZone = "Asia/Kolkata";
export type AttendanceFetcher = (url: string, init?: RequestInit) => Promise<Response>;
export type AttendanceAction = "check-in" | "check-out";
export type WorkMode = "on_site" | "wfh" | "client_site";
export type Punch = {
  id: number;
  timestamp: string;
  latitude: string | null;
  longitude: string | null;
  accuracy: number | null;
  location: string | null;
  work_mode: WorkMode | null;
  has_selfie?: boolean;
  corrected?: boolean;
};
export type AttendanceSession = {
  id: number;
  work_mode: WorkMode | null;
  check_in: Punch;
  check_out: Punch | null;
  working_seconds: number;
  status?: "checked_in" | "checked_out" | "missing_checkout";
  checkout_deadline?: string;
  correction?: { reason: string; administrator: string; corrected_at: string };
};
export type Workday = {
  date: string;
  check_in: Punch | null;
  check_out: Punch | null;
  working_seconds: number;
  status: string;
  sessions?: AttendanceSession[];
  open_session?: AttendanceSession | null;
  employee?: { name: string; employee_id: string };
};
export type Today = Workday & { active_record?: Workday; active_since?: string };
export type ClockSample = { timestamp: number; sampledAt: number };

const dateKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: attendanceZone, year: "numeric", month: "2-digit", day: "2-digit",
});
const dateLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: attendanceZone, weekday: "long", day: "numeric", month: "long", year: "numeric",
});
const timeLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: attendanceZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
});

export function attendanceDate(timestamp: number) {
  const parts = Object.fromEntries(dateKey.formatToParts(timestamp).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export const formatAttendanceDate = (timestamp: number) => dateLabel.format(timestamp);
export const formatAttendanceTime = (value?: string | number) =>
  value == null ? "—" : `${timeLabel.format(new Date(value))} IST`;

export function formatAttendanceDuration(seconds: number, live = false) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = String(Math.floor(whole / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((whole % 3600) / 60)).padStart(2, "0");
  return live ? `${hours} : ${minutes} : ${String(whole % 60).padStart(2, "0")}` : `${hours}h ${minutes}m`;
}

export function attendanceStatus(record: Workday) {
  if (record.status === "checked_in") return "Checked In";
  if (record.status === "incomplete" || record.status === "missing_checkout") return "Missing Check Out";
  if (record.check_out) return "Checked Out";
  if (record.check_in) return "Checked In";
  if (record.status === "leave") return "On Leave";
  if (record.status === "weekly_off") return "Weekly Off";
  return "Absent";
}

export async function attendanceRequest<T>(fetcher: AttendanceFetcher, path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetcher(`${API_URL}/api/${path}`, { cache: "no-store", ...init });
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    throw new Error("Could not reach attendance. Check your internet connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401 || (response.status === 403 && data?.code === "token_not_valid")) {
    throw new Error("Your session expired. Sign in again to continue.");
  }
  if (!response.ok || !data) {
    throw new Error(typeof data?.detail === "string" ? data.detail : "Attendance is unavailable right now. Try again.");
  }
  return data;
}

export async function sampleAttendanceClock(signal: AbortSignal): Promise<ClockSample> {
  const start = performance.now();
  const data = await attendanceRequest<{ timestamp_ms: number }>(fetch, "server-time/", { signal });
  if (!Number.isFinite(data.timestamp_ms)) throw new Error("Could not load the current time. Try again.");
  return { timestamp: data.timestamp_ms, sampledAt: (start + performance.now()) / 2 };
}

export function readAttendanceClock(sample: ClockSample, at = performance.now()) {
  return sample.timestamp + at - sample.sampledAt;
}

export function requireSecureAttendance() {
  if (!window.isSecureContext) throw new Error("Attendance requires HTTPS or localhost to access your camera and location.");
}

type Office = { latitude: number; longitude: number; radiusMeters: number };

function officeDistance(coords: GeolocationCoordinates, office: Office) {
  const radians = Math.PI / 180;
  const a = Math.sin((office.latitude - coords.latitude) * radians / 2) ** 2
    + Math.cos(coords.latitude * radians) * Math.cos(office.latitude * radians)
    * Math.sin((office.longitude - coords.longitude) * radians / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export async function captureAttendanceLocation(office: Office) {
  requireSecureAttendance();
  if (!navigator.geolocation) throw new Error("Device location is unavailable in this browser.");
  if (!Number.isFinite(office.latitude) || Math.abs(office.latitude) > 90
    || !Number.isFinite(office.longitude) || Math.abs(office.longitude) > 180
    || !Number.isFinite(office.radiusMeters) || office.radiusMeters <= 0) {
    throw new Error("The office location could not be verified.");
  }
  const { coords } = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, ({ code }) => {
      const messages: Record<number, string> = {
        1: "Location permission was denied. Allow location access in your browser and retry.",
        2: "Device location is unavailable. Enable location services and retry.",
        3: "Location capture timed out. Move to an open area and retry.",
      };
      reject(new Error(messages[code] ?? "Could not capture your location. Try again."));
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  });
  const capturedAt = performance.now();
  if (!Number.isFinite(coords.accuracy) || coords.accuracy <= 0 || coords.accuracy > 50) {
    throw new Error("Location accuracy must be 50 metres or better. Move to an open area and retry.");
  }
  if (officeDistance(coords, office) > office.radiusMeters) {
    throw new Error("You are outside the office attendance radius.");
  }
  return { coords, capturedAt };
}

export async function submitAttendance(
  fetcher: AttendanceFetcher,
  action: AttendanceAction,
  workMode: WorkMode,
  selfie: Blob,
  signal: AbortSignal,
  checkInId?: number,
) {
  const office = await attendanceRequest<Office>(fetcher, "attendance/office/", { signal });
  const { coords, capturedAt } = await captureAttendanceLocation(office);
  if (signal.aborted) throw new DOMException("Attendance cancelled", "AbortError");
  const sample = await sampleAttendanceClock(signal);
  const body = new FormData();
  body.append("work_mode", workMode);
  if (action === "check-out" && checkInId) body.append("check_in_id", String(checkInId));
  body.append("latitude", String(coords.latitude));
  body.append("longitude", String(coords.longitude));
  body.append("accuracy", String(coords.accuracy));
  body.append("location_capture_timestamp", String(Math.round(readAttendanceClock(sample, capturedAt))));
  body.append("selfie", selfie, "selfie.jpg");
  const result = await attendanceRequest<{ record: Workday; message: string }>(
    fetcher, `attendance/${action}/`, { method: "POST", body, signal },
  );
  if (!result.record?.check_in || (action === "check-in" ? !result.record.open_session : result.record.open_session || !result.record.check_out)) {
    throw new Error("Attendance could not be confirmed. Refresh attendance before trying again.");
  }
  return { ...result, sample };
}
