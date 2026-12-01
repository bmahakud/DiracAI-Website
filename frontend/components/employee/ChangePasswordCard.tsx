"use client";

import { FormEvent, useState } from "react";
import { API_URL } from "@/lib/config";
import { getEmployeeAccessToken } from "@/lib/auth-tokens";

export default function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const token = getEmployeeAccessToken();
      const response = await fetch(`${API_URL}/api/employee/change-password/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.current_password?.[0] || data.new_password?.[0] || data.detail || "Could not update your password.");
      }
      setNotice(data.detail || "Password updated.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update your password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-xl border bg-white p-5 shadow-sm">
      <h3 className="font-semibold">Change password</h3>
      <p className="mt-1 text-sm text-gray-500">Confirm your current password before setting a new one.</p>
      {notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <form onSubmit={submit} className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <label className="text-sm">
          Current password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="mt-1 block h-10 w-full rounded-md border px-3"
          />
        </label>
        <label className="text-sm">
          New password
          <input
            required
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="mt-1 block h-10 w-full rounded-md border px-3"
          />
        </label>
        <button
          disabled={saving}
          className="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? "Saving…" : "Update password"}
        </button>
      </form>
    </section>
  );
}
