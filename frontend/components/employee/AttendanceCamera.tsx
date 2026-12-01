"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireSecureAttendance } from "@/lib/attendance";

export default function AttendanceCamera({ onCapture, onCancel, onError }: {
  onCapture: (photo: Blob) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | undefined;
    const open = async () => {
      try {
        requireSecureAttendance();
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is unavailable in this browser.");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) stream.getTracks().forEach(track => track.stop());
        else if (video.current) video.current.srcObject = stream;
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof Error ? error.name : "";
        onError(name === "NotAllowedError" ? "Camera permission was denied. Allow camera access and try again."
          : name === "NotFoundError" || name === "NotReadableError" ? "The camera is unavailable. Check that it is connected and free."
          : error instanceof Error ? error.message : "Could not open the camera.");
      }
    };
    void open();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [onError]);

  function capture() {
    const frame = video.current;
    if (!frame?.videoWidth || !frame.videoHeight || capturing) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1280 / Math.max(frame.videoWidth, frame.videoHeight));
    canvas.width = Math.max(1, Math.round(frame.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(frame.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      onError("Could not capture a selfie. Try again.");
      return;
    }
    setCapturing(true);
    context.drawImage(frame, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(photo => {
      if (!video.current) return;
      if (photo && photo.type === "image/jpeg" && photo.size <= 2 * 1024 * 1024) onCapture(photo);
      else onError("Could not capture a selfie. Try again.");
    }, "image/jpeg", 0.8);
  }

  return <div className="space-y-3">
    <video ref={video} autoPlay muted playsInline aria-label="Selfie camera preview" onPlaying={() => setReady(true)}
      className="mx-auto max-h-64 w-full rounded-lg bg-slate-900 object-contain" />
    {!ready && <p role="status" className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="size-4 animate-spin" /> Starting camera…</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="button" onClick={capture} disabled={!ready || capturing}><Camera className="mr-2 size-4" /> Capture selfie</Button>
      <Button type="button" variant="outline" onClick={onCancel} disabled={capturing}>Cancel</Button>
    </div>
  </div>;
}
