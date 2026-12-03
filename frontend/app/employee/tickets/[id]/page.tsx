"use client";

import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
  Suspense,
} from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import useAuth from "@/hooks/useAuth";
import { getEmployeeAccessToken } from "@/lib/auth-tokens";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  AlertCircle,
  ArrowLeft,
  Bold,
  Briefcase,
  CheckCircle2,
  Clock,
  Clock3,
  Code,
  Code2,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  FileText,
  Heading,
  HelpCircle,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Pencil,
  Quote,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Tag,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

/* =========================================================
   TYPES
   ========================================================= */

type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
type TicketPriority = "low" | "medium" | "high" | "urgent";

interface TicketAttachment {
  id?: number | string;
  file_url?: string | null;
  url?: string | null;
  file?: string | null;
  file_name?: string;
  uploaded_at?: string;
}

interface TicketComment {
  id?: number | string;
  text?: string;
  author?: string | object;
  author_name?: string;
  author_employee_id?: string;
  employee_name?: string;
  attachments?: TicketAttachment[];
  created_at?: string;
  createdAt?: string;
  can_edit?: boolean;
  can_delete?: boolean;
}

interface AssignmentHistory {
  id?: number | string;
  from_employee?: number | string | null;
  to_employee?: number | string | null;
  by?: number | string | null;
  reason?: string;
  at?: string;
}

interface EmployeeTicket {
  id: number | string;
  ticket_number?: string;
  ticket_no?: string;
  title?: string;
  ticket_title?: string;
  subject?: string;
  Ticket_Title?: string;
  description?: string;
  details?: string;
  category?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  employee?: any;
  employee_id?: any;
  employee_name?: string;
  assigned_to?: any;
  assigned_to_name?: string;
  assigned_to_ids?: any[];
  assignees?: any[];
  assigned_at?: string | null;
  created_by?: any;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  modified_at?: string;
  closed_at?: string | null;
  assignment_history?: AssignmentHistory[];
  comments?: TicketComment[];
  project?: {
    id?: number | string;
    name?: string;
    title?: string;
    status?: string;
  } | null;
  project_id?: number | string;
  project_name?: string;
}

/* =========================================================
   HELPERS
   ========================================================= */

const cleanText = (value: unknown): string => {
  if (typeof value === "string") return value.trim().replace(/^`+|`+$/g, "").trim();
  if (typeof value === "number") return String(value);
  return "";
};

const toScalarId = (value: unknown): string => {
  if (!value) return "";
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (typeof value === "object") {
    const o = value as any;
    return String(o.id || o.pk || o.employee_id || o.code || "").trim();
  }
  return "";
};

const normalizeTicketStatus = (value: unknown): TicketStatus => {
  const status = String(value || "").toLowerCase().trim();
  if (status === "in-progress" || status === "in progress" || status === "in_progress" || status === "under-review" || status === "under_review") {
    return "in_progress";
  }
  if (status === "resolved" || status === "completed" || status === "complete") return "resolved";
  if (status === "closed" || status === "close") return "closed";
  return "open";
};

const normalizeTicketPriority = (value: unknown): TicketPriority => {
  const priority = String(value || "").toLowerCase().trim();
  if (priority === "urgent" || priority === "critical") return "urgent";
  if (priority === "high") return "high";
  if (priority === "low") return "low";
  return "medium";
};

const formatTicketDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(value);
  }
};

const ticketStatusClass = (status: TicketStatus) => {
  switch (status) {
    case "in_progress":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "resolved":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "closed":
      return "bg-slate-100 text-slate-700 border-slate-300";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
};

const ticketStatusLabel = (status: TicketStatus) => {
  switch (status) {
    case "in_progress":
      return "In Progress";
    case "resolved":
      return "Resolved";
    case "closed":
      return "Closed";
    default:
      return "Open";
  }
};

const resolveAttachmentUrl = (rawUrl?: string | null): string =>
  resolveMediaUrl(rawUrl, "");

const ticketPriorityClass = (priority: TicketPriority) => {
  switch (priority) {
    case "urgent":
      return "bg-red-50 text-red-700 border-red-200 font-semibold";
    case "high":
      return "bg-orange-50 text-orange-700 border-orange-200";
    case "low":
      return "bg-slate-50 text-slate-600 border-slate-200";
    default:
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
  }
};

/* =========================================================
   TICKET PAGE CONTENT COMPONENT
   ========================================================= */

function EmployeeTicketDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const auth = useAuth();

  const ticketParamId = cleanText(params?.id);
  const backFromUrl = searchParams.get("from");
  const fallbackProjectId = searchParams.get("projectId");

  // Local state
  const [ticket, setTicket] = useState<EmployeeTicket | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Current logged in employee info
  const [employee, setEmployee] = useState<any | null>(null);

  // Comments state
  const [newCommentText, setNewCommentText] = useState<string>("");
  const [commentAttachedFiles, setCommentAttachedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const commentTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [commentTab, setCommentTab] = useState<"write" | "preview">("write");
  const [commentSaving, setCommentSaving] = useState<boolean>(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState<string>("");
  const [updatingTicket, setUpdatingTicket] = useState<boolean>(false);

  // Open action dropdown
  const [activeMenuCommentId, setActiveMenuCommentId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeMenuCommentId) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const wrapper = target?.closest('[data-comment-menu-id]') as HTMLElement | null;
      if (wrapper && wrapper.dataset.commentMenuId === String(activeMenuCommentId)) return;
      setActiveMenuCommentId(null);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [activeMenuCommentId]);

  // Authentication header
  const getAuthHeader = useCallback((): Record<string, string> => {
    const token = getEmployeeAccessToken();
    if (!token) {
      router.push("/employee/login");
      return {};
    }
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }, [router]);

  // Load employee profile
  useEffect(() => {
    let cancelled = false;
    async function loadEmployee() {
      try {
        const res = await fetch(`${API_URL}/api/employees/me/`, {
          headers: getAuthHeader(),
        });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setEmployee(data);
        }
      } catch (err) {
        console.error("Error loading employee profile:", err);
      }
    }
    loadEmployee();
    return () => {
      cancelled = true;
    };
  }, [getAuthHeader]);

  // Load Ticket Details & Comments
  const loadTicket = useCallback(async () => {
    if (!ticketParamId) return;
    setLoading(true);
    setError(null);

    try {
      const headers = getAuthHeader();
      let ticketData: any = null;

      // 1. Fetch ticket detail from standard endpoint
      try {
        const res = await fetch(
          `${API_URL}/api/employee-tickets/${encodeURIComponent(ticketParamId)}/`,
          { headers }
        );
        if (res.ok) {
          const json = await res.json();
          ticketData =
            json && typeof json === "object" && json.ticket && typeof json.ticket === "object"
              ? { ...json, ...json.ticket }
              : json;
        }
      } catch (e) {
        console.warn("Standard ticket endpoint failed:", e);
      }

      // 2. If not found or if projectId is known, try project ticket query
      if (!ticketData && fallbackProjectId) {
        try {
          const pRes = await fetch(
            `${API_URL}/api/private-projects/${encodeURIComponent(fallbackProjectId)}/tickets/`,
            { headers }
          );
          if (pRes.ok) {
            const list = await pRes.json();
            const arr = Array.isArray(list) ? list : list?.results || [];
            const found = arr.find(
              (t: any) => String(t.id) === ticketParamId || String(t.ticket_number) === ticketParamId
            );
            if (found) {
              ticketData = found;
            }
          }
        } catch (e) {
          console.warn("Project tickets fallback failed:", e);
        }
      }

      if (!ticketData) {
        setError("Ticket not found or you do not have permission to view it.");
        setLoading(false);
        return;
      }

      setTicket(ticketData);

      // Load comments
      await loadComments(ticketParamId);
    } catch (err: any) {
      console.error("Error loading ticket:", err);
      setError(err?.message || "Failed to load ticket details.");
    } finally {
      setLoading(false);
    }
  }, [ticketParamId, fallbackProjectId, getAuthHeader]);

  // Load comments
  const loadComments = async (id: string) => {
    try {
      const res = await fetch(
        `${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/comments/`,
        { headers: getAuthHeader() }
      );
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.results || [];
        setComments(list);
      }
    } catch (err) {
      console.error("Error fetching comments:", err);
    }
  };

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  // Check if current user is assigned
  const isAssignedToMe = useMemo(() => {
    if (!ticket || !employee) return false;
    const empId = toScalarId(employee.id);
    const empCode = toScalarId(employee.employee_id);

    // Direct assigned_to
    const assignedToId = toScalarId(ticket.assigned_to);
    if (empId && assignedToId === empId) return true;
    if (empCode && assignedToId === empCode) return true;

    // Direct employee field
    const ticketEmpId = toScalarId(ticket.employee);
    if (empId && ticketEmpId === empId) return true;

    // Check assignees array
    if (Array.isArray(ticket.assignees)) {
      for (const a of ticket.assignees) {
        const aId = toScalarId(a);
        if (empId && aId === empId) return true;
        if (empCode && aId === empCode) return true;
        if (typeof a === "object" && a !== null) {
          const aCode = toScalarId((a as any).employee_id);
          if (empCode && aCode === empCode) return true;
        }
      }
    }

    return false;
  }, [ticket, employee]);

  // Status and Priority values
  const currentStatus = normalizeTicketStatus(ticket?.status);
  const currentPriority = normalizeTicketPriority(ticket?.priority);

  // Patch Ticket Status / Priority
  const handleUpdateTicket = async (updates: Partial<EmployeeTicket>) => {
    if (!ticketParamId || updatingTicket) return;
    setUpdatingTicket(true);

    try {
      const res = await fetch(
        `${API_URL}/api/employee-tickets/${encodeURIComponent(ticketParamId)}/`,
        {
          method: "PATCH",
          headers: getAuthHeader(),
          body: JSON.stringify(updates),
        }
      );

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        alert(errJson?.detail || errJson?.error || "Failed to update ticket.");
        return;
      }

      const updated = await res.json().catch(() => null);
      setTicket((prev) => ({
        ...prev,
        ...(updated && typeof updated === "object" ? updated : {}),
        ...updates,
        updated_at: new Date().toISOString(),
      }));
    } catch (err) {
      console.error("Error updating ticket:", err);
      alert("Network error while updating ticket.");
    } finally {
      setUpdatingTicket(false);
    }
  };

  // Formatting helper for GitHub-style comment toolbar
  const applyMarkdown = (action: string) => {
    const textarea = commentTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const val = newCommentText;
    const selected = val.substring(start, end);

    let replacement = "";
    let selectStart = start;
    let selectEnd = end;

    switch (action) {
      case "bold": {
        if (selected) {
          replacement = `**${selected}**`;
          selectStart = start + 2;
          selectEnd = start + 2 + selected.length;
        } else {
          replacement = "**bold text**";
          selectStart = start + 2;
          selectEnd = start + 11;
        }
        break;
      }
      case "italic": {
        if (selected) {
          replacement = `*${selected}*`;
          selectStart = start + 1;
          selectEnd = start + 1 + selected.length;
        } else {
          replacement = "*italic text*";
          selectStart = start + 1;
          selectEnd = start + 12;
        }
        break;
      }
      case "heading": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n### " : "### ";
        if (selected) {
          replacement = `${prefix}${selected}`;
          selectStart = start + prefix.length;
          selectEnd = selectStart + selected.length;
        } else {
          replacement = `${prefix}Heading`;
          selectStart = start + prefix.length;
          selectEnd = selectStart + 7;
        }
        break;
      }
      case "link": {
        if (selected) {
          replacement = `[${selected}](url)`;
          selectStart = start + selected.length + 3;
          selectEnd = selectStart + 3;
        } else {
          replacement = `[link text](https://example.com)`;
          selectStart = start + 1;
          selectEnd = start + 10;
        }
        break;
      }
      case "ul": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l) => (l.startsWith("- ") ? l : `- ${l}`)).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}- List item`;
          selectStart = start + prefix.length + 2;
          selectEnd = selectStart + 9;
        }
        break;
      }
      case "ol": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l, i) => `${i + 1}. ${l.replace(/^\d+\.\s*/, "")}`).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}1. List item`;
          selectStart = start + prefix.length + 3;
          selectEnd = selectStart + 9;
        }
        break;
      }
      case "task": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l) => (l.match(/^-\s*\[[ x]\]\s*/) ? l : `- [ ] ${l}`)).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}- [ ] Task item`;
          selectStart = start + prefix.length + 6;
          selectEnd = selectStart + 9;
        }
        break;
      }
      case "quote": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          const lines = selected.split("\n");
          replacement = prefix + lines.map((l) => (l.startsWith("> ") ? l : `> ${l}`)).join("\n");
          selectStart = start + prefix.length;
          selectEnd = start + replacement.length;
        } else {
          replacement = `${prefix}> Quote`;
          selectStart = start + prefix.length + 2;
          selectEnd = selectStart + 5;
        }
        break;
      }
      case "code": {
        if (selected) {
          replacement = `\`${selected}\``;
          selectStart = start + 1;
          selectEnd = start + 1 + selected.length;
        } else {
          replacement = "`code`";
          selectStart = start + 1;
          selectEnd = start + 5;
        }
        break;
      }
      case "codeblock": {
        const prefix = start > 0 && val[start - 1] !== "\n" ? "\n" : "";
        if (selected) {
          replacement = `${prefix}\`\`\`\n${selected}\n\`\`\`\n`;
          selectStart = start + prefix.length + 4;
          selectEnd = selectStart + selected.length;
        } else {
          replacement = `${prefix}\`\`\`\ncode block\n\`\`\`\n`;
          selectStart = start + prefix.length + 4;
          selectEnd = selectStart + 10;
        }
        break;
      }
      default:
        return;
    }

    const updated = val.substring(0, start) + replacement + val.substring(end);
    setNewCommentText(updated);

    requestAnimationFrame(() => {
      if (commentTextareaRef.current) {
        commentTextareaRef.current.focus();
        commentTextareaRef.current.setSelectionRange(selectStart, selectEnd);
      }
    });
  };

  // Post new comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newCommentText.trim();
    if ((!text && commentAttachedFiles.length === 0) || !ticketParamId || commentSaving) return;

    setCommentSaving(true);
    try {
      let res: Response;
      if (commentAttachedFiles.length > 0) {
        const formData = new FormData();
        formData.append("ticket", String(ticketParamId));
        if (text) formData.append("text", text);
        commentAttachedFiles.forEach((f) => {
          formData.append("files", f);
        });

        const token = getEmployeeAccessToken();
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        res = await fetch(
          `${API_URL}/api/employee-tickets/${encodeURIComponent(ticketParamId)}/comments/`,
          {
            method: "POST",
            headers,
            body: formData,
          }
        );
      } else {
        res = await fetch(
          `${API_URL}/api/employee-tickets/${encodeURIComponent(ticketParamId)}/comments/`,
          {
            method: "POST",
            headers: getAuthHeader(),
            body: JSON.stringify({ text }),
          }
        );
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        alert(errData?.detail || errData?.error || "Failed to post comment.");
        return;
      }

      setNewCommentText("");
      setCommentTab("write");
      setCommentAttachedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadComments(ticketParamId);
    } catch (err) {
      console.error("Error posting comment:", err);
      alert("Network error while posting comment.");
    } finally {
      setCommentSaving(false);
    }
  };

  // Edit comment
  const handleSaveEditComment = async (commentId: string | number) => {
    const text = editingCommentText.trim();
    if (!text || !ticketParamId) return;

    try {
      const res = await fetch(
        `${API_URL}/api/employee-tickets/${encodeURIComponent(ticketParamId)}/comments/${encodeURIComponent(String(commentId))}/`,
        {
          method: "PATCH",
          headers: getAuthHeader(),
          body: JSON.stringify({ text }),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        alert(errData?.detail || "Failed to edit comment.");
        return;
      }

      setEditingCommentId(null);
      setEditingCommentText("");
      await loadComments(ticketParamId);
    } catch (err) {
      console.error("Error editing comment:", err);
      alert("Network error while editing comment.");
    }
  };

  // Delete comment
  const handleDeleteComment = async (commentId: string | number) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    if (!ticketParamId) return;

    try {
      const res = await fetch(
        `${API_URL}/api/employee-tickets/${encodeURIComponent(ticketParamId)}/comments/${encodeURIComponent(String(commentId))}/`,
        {
          method: "DELETE",
          headers: getAuthHeader(),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        alert(errData?.detail || "Failed to delete comment.");
        return;
      }

      await loadComments(ticketParamId);
    } catch (err) {
      console.error("Error deleting comment:", err);
      alert("Network error while deleting comment.");
    }
  };

  // Back Navigation Handler - Always redirects to ticket landing page
  const handleBack = () => {
    router.push("/employee/dashboard?tab=tickets");
  };

  // Title and Number resolution
  const ticketNumber =
    ticket?.ticket_number || ticket?.ticket_no || (ticketParamId ? `#${ticketParamId}` : "Ticket");
  const ticketTitle =
    cleanText(ticket?.title || ticket?.ticket_title || ticket?.subject || ticket?.Ticket_Title) ||
    "Untitled Ticket";
  const ticketDesc = cleanText(ticket?.description || ticket?.details) || "No description provided.";
  const projectName =
    ticket?.project?.name ||
    ticket?.project?.title ||
    ticket?.project_name ||
    (fallbackProjectId ? `Project #${fallbackProjectId}` : null);
  const projectId = ticket?.project?.id || ticket?.project_id || fallbackProjectId;

  // Creator label
  const creatorName = (() => {
    if (!ticket) return "Reporter";
    if (ticket.created_by) {
      return (
        cleanText(ticket.created_by.name) ||
        cleanText(ticket.created_by.username) ||
        cleanText(ticket.created_by.email) ||
        "Admin"
      );
    }
    if (ticket.employee_name) return ticket.employee_name;
    if (ticket.employee) {
      return (
        cleanText(ticket.employee.name) ||
        cleanText(ticket.employee.username) ||
        cleanText(ticket.employee.employee_id) ||
        "Employee"
      );
    }
    return "Admin";
  })();

  // -------------------------------------------------------------
  // Render: Loading State
  // -------------------------------------------------------------
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 pt-24 flex flex-col items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
          <span className="text-sm font-medium">Loading ticket details...</span>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // Render: Error State
  // -------------------------------------------------------------
  if (error || !ticket) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 pt-24 flex flex-col items-center justify-center">
        <Card className="max-w-md w-full border-red-200 bg-white shadow-sm p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 mb-4">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Ticket Unavailable</h2>
          <p className="text-sm text-slate-600 mb-6">{error || "Unable to display this ticket."}</p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={handleBack} className="flex items-center gap-1.5">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Tickets
            </Button>
            <Button onClick={() => void loadTicket()} className="bg-blue-600 hover:bg-blue-700 text-white">
              <RefreshCw className="mr-1.5 h-4 w-4" />
              Try Again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // -------------------------------------------------------------
  // Render: Main Ticket Page
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-50 pb-16 pt-16 md:pt-20">
      {/* TOP BREADCRUMB / HERO BAR */}
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur shadow-xs sticky top-[64px] md:top-[80px] z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Back Button & Breadcrumbs */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBack}
                className="h-9 px-3.5 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:text-blue-700 hover:border-blue-400 transition shadow-xs flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4 text-slate-600" />
                <span>Back to Tickets</span>
              </Button>

              <div className="h-4 w-px bg-slate-200" />

              <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                <Link href="/employee/dashboard" className="hover:text-blue-600 transition">
                  Dashboard
                </Link>
                <span>/</span>
                <Link href="/employee/dashboard?tab=tickets" className="hover:text-blue-600 transition">
                  Tickets
                </Link>
                {projectId && (
                  <>
                    <span>/</span>
                    <Link
                      href={`/employee/private-projects/${projectId}`}
                      className="hover:text-blue-600 transition truncate max-w-[150px]"
                    >
                      {projectName || `Project #${projectId}`}
                    </Link>
                  </>
                )}
                <span>/</span>
                <span className="font-mono text-slate-800 font-semibold">{ticketNumber}</span>
              </div>
            </div>

            {/* Header Right Badges / Actions */}
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={`text-xs px-2.5 py-0.5 capitalize ${ticketStatusClass(currentStatus)}`}>
                {ticketStatusLabel(currentStatus)}
              </Badge>
              <Badge variant="outline" className={`text-xs px-2.5 py-0.5 capitalize ${ticketPriorityClass(currentPriority)}`}>
                {currentPriority}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadTicket()}
                className="h-8 px-2 text-xs text-slate-600 hover:text-slate-900"
                title="Refresh ticket"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${updatingTicket ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </div>
      </header>

     
      {/* MAIN CONTAINER */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* TICKET TITLE & KEY METADATA */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
            <span className="font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded px-2 py-0.5">
              {ticketNumber}
            </span>

            {projectName && projectId && (
              <Link
                href={`/employee/private-projects/${projectId}`}
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 border border-slate-200 rounded px-2 py-0.5 transition"
              >
                <Briefcase className="h-3 w-3 text-slate-500" />
                {projectName}
                <ExternalLink className="h-2.5 w-2.5 text-slate-400" />
              </Link>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {ticketTitle}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Created {formatTicketDate(ticket.created_at || ticket.createdAt)}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-400" />
              Reported by <strong className="font-semibold text-slate-700">{creatorName}</strong>
            </span>
            {ticket.updated_at && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                  Updated {formatTicketDate(ticket.updated_at)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* 2-COLUMN LAYOUT: MAIN CONTENT + SIDEBAR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 8 COLUMNS: DESCRIPTION & DISCUSSION */}
          <div className="lg:col-span-8 space-y-6">
            {/* DESCRIPTION CARD */}
            <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <span>Description</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="whitespace-pre-wrap rounded-lg bg-slate-50 border border-slate-200/80 p-5 text-sm text-slate-700 leading-relaxed min-h-[100px]">
                  {ticketDesc}
                </div>
              </CardContent>
            </Card>

            {/* DISCUSSION & ACTIVITY CARD */}
            <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  <CardTitle className="text-sm font-bold text-slate-800">Discussion & Activity</CardTitle>
                  <Badge variant="outline" className="ml-1 border-slate-200 bg-white text-slate-700 text-xs px-2 py-0.5 font-semibold">
                    {comments.length}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* COMMENT LIST */}
                <div className="space-y-4">
                  {comments.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 bg-slate-50/50">
                      No comments yet. Leave a status update or message below to start the discussion.
                    </div>
                  ) : (
                    comments.map((comment, index) => {
                      const cId = String(comment.id ?? index);
                      const isEditing = editingCommentId === cId;
                      const author =
                        cleanText(comment.author_name) ||
                        cleanText(comment.employee_name) ||
                        cleanText(comment.author) ||
                        "User";
                      const dateStr = formatTicketDate(comment.created_at || comment.createdAt);

                      // Check if comment belongs to current user
                      const isMyComment =
                        comment.can_edit ||
                        (employee &&
                          (cleanText(comment.author_employee_id) === cleanText(employee.employee_id) ||
                            cleanText(comment.author_name) === cleanText(employee.name)));

                      return (
                        <div key={cId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300">
                          {/* Comment Header */}
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                                {author.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-xs font-bold text-slate-900">{author}</span>
                              <span className="text-xs text-slate-400">•</span>
                              <span className="text-xs text-slate-500">{dateStr}</span>
                            </div>

                            {/* Comment Actions Menu (for author) */}
                            {isMyComment && !isEditing && (
                              <div className="relative" data-comment-menu-id={cId}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-slate-400 hover:text-slate-700"
                                  onClick={() =>
                                    setActiveMenuCommentId((prev) => (prev === cId ? null : cId))
                                  }
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>

                                {activeMenuCommentId === cId && (
                                  <div className="absolute right-0 top-8 z-20 w-32 rounded-lg border border-slate-200 bg-white p-1 shadow-lg text-xs">
                                    <button
                                      type="button"
                                      className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-slate-700 hover:bg-slate-100"
                                      onClick={() => {
                                        setEditingCommentId(cId);
                                        setEditingCommentText(cleanText(comment.text));
                                        setActiveMenuCommentId(null);
                                      }}
                                    >
                                      <Pencil className="h-3 w-3 text-slate-500" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-red-600 hover:bg-red-50"
                                      onClick={() => {
                                        setActiveMenuCommentId(null);
                                        void handleDeleteComment(comment.id ?? cId);
                                      }}
                                    >
                                      <Trash2 className="h-3 w-3 text-red-500" />
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Comment Body / Edit Form */}
                          {isEditing ? (
                            <div className="mt-3 space-y-2.5">
                              <Textarea
                                value={editingCommentText}
                                onChange={(e) => setEditingCommentText(e.target.value)}
                                className="min-h-[80px] text-sm"
                                placeholder="Edit your comment..."
                              />
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  onClick={() => setEditingCommentId(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                                  onClick={() => void handleSaveEditComment(comment.id ?? cId)}
                                >
                                  Save Changes
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 pl-9">
                              {cleanText(comment.text) && (
                                <div className="text-sm text-slate-700 leading-relaxed">
                                  <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                      p: ({ node, ...props }) => <p className="mb-2 last:mb-0 leading-relaxed whitespace-pre-wrap" {...props} />,
                                      h1: ({ node, ...props }) => <h1 className="text-base font-bold mt-2.5 mb-1.5 text-slate-900" {...props} />,
                                      h2: ({ node, ...props }) => <h2 className="text-sm font-bold mt-2 mb-1 text-slate-900" {...props} />,
                                      h3: ({ node, ...props }) => <h3 className="text-xs font-bold mt-1.5 mb-1 text-slate-900" {...props} />,
                                      ul: ({ node, ...props }) => <ul className="list-disc pl-5 my-1.5 space-y-0.5 text-slate-700" {...props} />,
                                      ol: ({ node, ...props }) => <ol className="list-decimal pl-5 my-1.5 space-y-0.5 text-slate-700" {...props} />,
                                      li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
                                      blockquote: ({ node, ...props }) => (
                                        <blockquote className="border-l-4 border-slate-300 pl-3 py-1 my-2 italic text-slate-600 bg-slate-50 rounded-r" {...props} />
                                      ),
                                      code: ({ node, inline, ...props }: { node?: any; inline?: boolean; [key: string]: any }) =>
                                        inline ? (
                                          <code className="rounded bg-slate-100 px-1 py-0.5 text-xs font-mono text-slate-800" {...props} />
                                        ) : (
                                          <code className="block overflow-x-auto rounded bg-slate-100 p-2.5 my-2 text-xs font-mono text-slate-800" {...props} />
                                        ),
                                      a: ({ node, ...props }) => (
                                        <a className="text-blue-600 underline hover:text-blue-800" target="_blank" rel="noreferrer" {...props} />
                                      ),
                                    }}
                                  >
                                    {cleanText(comment.text)}
                                  </ReactMarkdown>
                                </div>
                              )}

                              {/* Comment Attachments */}
                              {comment.attachments && comment.attachments.length > 0 && (
                                <div className="pt-2">
                                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Attachments ({comment.attachments.length})
                                  </div>
                                  <div className="flex flex-wrap gap-2.5">
                                    {comment.attachments.map((att, attIdx) => {
                                      const rawUrl = att.file_url || att.url || att.file || "";
                                      const fileUrl = resolveAttachmentUrl(rawUrl);
                                      const fileName = att.file_name || `Attachment ${attIdx + 1}`;
                                      const isImage =
                                        /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(fileName) ||
                                        /image\//i.test(fileUrl);

                                      return (
                                        <div
                                          key={att.id || attIdx}
                                          className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-xs"
                                        >
                                          {isImage && fileUrl ? (
                                            <div className="flex flex-col">
                                              <a
                                                href={fileUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="block hover:opacity-90"
                                                title="View image"
                                              >
                                                <img
                                                  src={fileUrl}
                                                  alt={fileName}
                                                  className="h-24 w-24 object-cover"
                                                />
                                              </a>
                                              <div className="flex items-center justify-between gap-1 p-1 bg-white border-t border-slate-200 text-[11px]">
                                                <span className="max-w-[70px] truncate font-medium text-slate-700" title={fileName}>
                                                  {fileName}
                                                </span>
                                                <a
                                                  href={fileUrl}
                                                  download={fileName}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="text-blue-600 hover:text-blue-800"
                                                  title="Download"
                                                >
                                                  <Download className="h-3 w-3" />
                                                </a>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="inline-flex max-w-full items-center gap-2 px-3 py-2 text-slate-700 bg-white">
                                              <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                              <a
                                                href={fileUrl || "#"}
                                                target={fileUrl ? "_blank" : undefined}
                                                rel="noreferrer"
                                                className="truncate hover:text-blue-700 font-medium max-w-[140px]"
                                                title={fileName}
                                              >
                                                {fileName}
                                              </a>
                                              {fileUrl && (
                                                <a
                                                  href={fileUrl}
                                                  download={fileName}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="text-slate-400 hover:text-blue-600 ml-1"
                                                  title="Download"
                                                >
                                                  <Download className="h-3.5 w-3.5" />
                                                </a>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* ADD COMMENT FORM */}
                <form onSubmit={handleAddComment} className="pt-4 border-t border-slate-100">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Add a Comment
                  </label>
                  {/* GitHub-style Formatting Toolbar & Comment Editor Box */}
                  <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all mb-3">
                    {/* Toolbar Header: Tabs on Left, Formatting Controls on Right */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-200 bg-slate-50/80 px-3 py-1.5">
                      {/* Write / Preview Tab Toggles */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setCommentTab("write")}
                          className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                            commentTab === "write"
                              ? "bg-white text-slate-900 shadow-2xs border border-slate-200/80"
                              : "text-slate-500 hover:text-slate-900 hover:bg-slate-200/50"
                          }`}
                        >
                          Write
                        </button>
                        <button
                          type="button"
                          onClick={() => setCommentTab("preview")}
                          className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                            commentTab === "preview"
                              ? "bg-white text-slate-900 shadow-2xs border border-slate-200/80"
                              : "text-slate-500 hover:text-slate-900 hover:bg-slate-200/50"
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Preview
                        </button>
                      </div>

                      {/* Formatting Actions (Visible in Write mode) */}
                      {commentTab === "write" && (
                        <div className="flex items-center flex-wrap gap-0.5">
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("heading")}
                            title="Add heading (###)"
                            aria-label="Add heading"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <Heading className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("bold")}
                            title="Add bold text (**bold**)"
                            aria-label="Add bold text"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <Bold className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("italic")}
                            title="Add italic text (*italic*)"
                            aria-label="Add italic text"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <Italic className="h-3.5 w-3.5" />
                          </button>

                          <div className="h-3.5 w-px bg-slate-300 mx-1" />

                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("quote")}
                            title="Insert quote (> quote)"
                            aria-label="Insert quote"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <Quote className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("code")}
                            title="Insert inline code (`code`)"
                            aria-label="Insert inline code"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <Code className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("codeblock")}
                            title="Insert code block (```)"
                            aria-label="Insert code block"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <Code2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("link")}
                            title="Insert link ([text](url))"
                            aria-label="Insert link"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </button>

                          <div className="h-3.5 w-px bg-slate-300 mx-1" />

                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("ul")}
                            title="Add bulleted list (- item)"
                            aria-label="Add bulleted list"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <List className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("ol")}
                            title="Add numbered list (1. item)"
                            aria-label="Add numbered list"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <ListOrdered className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => applyMarkdown("task")}
                            title="Add task checklist (- [ ] task)"
                            aria-label="Add task checklist"
                            className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition"
                          >
                            <ListTodo className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Editor / Preview Area */}
                    {commentTab === "write" ? (
                      <Textarea
                        ref={commentTextareaRef}
                        value={newCommentText}
                        onChange={(e) => setNewCommentText(e.target.value)}
                        placeholder="Write a message, update your progress, or mention blockers..."
                        rows={4}
                        className="w-full text-sm rounded-none border-0 focus-visible:ring-0 focus-visible:ring-offset-0 p-3 bg-transparent resize-y min-h-[110px]"
                      />
                    ) : (
                      <div className="p-4 min-h-[110px] max-h-[350px] overflow-y-auto text-sm text-slate-800 bg-white">
                        {newCommentText.trim() ? (
                          <div className="text-sm text-slate-800 leading-relaxed">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                p: ({ node, ...props }) => <p className="mb-2 last:mb-0 leading-relaxed whitespace-pre-wrap" {...props} />,
                                h1: ({ node, ...props }) => <h1 className="text-base font-bold mt-2.5 mb-1.5 text-slate-900" {...props} />,
                                h2: ({ node, ...props }) => <h2 className="text-sm font-bold mt-2 mb-1 text-slate-900" {...props} />,
                                h3: ({ node, ...props }) => <h3 className="text-xs font-bold mt-1.5 mb-1 text-slate-900" {...props} />,
                                ul: ({ node, ...props }) => <ul className="list-disc pl-5 my-1.5 space-y-0.5 text-slate-700" {...props} />,
                                ol: ({ node, ...props }) => <ol className="list-decimal pl-5 my-1.5 space-y-0.5 text-slate-700" {...props} />,
                                li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
                                blockquote: ({ node, ...props }) => (
                                  <blockquote className="border-l-4 border-slate-300 pl-3 py-1 my-2 italic text-slate-600 bg-slate-50 rounded-r" {...props} />
                                ),
                                code: ({ node, inline, ...props }: { node?: any; inline?: boolean; [key: string]: any }) =>
                                  inline ? (
                                    <code className="rounded bg-slate-100 px-1 py-0.5 text-xs font-mono text-slate-800" {...props} />
                                  ) : (
                                    <code className="block overflow-x-auto rounded bg-slate-100 p-2.5 my-2 text-xs font-mono text-slate-800" {...props} />
                                  ),
                                a: ({ node, ...props }) => (
                                  <a className="text-blue-600 underline hover:text-blue-800" target="_blank" rel="noreferrer" {...props} />
                                ),
                              }}
                            >
                              {newCommentText}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <p className="text-slate-400 italic text-xs py-4 text-center">Nothing to preview</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Attached files preview chips */}
                  {commentAttachedFiles.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {commentAttachedFiles.map((file, fIdx) => (
                        <div
                          key={`${file.name}-${fIdx}`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs text-blue-700 font-medium"
                        >
                          <Paperclip className="h-3 w-3" />
                          <span className="max-w-[150px] truncate">{file.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCommentAttachedFiles((prev) =>
                                prev.filter((_, i) => i !== fIdx)
                              )
                            }
                            className="ml-1 text-blue-400 hover:text-blue-700"
                            title="Remove file"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <input
                    type="file"
                    ref={fileInputRef}
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        const newFiles = Array.from(e.target.files);
                        setCommentAttachedFiles((prev) => [...prev, ...newFiles]);
                      }
                    }}
                  />

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-medium text-slate-600 border-slate-200 hover:bg-slate-50"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Paperclip className="mr-1.5 h-3.5 w-3.5 text-slate-500" />
                        Attach Files
                      </Button>
                      <span className="text-xs text-slate-400 hidden sm:inline">
                        Images and documents supported.
                      </span>
                    </div>

                    <Button
                      type="submit"
                      disabled={commentSaving || (!newCommentText.trim() && commentAttachedFiles.length === 0)}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 h-8"
                    >
                      {commentSaving ? (
                        <>
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          Posting...
                        </>
                      ) : (
                        <>
                          <Send className="mr-1.5 h-3.5 w-3.5" />
                          Post Comment
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* RIGHT 4 COLUMNS: SIDEBAR (STATUS, PRIORITY, ASSIGNEES, QUICK ACTIONS) */}
          <div className="lg:col-span-4 space-y-6">
            {/* STATUS & PRIORITY CONTROLS CARD */}
            <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-5 py-3.5">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Ticket Status & Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {/* Status Selector */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Current Status
                  </label>
                  <select
                    value={currentStatus}
                    disabled={updatingTicket}
                    onChange={(e) =>
                      void handleUpdateTicket({
                        status: e.target.value as TicketStatus,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                {/* Priority Selector */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Priority Level
                  </label>
                  <select
                    value={currentPriority}
                    disabled={updatingTicket}
                    onChange={(e) =>
                      void handleUpdateTicket({
                        priority: e.target.value as TicketPriority,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                {/* Quick Status Action Buttons */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="mb-2 block text-xs font-semibold text-slate-600">
                    Quick Status Actions
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingTicket || currentStatus === "in_progress"}
                      className="h-7 text-xs font-medium hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      onClick={() => void handleUpdateTicket({ status: "in_progress" })}
                    >
                      Start Work
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingTicket || currentStatus === "resolved"}
                      className="h-7 text-xs font-medium hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                      onClick={() => void handleUpdateTicket({ status: "resolved" })}
                    >
                      Mark Resolved
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingTicket || currentStatus === "closed"}
                      className="h-7 text-xs font-medium hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700"
                      onClick={() => void handleUpdateTicket({ status: "closed" })}
                    >
                      Close Ticket
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingTicket || currentStatus === "open"}
                      className="h-7 text-xs font-medium hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
                      onClick={() => void handleUpdateTicket({ status: "open" })}
                    >
                      Reopen
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* PROJECT INFORMATION CARD */}
            <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-5 py-3.5">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                  <span>Project Details</span>
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                {projectName ? (
                  <div>
                    <div className="text-xs text-slate-400">Assigned Project</div>
                    <div className="text-sm font-bold text-slate-800 mt-0.5">{projectName}</div>
                    {projectId && (
                      <Link
                        href={`/employee/private-projects/${projectId}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 mt-2.5 hover:underline"
                      >
                        View Project Scope & Team
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">
                    No linked project. This is a general employee ticket.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ASSIGNEES CARD */}
            <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-5 py-3.5">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                  <span>Team Assignees</span>
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                {Array.isArray(ticket.assignees) && ticket.assignees.length > 0 ? (
                  <div className="space-y-2">
                    {ticket.assignees.map((a: any, idx: number) => {
                      const aName =
                        typeof a === "object" ? a.name || a.username || a.employee_id : String(a);
                      const aId = typeof a === "object" ? toScalarId(a.id || a.employee_id) : String(a);
                      const myId = toScalarId(employee?.id);
                      const myCode = toScalarId(employee?.employee_id);
                      const isMe = (myId && aId === myId) || (myCode && aId === myCode);

                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between rounded-lg border p-2.5 text-xs transition ${
                            isMe ? "border-indigo-200 bg-indigo-50/50" : "border-slate-200 bg-white"
                          }`}
                        >
                          <span className="font-semibold text-slate-800 flex items-center gap-2">
                            <UserCheck className={`h-3.5 w-3.5 ${isMe ? "text-indigo-600" : "text-slate-400"}`} />
                            {aName}
                          </span>
                          {isMe && (
                            <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                              You
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : ticket.assigned_to_name || ticket.assigned_to ? (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                    <div className="text-slate-400 text-[11px] mb-0.5">Assigned To</div>
                    <div className="font-semibold text-slate-800">
                      {cleanText(ticket.assigned_to_name) ||
                        cleanText(ticket.assigned_to?.name) ||
                        "Assigned Member"}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                    No team members assigned yet.
                  </div>
                )}

                {ticket.assigned_at && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                    Assigned on: <strong className="font-medium text-slate-700">{formatTicketDate(ticket.assigned_at)}</strong>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ASSIGNMENT HISTORY (IF AVAILABLE) */}
            {Array.isArray(ticket.assignment_history) && ticket.assignment_history.length > 0 && (
              <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
                <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-5 py-3.5">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Assignment History
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-2">
                  {ticket.assignment_history.map((hist: any, index: number) => (
                    <div
                      key={hist?.id ?? index}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs text-slate-600"
                    >
                      <div className="font-semibold text-slate-800">
                        {hist?.to_employee ? `Assigned to ${hist.to_employee}` : "Assignment update"}
                      </div>
                      {hist?.reason && <p className="text-slate-500 mt-0.5">{hist.reason}</p>}
                      {hist?.at && <p className="text-slate-400 text-[10px] mt-1">{formatTicketDate(hist.at)}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function EmployeeTicketDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="flex items-center gap-2.5 text-slate-600 text-sm">
            <RefreshCw className="h-5 w-5 animate-spin text-blue-600" />
            Loading ticket page...
          </div>
        </div>
      }
    >
      <EmployeeTicketDetailContent />
    </Suspense>
  );
}

