"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import useAuth from "@/hooks/useAuth";
import { Paperclip, Link2, Plus, Trash2, Loader2, ExternalLink, AlertCircle, X, Check } from "lucide-react";

export interface WorkPlanAttachment {
  id: number | string;
  project?: number | string;
  file_name?: string;
  title?: string;
  display_name?: string;
  file_url?: string;
  url?: string;
  link_url?: string;
  is_link?: boolean;
  file_size?: number;
  uploader_name?: string;
  uploaded_at?: string;
}

interface WorkPlanAttachmentsProps {
  projectId: string | number;
  initialAttachments?: WorkPlanAttachment[];
  canManage?: boolean;
  onAttachmentsChange?: (attachments: WorkPlanAttachment[]) => void;
  className?: string;
}

export default function WorkPlanAttachments({
  projectId,
  initialAttachments = [],
  canManage = true,
  onAttachmentsChange,
  className = "",
}: WorkPlanAttachmentsProps) {
  const auth = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [attachments, setAttachments] = useState<WorkPlanAttachment[]>(initialAttachments);
  const [uploading, setUploading] = useState(false);
  const [isAddingFile, setIsAddingFile] = useState(false);
  const [fileTitleInput, setFileTitleInput] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [isAddingLink, setIsAddingLink] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [linkTitleInput, setLinkTitleInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | string | null>(null);

  useEffect(() => {
    if (Array.isArray(initialAttachments)) {
      setAttachments(initialAttachments);
    }
  }, [initialAttachments]);

  const updateAttachments = useCallback(
    (newAttachments: WorkPlanAttachment[]) => {
      setAttachments(newAttachments);
      if (onAttachmentsChange) {
        onAttachmentsChange(newAttachments);
      }
    },
    [onAttachmentsChange]
  );

  // File Upload Handler with custom title/label
  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFiles || selectedFiles.length === 0) {
      setError("Please choose a file to upload.");
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      for (let i = 0; i < selectedFiles.length; i++) {
        formData.append("files", selectedFiles[i]);
      }
      if (fileTitleInput.trim()) {
        formData.append("title", fileTitleInput.trim());
      }

      const res = await auth.authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(String(projectId))}/attachments/`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData?.detail || `Upload failed with status ${res.status}`);
      }

      const data = await res.json();
      if (Array.isArray(data)) {
        updateAttachments(data);
      }
      setIsAddingFile(false);
      setSelectedFiles(null);
      setFileTitleInput("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: any) {
      console.error("Error uploading attachment:", err);
      setError(err?.message || "Failed to upload file(s).");
    } finally {
      setUploading(false);
    }
  };

  // Add External Link Handler
  const handleAddLink = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    let url = linkInput.trim();
    if (!url) {
      setError("Please enter a valid URL.");
      return;
    }

    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }

    try {
      new URL(url);
    } catch {
      setError("Please enter a valid URL (e.g. https://example.com/project-documentation).");
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const res = await auth.authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(String(projectId))}/attachments/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            link_url: url,
            file_name: linkTitleInput.trim() || url,
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData?.detail || `Failed to add link (${res.status})`);
      }

      const data = await res.json();
      if (Array.isArray(data)) {
        updateAttachments(data);
      }
      setLinkInput("");
      setLinkTitleInput("");
      setIsAddingLink(false);
    } catch (err: any) {
      console.error("Error adding link:", err);
      setError(err?.message || "Failed to add link.");
    } finally {
      setUploading(false);
    }
  };

  // Delete Attachment Handler
  const handleDelete = async (attachmentId: number | string) => {
    if (!confirm("Are you sure you want to remove this attachment?")) return;

    setDeletingId(attachmentId);
    setError(null);

    try {
      const res = await auth.authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(
          String(attachmentId)
        )}/`,
        {
          method: "DELETE",
        }
      );

      if (!res.ok && res.status !== 204) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData?.detail || `Failed to delete attachment (${res.status})`);
      }

      const data = await res.json().catch(() => null);
      if (Array.isArray(data)) {
        updateAttachments(data);
      } else {
        updateAttachments(attachments.filter((a) => a.id !== attachmentId));
      }
    } catch (err: any) {
      console.error("Error deleting attachment:", err);
      setError(err?.message || "Failed to delete attachment.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={`mt-4 pt-3 border-t border-slate-100 ${className}`}>
      {/* Header and Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <Paperclip className="h-3.5 w-3.5 text-slate-500" />
          <span>Attachments & Links</span>
          {attachments.length > 0 && (
            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.2 text-[11px] font-bold text-slate-600">
              {attachments.length}
            </span>
          )}
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            {/* Upload Attachment Button */}
            <button
              type="button"
              disabled={uploading}
              onClick={() => {
                setIsAddingFile((prev) => !prev);
                setIsAddingLink(false);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium shadow-2xs transition-colors disabled:opacity-50 ${
                isAddingFile
                  ? "border-blue-300 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              {uploading && isAddingFile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              ) : (
                <Paperclip className="h-3.5 w-3.5 text-slate-500" />
              )}
              <span>Upload Attachment</span>
            </button>

            {/* Add Link Button */}
            <button
              type="button"
              disabled={uploading}
              onClick={() => {
                setIsAddingLink((prev) => !prev);
                setIsAddingFile(false);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium shadow-2xs transition-colors disabled:opacity-50 ${
                isAddingLink
                  ? "border-blue-300 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <Link2 className="h-3.5 w-3.5 text-blue-500" />
              <span>Add Link</span>
            </button>
          </div>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Inline Upload Attachment Form with Title/Label */}
      {isAddingFile && (
        <form onSubmit={handleFileUpload} className="mb-3 p-3 rounded-xl border border-blue-100 bg-blue-50/40 space-y-2.5">
          <div className="text-xs font-semibold text-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-blue-800">
              <Paperclip className="h-3.5 w-3.5 text-blue-600" />
              <span>Upload Document or Attachment</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsAddingFile(false);
                setSelectedFiles(null);
                setFileTitleInput("");
                setError(null);
              }}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            {/* File Chooser Control */}
            <div className="flex-1 flex items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-400 transition-colors shrink-0">
                <Paperclip className="h-3.5 w-3.5 text-slate-500" />
                <span>{selectedFiles && selectedFiles.length > 0 ? "Change File" : "Choose File"}</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    setSelectedFiles(e.target.files);
                    setError(null);
                  }}
                  disabled={uploading}
                />
              </label>

              <span className="text-xs text-slate-600 truncate max-w-[200px]" title={selectedFiles && selectedFiles.length > 0 ? selectedFiles[0].name : "No file chosen"}>
                {selectedFiles && selectedFiles.length > 0
                  ? selectedFiles.length === 1
                    ? selectedFiles[0].name
                    : `${selectedFiles.length} files selected`
                  : "No file chosen"}
              </span>
            </div>

            {/* Title / Label field (new) */}
            <input
              type="text"
              value={fileTitleInput}
              onChange={(e) => setFileTitleInput(e.target.value)}
              placeholder="Title / Label (optional, e.g. Pharmacy Workflow Specification)"
              className="sm:w-1/2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />

            {/* Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                disabled={uploading || !selectedFiles || selectedFiles.length === 0}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-2xs"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                <span>Upload</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingFile(false);
                  setSelectedFiles(null);
                  setFileTitleInput("");
                  setError(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Inline Add Link Form */}
      {isAddingLink && (
        <form onSubmit={handleAddLink} className="mb-3 p-3 rounded-xl border border-blue-100 bg-blue-50/50 space-y-2">
          <div className="text-xs font-semibold text-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-blue-600" />
              <span>Add External Documentation / Resource Link</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsAddingLink(false);
                setLinkInput("");
                setLinkTitleInput("");
                setError(null);
              }}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="Paste URL (e.g. https://example.com/project-documentation)"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
              autoFocus
            />
            <input
              type="text"
              value={linkTitleInput}
              onChange={(e) => setLinkTitleInput(e.target.value)}
              placeholder="Optional title/label"
              className="sm:w-1/3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-2xs"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                <span>Add</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingLink(false);
                  setLinkInput("");
                  setLinkTitleInput("");
                  setError(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Uploading Progress */}
      {uploading && !isAddingFile && !isAddingLink && (
        <div className="mb-2 flex items-center gap-2 text-xs text-blue-600 font-medium">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Uploading attachment...</span>
        </div>
      )}

      {/* Attachment List */}
      {attachments.length > 0 ? (
        <div className="space-y-1.5">
          {attachments.map((att) => {
            const isLink = Boolean(att.is_link || (att.link_url && !att.file_url && !att.url?.includes("/media/")));
            const targetUrl = isLink
              ? att.link_url || att.url || "#"
              : resolveMediaUrl(att.file_url || att.url, "#");
            const customTitle = (att.title || "").trim();
            const displayName = customTitle || att.display_name?.trim() || att.file_name || (isLink ? att.link_url : "Attachment");

            return (
              <div
                key={String(att.id)}
                className="group flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 hover:bg-blue-50/30 hover:border-blue-200 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isLink ? (
                    <span className="text-base select-none shrink-0" title="External Link">
                      🔗
                    </span>
                  ) : (
                    <span className="text-base select-none shrink-0" title="File Attachment">
                      📎
                    </span>
                  )}

                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 underline underline-offset-2 truncate"
                    title={`Open ${displayName}`}
                  >
                    {displayName}
                  </a>

                  {!isLink && customTitle && att.file_name && customTitle !== att.file_name && (
                    <span className="hidden sm:inline text-[11px] text-slate-400 font-normal truncate" title={att.file_name}>
                      ({att.file_name})
                    </span>
                  )}

                  {att.uploader_name && (
                    <span className="hidden sm:inline text-[10px] text-slate-400 shrink-0">
                      by {att.uploader_name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 text-slate-400 hover:text-blue-600 rounded transition-colors"
                    title="Open in new tab"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  {canManage && (
                    <button
                      type="button"
                      disabled={deletingId === att.id}
                      onClick={() => handleDelete(att.id)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors disabled:opacity-50"
                      title="Remove attachment"
                    >
                      {deletingId === att.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-xs text-slate-400 italic py-1">
          No attachments or links added yet.
        </div>
      )}
    </div>
  );
}
