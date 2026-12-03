"use client";

import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import useAuth from "@/hooks/useAuth";
import WorkPlanAttachments from "@/components/project/WorkPlanAttachments";
import WorkPlanMarkdownEditor, { WorkPlanMarkdownRenderer } from "@/components/project/WorkPlanMarkdownEditor";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  ArrowLeft,
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock,
  Clock3,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderKanban,
  ListChecks,
  MessageSquare,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Ticket,
  User,
  UserPlus,
  Users,
  X,
  Send,
} from "lucide-react";

const cleanText = (value: unknown): string => {
  if (typeof value === "string") return value.trim().replace(/^`+|`+$/g, "").trim();
  if (typeof value === "number") return String(value);
  return "";
};

const resolveAttachmentUrl = (rawUrl?: string | null): string =>
  resolveMediaUrl(rawUrl, "");

const identityKeys = (value: any): string[] => {
  const out: string[] = [];
  const add = (v: any) => {
    const s = cleanText(v);
    if (s && !out.includes(s)) out.push(s);
  };

  if (value == null) return out;

  if (Array.isArray(value)) {
    value.forEach((v) => identityKeys(v).forEach(add));
    return out;
  }

  if (typeof value === "object") {
    add(value.id);
    add(value.pk);
    add(value.employee_id);
    add(value.employeeId);
    add(value.employee_code);
    add(value.user_id);
    add(value.userId);
    add(value.employee?.id);
    add(value.employee?.employee_id);
    add(value.employee?.employeeId);
    add(value.employee?.user_id);
    add(value.employee?.user?.id);
    add(value.employee?.user?.employee_id);
    add(value.user?.id);
    add(value.user?.employee_id);
    add(value.profile?.id);
    add(value.profile?.employee_id);
    return out;
  }

  add(value);
  return out;
};

const normalizeDailyUpdates = (assignment: any): any[] => {
  const raw =
    assignment?.daily_updates ??
    assignment?.dailyUpdates ??
    assignment?.daily_update ??
    assignment?.updates ??
    assignment?.daily_updates_list ??
    assignment?.dailyUpdatesList;

  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    for (const value of [raw.results, raw.data, raw.items, raw.list]) {
      if (Array.isArray(value)) return value;
    }
  }
  return [];
};

const formatDate = (value: any): string => {
  const raw = cleanText(value);
  if (!raw) return "Not set";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value: any): string => {
  const raw = cleanText(value);
  if (!raw) return "-";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeStatus = (value: any): string => {
  return cleanText(value).toLowerCase().replace(/_/g, "-") || "pending";
};

const statusClass = (value: any): string => {
  switch (normalizeStatus(value)) {
    case "completed":
    case "resolved":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "closed":
      return "border-slate-200 bg-slate-100 text-slate-700";
    case "ongoing":
    case "in-progress":
    case "in_progress":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "review":
      return "border-violet-200 bg-violet-50 text-violet-700";
    default:
      return "border-amber-200 bg-amber-50 text-amber-700";
  }
};

const getStatusStyle = (status: string) => {
  switch (normalizeStatus(status)) {
    case "completed":
      return {
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: "text-emerald-600",
        dot: "bg-emerald-500",
      };
    case "ongoing":
    case "in-progress":
    case "in_progress":
      return {
        badge: "bg-blue-50 text-blue-700 border-blue-200",
        icon: "text-blue-600",
        dot: "bg-blue-500",
      };
    case "review":
      return {
        badge: "bg-violet-50 text-violet-700 border-violet-200",
        icon: "text-violet-600",
        dot: "bg-violet-500",
      };
    default:
      return {
        badge: "bg-amber-50 text-amber-700 border-amber-200",
        icon: "text-amber-600",
        dot: "bg-amber-500",
      };
  }
};

const statusLabel = (value: any): string => {
  const status = normalizeStatus(value);
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const normalizePriority = (value: any): string => {
  const priority = cleanText(value).toLowerCase();
  return priority === "high" || priority === "low" || priority === "medium" || priority === "urgent"
    ? priority
    : "medium";
};

const priorityClass = (value: any): string => {
  switch (normalizePriority(value)) {
    case "urgent":
    case "high":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "low":
      return "border-slate-200 bg-slate-50 text-slate-600";
    default:
      return "border-blue-200 bg-blue-50 text-blue-700";
  }
};

const getTicketId = (ticket: any): number | null => {
  const raw = ticket?.id ?? ticket?.ticket_id ?? ticket?.ticketId ?? ticket?.ticket?.id ?? ticket?.pk;
  const number = Number(raw);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const getTicketNumber = (ticket: any): string => {
  const explicit = cleanText(ticket?.ticket_number ?? ticket?.ticketNumber ?? ticket?.ticket_no);
  if (explicit) return explicit;
  const id = getTicketId(ticket);
  return id ? `TCK-${String(id).padStart(6, "0")}` : "TCK-------";
};

const getTicketTitle = (ticket: any): string =>
  cleanText(ticket?.title) ||
  cleanText(ticket?.ticket_title) ||
  cleanText(ticket?.Ticket_Title) ||
  cleanText(ticket?.subject) ||
  `Ticket #${getTicketId(ticket) ?? "-"}`;

const getTicketDescription = (ticket: any): string =>
  cleanText(ticket?.description) || cleanText(ticket?.details) || "";

const getTicketEmployeeKeys = (ticket: any): string[] => {
  const employee = ticket?.employee;
  const rawKeys: any[] = [
    employee,
    ticket?.employee_id,
    ticket?.employeeId,
    ticket?.user_id,
    ticket?.userId,
    ticket?.employee?.user,
    ticket?.employee?.profile,
    ticket?.assigned_to,
    ticket?.assigned_to_id,
  ];

  if (Array.isArray(ticket?.assignees)) {
    ticket.assignees.forEach((a: any) => {
      rawKeys.push(a, a?.id, a?.employee_id, a?.employee_code);
    });
  }

  if (Array.isArray(ticket?.assigned_employee_ids)) {
    ticket.assigned_employee_ids.forEach((id: any) => {
      rawKeys.push(id, `id:${id}`, `emp:${id}`);
    });
  }

  if (Array.isArray(ticket?.assigned_employees)) {
    ticket.assigned_employees.forEach((a: any) => {
      rawKeys.push(a, a?.id, a?.employee_id, a?.employee_code);
    });
  }

  return identityKeys(rawKeys);
};

const getTicketEmployeeName = (ticket: any, employees: any[]): string => {
  const direct =
    cleanText(ticket?.employee_name) ||
    cleanText(ticket?.employee?.name) ||
    cleanText(ticket?.employee?.user?.name) ||
    cleanText(ticket?.employee?.user?.username);
  if (direct) return direct;

  const keys = new Set(getTicketEmployeeKeys(ticket));
  const employee = employees.find((emp: any) => identityKeys(emp).some((key) => keys.has(key)));
  return cleanText(employee?.name) || cleanText(employee?.username) || "Employee";
};

const getTicketAssigneeName = (ticket: any, employees: any[]): string => {
  if (Array.isArray(ticket?.assignees) && ticket.assignees.length > 0) {
    const list = ticket.assignees
      .map((a: any) => {
        const name = cleanText(a?.name) || cleanText(a?.employee_name) || (a?.id ? `Employee #${a.id}` : "");
        const code = cleanText(a?.employee_code) || cleanText(a?.employee_id);
        return code ? `${name} (${code})` : name;
      })
      .filter(Boolean);
    if (list.length > 0) return list.join(", ");
  }

  const assigned =
    ticket?.assigned_to ??
    ticket?.assigned_to_id ??
    ticket?.assigned_to_ids ??
    ticket?.assignees ??
    ticket?.Reassigned_to ??
    ticket?.reassigned_to;

  const assignedDirect =
    cleanText(assigned?.name) ||
    cleanText(assigned?.employee_name) ||
    cleanText(assigned?.user?.name) ||
    cleanText(assigned?.user?.username);
  if (assignedDirect) return assignedDirect;

  const keys = new Set(getTicketEmployeeKeys(ticket));
  const found = employees.find((emp: any) => identityKeys(emp).some((k) => keys.has(k)));
  return cleanText(found?.name) || cleanText(found?.username) || "Unassigned";
};

const unwrapList = (data: any): any[] => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    for (const key of ["results", "items", "data", "list"]) {
      if (Array.isArray(data[key])) return data[key];
    }
  }
  return [];
};

export default function EmployeePrivateProjectViewPage() {
  const params = useParams();
  const router = useRouter();
  const auth = useAuth();

  const projectId = useMemo(() => {
    const raw = (params as any)?.id;
    return Array.isArray(raw) ? raw[0] : raw;
  }, [params]);

  const [loading, setLoading] = useState(true);
  const [projectMeta, setProjectMeta] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [projectStatus, setProjectStatus] = useState("planned");
  const [timeline, setTimeline] = useState("");
  const [details, setDetails] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Logged-in employee
  const [currentEmployee, setCurrentEmployee] = useState<any | null>(null);

  // Tickets
  const [employeeTickets, setEmployeeTickets] = useState<any[]>([]);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("all");

  // Selected Ticket Modal (Clickable ticket containing all information)
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ticketComments, setTicketComments] = useState<any[]>([]);
  const [ticketCommentsLoading, setTicketCommentsLoading] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");
  const [ticketCommentFiles, setTicketCommentFiles] = useState<File[]>([]);
  const [postingComment, setPostingComment] = useState(false);
  const [patchingTicketStatus, setPatchingTicketStatus] = useState(false);

  // Daily Updates Drawer/Modal for team members
  const [dailyUpdatesModalData, setDailyUpdatesModalData] = useState<{
    memberName: string;
    updates: any[];
  } | null>(null);

  // Post Daily Update for logged-in employee
  const [dailyUpdateDraft, setDailyUpdateDraft] = useState("");
  const [postingDailyUpdate, setPostingDailyUpdate] = useState(false);

  // Work plan edit state
  const [isEditingWorkPlan, setIsEditingWorkPlan] = useState(false);
  const [editWorkPlanDraft, setEditWorkPlanDraft] = useState("");
  const [savingWorkPlan, setSavingWorkPlan] = useState(false);

  const handleSaveWorkPlan = async () => {
    const pid = cleanText(projectId);
    if (!pid) return;
    setSavingWorkPlan(true);
    try {
      const res = await auth.authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            project_description: editWorkPlanDraft,
          }),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail || `Failed to update work plan (${res.status})`);
      }

      setDetails(editWorkPlanDraft);
      setIsEditingWorkPlan(false);
    } catch (err: any) {
      alert(err?.message || "Failed to save work plan");
    } finally {
      setSavingWorkPlan(false);
    }
  };

  const projectProgress = useMemo(() => {
    const normStatus = normalizeStatus(projectStatus);
    const rawProgress = (projectMeta as any)?.completion_percentage ?? (projectMeta as any)?.progress ?? (projectMeta as any)?.completion ?? null;
    if (rawProgress !== null && rawProgress !== undefined && !Number.isNaN(Number(rawProgress))) {
      return Math.min(100, Math.max(0, Math.round(Number(rawProgress))));
    }
    if (normStatus === "completed") return 100;
    if (normStatus === "ongoing") return 50;
    return 0;
  }, [projectMeta, projectStatus]);

  // Load profile and employee list
  useEffect(() => {
    let cancelled = false;
    auth
      .authFetch(`${API_URL}/api/profile/`, { method: "GET" })
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) {
          const profile = await res.json();
          setCurrentEmployee(profile);
        }
      })
      .catch(() => {});

    auth
      .authFetch(`${API_URL}/api/employees/`, { method: "GET" })
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) {
          const list = unwrapList(await res.json());
          setEmployees(list);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [auth]);

  // Load project data
  const loadData = useCallback(async () => {
    const pid = cleanText(projectId);
    if (!pid) return;

    setLoading(true);
    try {
      const projectResponse = await auth
        .authFetch(`${API_URL}/api/private-projects/${encodeURIComponent(pid)}/`, {
          method: "GET",
        })
        .catch(() => null);

      if (!projectResponse?.ok) {
        setProjectMeta(null);
        setAssignments([]);
        return;
      }

      const raw = await projectResponse.json().catch(() => null);
      setProjectMeta(raw);

      const plan = raw?.plan && typeof raw.plan === "object" ? raw.plan : raw;
      const project = raw?.project && typeof raw.project === "object" ? raw.project : raw;

      setTitle(
        cleanText(plan?.project_name) ||
          cleanText(project?.title) ||
          cleanText(project?.name) ||
          "Private Project"
      );
      setTimeline(cleanText(plan?.timeline) || cleanText(project?.timeline));
      setDetails(
        cleanText(plan?.project_description) ||
          cleanText(project?.details) ||
          cleanText(project?.description)
      );
      setStartDate(cleanText(plan?.start_date));
      setEndDate(cleanText(plan?.end_date));

      const rawAttachments = Array.isArray(raw?.attachments)
        ? raw.attachments
        : Array.isArray(plan?.attachments)
        ? plan.attachments
        : [];
      setAttachments(rawAttachments);

      const rawAssignments = Array.isArray(plan?.assignments)
        ? plan.assignments
        : Array.isArray(plan?.employees)
        ? plan.employees
        : [];

      const normalizedAssignments = rawAssignments.map((item: any) => ({
        ...item,
        employee: item?.employee ?? item?.employee_id ?? item?.employeeId ?? "",
        employee_id: item?.employee_id ?? item?.employeeId ?? "",
        daily_updates: normalizeDailyUpdates(item),
      }));

      const rawStatus = (
        cleanText(raw?.status) ||
        cleanText(project?.status) ||
        cleanText(plan?.status) ||
        ""
      ).toLowerCase();

      let resolvedStatus = rawStatus;
      if (!resolvedStatus || resolvedStatus === "planned" || resolvedStatus === "pending") {
        if (
          normalizedAssignments.length > 0 &&
          normalizedAssignments.every((a: any) => cleanText(a?.status) === "completed")
        ) {
          resolvedStatus = "completed";
        } else if (
          normalizedAssignments.some((a: any) => {
            const s = cleanText(a?.status).toLowerCase();
            return (
              s === "in_progress" ||
              s === "in-progress" ||
              s === "ongoing" ||
              s === "review" ||
              s === "completed"
            );
          })
        ) {
          resolvedStatus = "ongoing";
        } else {
          resolvedStatus = "planned";
        }
      } else if (resolvedStatus === "active" || resolvedStatus === "in-progress" || resolvedStatus === "in_progress") {
        resolvedStatus = "ongoing";
      } else if (resolvedStatus === "on_hold" || resolvedStatus === "paused") {
        resolvedStatus = "on-hold";
      }

      setProjectStatus(resolvedStatus || "planned");

      if (normalizedAssignments.length === 0) {
        const projectMembers =
          unwrapList(plan?.project_members) ||
          unwrapList(plan?.team_members) ||
          unwrapList(project?.project_members) ||
          unwrapList(project?.team_members);

        if (projectMembers.length) {
          setAssignments(
            projectMembers.map((item: any) => ({
              ...item,
              employee: item?.employee ?? item?.id ?? item?.employee_id ?? "",
              employee_id: item?.employee_id ?? item?.employeeId ?? "",
              daily_updates: normalizeDailyUpdates(item),
            }))
          );
        } else {
          setAssignments([]);
        }
      } else {
        setAssignments(normalizedAssignments);
      }
    } finally {
      setLoading(false);
    }
  }, [auth, projectId]);

  // Load project tickets
  const loadEmployeeTickets = useCallback(async () => {
    const pid = cleanText(projectId);
    if (!pid) return;

    setTicketLoading(true);
    try {
      const response = await auth.authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/tickets/`,
        { method: "GET" }
      );

      if (!response.ok) {
        setEmployeeTickets([]);
        return;
      }

      const raw = await response.json().catch(() => []);
      const list = Array.isArray(raw) ? raw : raw?.results ?? [];
      setEmployeeTickets(Array.isArray(list) ? list : []);
    } catch {
      setEmployeeTickets([]);
    } finally {
      setTicketLoading(false);
    }
  }, [auth, projectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    void loadEmployeeTickets();
  }, [loadEmployeeTickets]);

  // Team members matching
  const projectEmployees = useMemo(() => {
    const result: any[] = [];
    const seen = new Set<string>();

    const findEmployee = (assignment: any) => {
      const assignmentKeys = new Set(
        [
          assignment?.employee,
          assignment?.employee_id,
          assignment?.employeeId,
          assignment?.user_id,
          assignment?.userId,
        ]
          .map(cleanText)
          .filter(Boolean)
      );

      return employees.find((emp: any) =>
        identityKeys(emp).some((key) => assignmentKeys.has(key))
      );
    };

    assignments.forEach((assignment: any) => {
      const emp = findEmployee(assignment);
      const keys = identityKeys([assignment, emp]);
      const primaryKey =
        cleanText(assignment?.id) ||
        cleanText(assignment?.employee_id) ||
        cleanText(emp?.id) ||
        cleanText(emp?.employee_id) ||
        cleanText(assignment?.name);

      if (primaryKey && !seen.has(primaryKey)) {
        seen.add(primaryKey);
        result.push({
          assignment,
          employee: emp || null,
          keys,
        });
      }
    });

    return result;
  }, [assignments, employees]);

  // My assignment on this project
  const myAssignment = useMemo(() => {
    if (!currentEmployee) return null;
    const myKeys = new Set(identityKeys(currentEmployee));
    return (
      assignments.find((a: any) =>
        identityKeys(a).some((k) => myKeys.has(k)) ||
        (a.employee && myKeys.has(cleanText(a.employee))) ||
        (a.employee_id && myKeys.has(cleanText(a.employee_id)))
      ) || null
    );
  }, [assignments, currentEmployee]);

  // Tickets for a specific team member
  const getTicketsForProjectEmployee = useCallback(
    (memberKeys: string[]): any[] => {
      const keySet = new Set(memberKeys.map(cleanText).filter(Boolean));
      return employeeTickets.filter((ticket: any) => {
        const ticketKeys = getTicketEmployeeKeys(ticket);
        return ticketKeys.some((k) => keySet.has(k));
      });
    },
    [employeeTickets]
  );

  // Tickets filtering & search
  const filteredProjectTickets = useMemo(() => {
    return employeeTickets.filter((ticket: any) => {
      const status = normalizeStatus(ticket?.status);
      if (ticketStatusFilter !== "all" && status !== ticketStatusFilter) {
        return false;
      }

      if (!ticketSearch.trim()) return true;

      const q = ticketSearch.trim().toLowerCase();
      const ticketNum = getTicketNumber(ticket).toLowerCase();
      const titleText = getTicketTitle(ticket).toLowerCase();
      const descText = getTicketDescription(ticket).toLowerCase();
      const empName = getTicketEmployeeName(ticket, employees).toLowerCase();
      const assignee = getTicketAssigneeName(ticket, employees).toLowerCase();

      return (
        ticketNum.includes(q) ||
        titleText.includes(q) ||
        descText.includes(q) ||
        empName.includes(q) ||
        assignee.includes(q)
      );
    });
  }, [employeeTickets, employees, ticketSearch, ticketStatusFilter]);

  // Ticket stats
  const ticketStats = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let resolved = 0;
    let closed = 0;

    employeeTickets.forEach((t: any) => {
      const s = normalizeStatus(t?.status);
      if (s === "pending" || s === "open") pending++;
      else if (s === "in-progress" || s === "ongoing") inProgress++;
      else if (s === "resolved") resolved++;
      else if (s === "closed") closed++;
      else pending++;
    });

    return {
      total: employeeTickets.length,
      pending,
      inProgress,
      resolved,
      closed,
    };
  }, [employeeTickets]);

  // Overall project quick stats
  const stats = useMemo(() => {
    const total = projectEmployees.length;
    let inProgress = 0;
    let completed = 0;
    let updates = 0;

    projectEmployees.forEach(({ assignment }: any) => {
      const status = cleanText(assignment?.status).toLowerCase();
      if (status === "in_progress" || status === "in-progress" || status === "ongoing") {
        inProgress++;
      } else if (status === "completed") {
        completed++;
      }
      updates += normalizeDailyUpdates(assignment).length;
    });

    return {
      total,
      inProgress,
      completed,
      updates,
    };
  }, [projectEmployees]);

  const statusStyle = useMemo(() => getStatusStyle(projectStatus), [projectStatus]);

  // Working days calculation
  const workingDays = useMemo(() => {
    if (!startDate || !endDate) return null;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return null;
    return Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  }, [startDate, endDate]);

  // Open dedicated ticket page
  const handleOpenTicketModal = async (ticket: any) => {
    const tId = getTicketId(ticket);
    if (!tId) return;
    router.push(
      `/employee/tickets/${encodeURIComponent(tId)}?projectId=${encodeURIComponent(cleanText(projectId))}&from=${encodeURIComponent(`/employee/private-projects/${cleanText(projectId)}`)}`
    );
  };

  // Add comment to ticket
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || (!newCommentText.trim() && ticketCommentFiles.length === 0)) return;
    const tId = getTicketId(selectedTicket);
    if (!tId) return;

    setPostingComment(true);
    try {
      let res: Response;
      if (ticketCommentFiles.length > 0) {
        const formData = new FormData();
        formData.append("ticket", String(tId));
        if (newCommentText.trim()) formData.append("text", newCommentText.trim());
        ticketCommentFiles.forEach((f) => formData.append("files", f));

        res = await auth.authFetch(`${API_URL}/api/employee-tickets/${tId}/comments/`, {
          method: "POST",
          body: formData,
        });
      } else {
        res = await auth.authFetch(`${API_URL}/api/employee-tickets/${tId}/comments/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: newCommentText.trim() }),
        });
      }

      if (res.ok) {
        const added = await res.json();
        setTicketComments((prev) => [...prev, added]);
        setNewCommentText("");
        setTicketCommentFiles([]);
      } else {
        alert("Failed to post comment");
      }
    } catch {
      alert("Failed to post comment");
    } finally {
      setPostingComment(false);
    }
  };

  // Update ticket status
  const handlePatchTicketStatus = async (newStatus: string) => {
    if (!selectedTicket) return;
    const tId = getTicketId(selectedTicket);
    if (!tId) return;

    setPatchingTicketStatus(true);
    try {
      const res = await auth.authFetch(`${API_URL}/api/employee-tickets/${tId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedTicket(updated);
        setEmployeeTickets((prev) =>
          prev.map((t) => (getTicketId(t) === tId ? { ...t, status: newStatus } : t))
        );
      } else {
        alert("Failed to update status");
      }
    } catch {
      alert("Failed to update status");
    } finally {
      setPatchingTicketStatus(false);
    }
  };

  // Post daily update for logged-in employee
  const handlePostDailyUpdate = async () => {
    if (!myAssignment?.id || !dailyUpdateDraft.trim()) return;
    const pid = cleanText(projectId);
    if (!pid) return;

    setPostingDailyUpdate(true);
    try {
      const res = await auth.authFetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(pid)}/plan/assignments/${encodeURIComponent(String(myAssignment.id))}/daily-updates/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: dailyUpdateDraft.trim(),
            date: new Date().toISOString().slice(0, 10),
          }),
        }
      );
      if (res.ok) {
        setDailyUpdateDraft("");
        await loadData();
        alert("Daily update posted successfully!");
      } else {
        const d = await res.json().catch(() => null);
        alert(d?.detail || "Failed to post daily update");
      }
    } catch {
      alert("Failed to post daily update");
    } finally {
      setPostingDailyUpdate(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm font-semibold text-slate-700">Loading Project Details...</p>
          <p className="text-xs text-slate-400">Fetching scope, team members and tickets</p>
        </div>
      </div>
    );
  }

  if (!projectMeta) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <FolderKanban className="h-12 w-12 text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-slate-800">Project Not Found</h2>
        <p className="mt-1 text-sm text-slate-500">
          This project may not exist or you do not have permission to view it.
        </p>
        <Link href="/employee/dashboard?tab=projects" className="mt-5">
          <Button variant="outline" className="text-xs font-semibold">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Private Projects
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-16 md:pt-20">
      {/* STICKY TOP NAVIGATION BAR WITH BACK BUTTON */}
      <div className="sticky top-[64px] md:top-[80px] z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-xs">
        <div className="mx-auto max-w-[1500px] px-5 py-3 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/employee/dashboard?tab=projects")}
            className="h-9 px-3.5 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:text-blue-700 hover:border-blue-400 transition shadow-xs flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4 text-slate-600" />
            <span>Back to Private Projects</span>
          </Button>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <Link href="/employee/dashboard" className="hover:text-blue-600 transition">
              Dashboard
            </Link>
            <span>/</span>
            <Link href="/employee/dashboard?tab=projects" className="hover:text-blue-600 transition">
              Private Projects
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-900 truncate max-w-[200px] sm:max-w-[320px]">
              {title || `Project #${cleanText(projectId)}`}
            </span>
          </div>
        </div>
      </div>

      {/* HERO SECTION */}
      <section className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white shadow-md">
        <div className="mx-auto max-w-[1500px] px-5 py-8 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/employee/dashboard?tab=projects")}
                className="h-8 rounded-lg bg-white/10 border-white/20 text-xs font-semibold text-white hover:bg-white hover:text-blue-900 transition shadow-sm"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Private Projects
              </Button>
              <div className="flex items-center gap-2 text-xs text-blue-200">
                <Link href="/employee/dashboard" className="hover:text-white transition">
                  Dashboard
                </Link>
                <span>/</span>
                <Link href="/employee/dashboard?tab=projects" className="hover:text-white transition">
                  Private Projects
                </Link>
                <span>/</span>
                <span className="font-semibold text-white truncate max-w-[240px]">
                  {title || `Project #${cleanText(projectId)}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white backdrop-blur shadow-inner">
                <FolderKanban className="h-7 w-7" />
              </div>

              <div>
                <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Project Management
                </div>

                <h1 className="text-2xl font-bold tracking-tight md:text-3xl text-white">
                  {title || "Private Project Plan"}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-blue-100">
                  <span className="font-mono">Project #{cleanText(projectId)}</span>
                  <span className="h-1 w-1 rounded-full bg-blue-300" />
                  <span>Private Project</span>
                  {timeline && (
                    <>
                      <span className="h-1 w-1 rounded-full bg-blue-300" />
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {timeline}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Badge className={`border px-3 py-1.5 capitalize ${statusStyle.badge}`}>
                <span className={`mr-2 h-2 w-2 rounded-full ${statusStyle.dot}`} />
                {projectStatus || "planned"}
              </Badge>

              <Link
                href={`/employee/tickets/new?projectId=${encodeURIComponent(cleanText(projectId))}&from=${encodeURIComponent(`/employee/private-projects/${cleanText(projectId)}`)}`}
              >
                <Button
                  type="button"
                  className="h-10 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 text-xs font-semibold text-white shadow-md transition"
                >
                  <Ticket className="mr-2 h-4 w-4" />
                  Create Ticket
                </Button>
              </Link>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 rounded-xl bg-white/10 text-white border-white/20 hover:bg-white/20 text-xs font-semibold"
                onClick={() => {
                  void loadData();
                  void loadEmployeeTickets();
                }}
              >
                <RefreshCw className="mr-1.5 h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>

          {/* QUICK STATS */}
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 p-2.5">
                  <Users className="h-5 w-5 text-blue-100" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <div className="text-xs text-blue-200">Team Members</div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 p-2.5">
                  <Activity className="h-5 w-5 text-blue-100" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats.inProgress}</div>
                  <div className="text-xs text-blue-200">In Progress</div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 p-2.5">
                  <CheckCircle2 className="h-5 w-5 text-blue-100" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats.completed}</div>
                  <div className="text-xs text-blue-200">Completed</div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 p-2.5">
                  <Ticket className="h-5 w-5 text-blue-100" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{ticketStats.total}</div>
                  <div className="text-xs text-blue-200">Project Tickets</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PAGE BODY */}
      <div className="mx-auto max-w-[1500px] px-5 py-7 lg:px-8">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT COLUMN */}
          <div className="space-y-6">
            {/* CARD 1: PLAN DETAILS & SCOPE */}
            <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-white px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-900">
                        Project Plan & Scope
                      </CardTitle>
                      <p className="text-[11px] text-slate-500">
                        Timeline milestones, schedule and delivery instructions
                      </p>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/60 mb-6">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Start Date
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(startDate)}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      End Date
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(endDate)}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Timeline
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                      {timeline || "Not specified"}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Working Days
                    </div>
                    <div className="mt-1 text-xs font-semibold text-indigo-700">
                      {workingDays ? `${workingDays} Days` : "Flexible"}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Scope & Delivery Details / Work Plan
                    </h3>
                    {!isEditingWorkPlan ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditWorkPlanDraft(details || "");
                          setIsEditingWorkPlan(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-2xs transition"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                        <span>Edit Work Plan</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          disabled={savingWorkPlan}
                          onClick={handleSaveWorkPlan}
                          className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-2xs"
                        >
                          {savingWorkPlan ? "Saving..." : "Save Work Plan"}
                        </Button>
                        <button
                          type="button"
                          disabled={savingWorkPlan}
                          onClick={() => setIsEditingWorkPlan(false)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditingWorkPlan ? (
                    <div className="space-y-3 mb-3">
                      <WorkPlanMarkdownEditor
                        value={editWorkPlanDraft}
                        onChange={setEditWorkPlanDraft}
                        disabled={savingWorkPlan}
                        rows={8}
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-100 bg-white p-4 mb-3">
                      <WorkPlanMarkdownRenderer content={details} />
                    </div>
                  )}

                  <WorkPlanAttachments
                    projectId={projectId}
                    initialAttachments={attachments}
                    canManage={true}
                    onAttachmentsChange={setAttachments}
                  />
                </div>
              </CardContent>
            </Card>

            {/* CARD 2: TEAM MEMBERS & ASSIGNMENTS */}
            <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-white px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-900">
                        Team Members & Assignments
                      </CardTitle>
                      <p className="text-[11px] text-slate-500">
                        Allocated members, responsibilities, and status
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs font-semibold border-slate-200 text-slate-600 bg-slate-50">
                    {projectEmployees.length} {projectEmployees.length === 1 ? "Member" : "Members"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {projectEmployees.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No team members assigned to this project plan yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-3 pl-6 pr-4">Team Member</th>
                          <th className="py-3 px-4">Role</th>
                          <th className="py-3 px-4">Duration</th>
                          <th className="py-3 px-4">Work Scope</th>
                          <th className="py-3 px-4 text-center">Project Tickets</th>
                          <th className="py-3 pl-4 pr-6 text-right">Daily Updates</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {projectEmployees.map(({ assignment, employee, keys }: any, index: number) => {
                          const name =
                            cleanText(assignment?.name) ||
                            cleanText(employee?.name) ||
                            cleanText(employee?.username) ||
                            "Employee";
                          const employeeId =
                            cleanText(assignment?.employee_id) ||
                            cleanText(employee?.employee_id) ||
                            cleanText(assignment?.employee) ||
                            cleanText(employee?.id) ||
                            "-";
                          const designation =
                            cleanText(assignment?.designation) ||
                            cleanText(employee?.designation) ||
                            "Team Member";
                          const assignmentStart = formatDate(assignment?.start_date);
                          const assignmentEnd = formatDate(assignment?.end_date);
                          const work = cleanText(assignment?.work);
                          const initials =
                            name
                              .split(/\s+/)
                              .map((part: string) => part[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase() || "EM";
                          const empTickets = getTicketsForProjectEmployee(keys);
                          const memberDailyUpdates = normalizeDailyUpdates(assignment);
                          const isMe =
                            currentEmployee &&
                            (identityKeys(currentEmployee).some((k) => keys.includes(k)) ||
                              cleanText(currentEmployee.id) === employeeId ||
                              cleanText(currentEmployee.employee_id) === employeeId);

                          return (
                            <tr
                              key={cleanText(assignment?.id) || index}
                              className={`transition-colors hover:bg-slate-50/60 ${isMe ? "bg-indigo-50/20 font-medium" : ""}`}
                            >
                              {/* Member */}
                              <td className="py-3.5 pl-6 pr-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-[11px] font-bold text-white shadow-sm">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                      <span className="truncate">{name}</span>
                                      {isMe && (
                                        <Badge className="bg-indigo-600 text-[9px] text-white px-1.5 py-0 h-4">
                                          You
                                        </Badge>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      ID: {employeeId}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Role */}
                              <td className="py-3.5 px-4">
                                <span className="text-slate-700">{designation}</span>
                              </td>

                              {/* Duration */}
                              <td className="py-3.5 px-4 text-[11px] text-slate-500 whitespace-nowrap">
                                {assignmentStart} → {assignmentEnd}
                              </td>

                              {/* Work Scope */}
                              <td className="py-3.5 px-4 max-w-[220px]">
                                {work ? (
                                  <div className="line-clamp-2 text-slate-600 text-[11px] leading-relaxed" title={work}>
                                    {work}
                                  </div>
                                ) : (
                                  <span className="text-slate-400 italic text-[11px]">General allocation</span>
                                )}
                              </td>

                              {/* Tickets */}
                              <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                {empTickets.length > 0 ? (
                                  <Badge variant="outline" className="text-[11px] font-semibold border-indigo-200 bg-indigo-50 text-indigo-700">
                                    {empTickets.length} {empTickets.length === 1 ? "ticket" : "tickets"}
                                  </Badge>
                                ) : (
                                  <span className="text-xs text-slate-400">-</span>
                                )}
                              </td>

                              {/* Daily Updates */}
                              <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2.5 text-xs text-indigo-600 hover:bg-indigo-50"
                                  onClick={() =>
                                    setDailyUpdatesModalData({
                                      memberName: name,
                                      updates: memberDailyUpdates,
                                    })
                                  }
                                >
                                  <ListChecks className="mr-1 h-3.5 w-3.5" />
                                  Updates ({memberDailyUpdates.length})
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* CARD 3: PROJECT TICKETS (MATCHING ADMIN PRIVATE PROJECT VIEW PAGE) */}
            <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Ticket className="h-4 w-4 text-amber-600" />
                    <CardTitle className="text-base font-bold text-slate-900">
                      Project Tickets
                    </CardTitle>
                    <div className="hidden sm:flex items-center gap-1.5">
                      <Badge variant="outline" className="text-xs font-semibold bg-white text-slate-600 border-slate-200">
                        {ticketStats.total} Total
                      </Badge>
                      <Badge variant="outline" className="text-xs font-medium border-amber-200 bg-amber-50 text-amber-700">
                        {ticketStats.pending} Pending
                      </Badge>
                      <Badge variant="outline" className="text-xs font-medium border-blue-200 bg-blue-50 text-blue-700">
                        {ticketStats.inProgress} Active
                      </Badge>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/employee/tickets/new?projectId=${encodeURIComponent(cleanText(projectId))}&from=${encodeURIComponent(`/employee/private-projects/${cleanText(projectId)}`)}`}
                    >
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700 transition"
                      >
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        Create Ticket
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                      onClick={() => void loadEmployeeTickets()}
                      disabled={ticketLoading}
                    >
                      <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${ticketLoading ? "animate-spin" : ""}`} />
                      Refresh
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {/* Search and filter bar */}
                <div className="border-b border-slate-100 bg-slate-50/40 p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px] gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={ticketSearch}
                        onChange={(event) => setTicketSearch(event.target.value)}
                        placeholder="Search tickets by employee, title, description..."
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-xs outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 transition"
                      />
                      {ticketSearch ? (
                        <button
                          type="button"
                          className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100"
                          onClick={() => setTicketSearch("")}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>

                    <select
                      value={ticketStatusFilter}
                      onChange={(event) => setTicketStatusFilter(event.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 text-slate-700"
                    >
                      <option value="all">All Statuses ({ticketStats.total})</option>
                      <option value="pending">Pending ({ticketStats.pending})</option>
                      <option value="in-progress">In Progress ({ticketStats.inProgress})</option>
                      <option value="resolved">Resolved ({ticketStats.resolved})</option>
                      <option value="closed">Closed ({ticketStats.closed})</option>
                    </select>
                  </div>
                </div>

                {ticketLoading ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    <RefreshCw className="mx-auto h-5 w-5 animate-spin text-slate-400" />
                    <p className="mt-2">Loading tickets...</p>
                  </div>
                ) : filteredProjectTickets.length === 0 ? (
                  <div className="p-8 text-center">
                    <Ticket className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      {employeeTickets.length ? "No matching tickets" : "No tickets created yet"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {employeeTickets.length
                        ? "Try changing your search text or status filter."
                        : "No tickets have been created for this project yet."}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredProjectTickets.map((ticket: any, index: number) => {
                      const ticketId = getTicketId(ticket);
                      const employeeName = getTicketEmployeeName(ticket, employees);
                      const employeeKeys = getTicketEmployeeKeys(ticket);
                      const empObj = employees.find((item: any) =>
                        identityKeys(item).some((key) => employeeKeys.includes(key))
                      );
                      const employeeCode =
                        cleanText(empObj?.employee_id) ||
                        cleanText(ticket?.employee?.employee_id) ||
                        cleanText(ticket?.employee_id);
                      const assigneeName = getTicketAssigneeName(ticket, employees);
                      const createdAt = ticket?.created_at ?? ticket?.createdAt;
                      const priority = normalizePriority(ticket?.priority);

                      return (
                        <div
                          key={ticketId ?? `${getTicketNumber(ticket)}-${index}`}
                          className="group block p-4 sm:p-5 transition hover:bg-slate-50/70 cursor-pointer"
                          onClick={() => handleOpenTicketModal(ticket)}
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-slate-500">
                                  {getTicketNumber(ticket)}
                                </span>
                                <Badge
                                  variant="outline"
                                  className={`text-[11px] font-semibold px-2 py-0.5 capitalize ${statusClass(ticket?.status)}`}
                                >
                                  {statusLabel(ticket?.status)}
                                </Badge>
                                <Badge
                                  variant="outline"
                                  className={`text-[11px] font-medium px-2 py-0.5 capitalize ${priorityClass(priority)}`}
                                >
                                  {priority}
                                </Badge>
                              </div>

                              <h4 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition">
                                {getTicketTitle(ticket)}
                              </h4>

                              {getTicketDescription(ticket) ? (
                                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                                  {getTicketDescription(ticket)}
                                </p>
                              ) : null}

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-1">
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <User className="h-3 w-3 text-slate-400" />
                                  {employeeName} {employeeCode ? `(${employeeCode})` : ""}
                                </span>
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <UserPlus className="h-3 w-3 text-slate-400" />
                                  {assigneeName}
                                </span>
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <Clock className="h-3 w-3 text-slate-400" />
                                  {formatDateTime(createdAt)}
                                </span>
                              </div>
                            </div>

                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs text-indigo-600 group-hover:bg-indigo-50 border-slate-200 self-start sm:self-auto shrink-0"
                            >
                              <Eye className="mr-1 h-3 w-3" />
                              View Ticket
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            {/* PROJECT SNAPSHOT / PROGRESS CARD */}
            <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-white px-5 py-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Project Snapshot
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-xs">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      Project Completion
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {projectProgress}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all"
                      style={{ width: `${projectProgress}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-slate-500">Project Status</span>
                  <Badge className={`border px-2.5 py-0.5 capitalize text-[11px] ${statusStyle.badge}`}>
                    <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                    {projectStatus || "planned"}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* SCHEDULE & MILESTONES SUMMARY */}
            <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-white px-5 py-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Schedule & Milestones
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Start Date</span>
                  <span className="font-semibold text-slate-800">{formatDate(startDate)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">End Date</span>
                  <span className="font-semibold text-slate-800">{formatDate(endDate)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Timeline</span>
                  <span className="font-semibold text-slate-800">{timeline || "Not set"}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-slate-500">Total Days</span>
                  <span className="font-bold text-indigo-600">
                    {workingDays ? `${workingDays} Days` : "Flexible"}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* PROJECT TICKETS BREAKDOWN */}
            <Card className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-white px-5 py-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Tickets Breakdown
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px] font-semibold">
                    {ticketStats.total} Total
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Pending</span>
                  <span className="font-semibold text-amber-700">{ticketStats.pending}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">In Progress</span>
                  <span className="font-semibold text-blue-700">{ticketStats.inProgress}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Resolved</span>
                  <span className="font-semibold text-emerald-700">{ticketStats.resolved}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Closed</span>
                  <span className="font-semibold text-slate-600">{ticketStats.closed}</span>
                </div>
              </CardContent>
            </Card>

            {/* MY ASSIGNMENT & DELIVERABLES */}
            <Card className="rounded-xl border border-indigo-200 bg-gradient-to-b from-indigo-50/40 to-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-indigo-100 bg-white px-5 py-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white">
                    <User className="h-3.5 w-3.5" />
                  </div>
                  <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    My Assignment & Updates
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-xs">
                {myAssignment ? (
                  <>
                    <div>
                      <div className="text-slate-500 text-[11px]">Assigned Role</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {cleanText(myAssignment.designation) || "Team Member"}
                      </div>
                    </div>

                    {myAssignment.work && (
                      <div>
                        <div className="text-slate-500 text-[11px]">Work Scope & Deliverables</div>
                        <div className="text-slate-700 mt-0.5 line-clamp-3 bg-white p-2.5 rounded-lg border border-slate-100 text-[11px] leading-relaxed">
                          {myAssignment.work}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="text-slate-500 text-[11px]">Assignment Timeline</div>
                      <div className="font-medium text-slate-800 mt-0.5">
                        {formatDate(myAssignment.start_date)} → {formatDate(myAssignment.end_date)}
                      </div>
                    </div>

                    {/* Post Daily Update Section */}
                    <div className="border-t border-slate-100 pt-3">
                      <div className="text-slate-800 font-semibold mb-1.5 flex items-center gap-1.5">
                        <ListChecks className="h-3.5 w-3.5 text-indigo-600" />
                        Post Daily Update
                      </div>
                      <Textarea
                        value={dailyUpdateDraft}
                        onChange={(e) => setDailyUpdateDraft(e.target.value)}
                        placeholder="What did you work on today for this project?"
                        className="text-xs resize-none bg-white h-20 mb-2"
                      />
                      <Button
                        size="sm"
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 font-semibold"
                        onClick={handlePostDailyUpdate}
                        disabled={postingDailyUpdate || !dailyUpdateDraft.trim()}
                      >
                        {postingDailyUpdate ? "Posting..." : "Submit Daily Update"}
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-slate-500 text-center py-4">
                    You are connected to this project via assigned tickets.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* DAILY UPDATES DRAWER/MODAL */}
      {dailyUpdatesModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-sm text-slate-900">
                Daily Updates: {dailyUpdatesModalData.memberName}
              </h3>
              <button
                type="button"
                onClick={() => setDailyUpdatesModalData(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
              {dailyUpdatesModalData.updates.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No daily updates posted yet.</p>
              ) : (
                dailyUpdatesModalData.updates.map((update: any, i: number) => (
                  <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                    <div className="font-semibold text-slate-700 text-[11px]">
                      {formatDate(update?.date || update?.created_at)}
                    </div>
                    <div className="mt-1 text-slate-600 whitespace-pre-wrap">
                      {cleanText(update?.text || update?.content || update?.summary)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMPREHENSIVE TICKET DETAILS MODAL (CLICKABLE TICKET) */}
      {selectedTicket && (() => {
        const ticketId = getTicketId(selectedTicket);
        const ticketNumber = getTicketNumber(selectedTicket);
        const ticketTitle = getTicketTitle(selectedTicket);
        const ticketDesc = getTicketDescription(selectedTicket);
        const currentStatus = normalizeStatus(selectedTicket?.status);
        const currentPriority = normalizePriority(selectedTicket?.priority);
        const empName = getTicketEmployeeName(selectedTicket, employees);
        const assignee = getTicketAssigneeName(selectedTicket, employees);
        const createdAt = selectedTicket?.created_at ?? selectedTicket?.createdAt;

        const isAssignedToMe =
          currentEmployee &&
          (getTicketEmployeeKeys(selectedTicket).some((k) =>
            identityKeys(currentEmployee).includes(k)
          ) ||
            cleanText(selectedTicket?.employee?.id) === cleanText(currentEmployee?.id) ||
            cleanText(selectedTicket?.assigned_to?.id) === cleanText(currentEmployee?.id));

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b px-6 py-5 bg-white">
                <div className="min-w-0 flex-1 pr-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {ticketNumber}
                    </span>
                    {isAssignedToMe && (
                      <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 text-xs font-semibold">
                        <Tag className="mr-1 h-3 w-3" />
                        Assigned to you
                      </Badge>
                    )}
                    <Badge variant="outline" className={`text-xs capitalize ${statusClass(currentStatus)}`}>
                      {statusLabel(currentStatus)}
                    </Badge>
                    <Badge variant="outline" className={`text-xs capitalize ${priorityClass(currentPriority)}`}>
                      {currentPriority}
                    </Badge>
                  </div>

                  <h2 className="mt-2 text-xl font-bold text-slate-900 leading-snug">
                    {ticketTitle}
                  </h2>

                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>Created: {formatDateTime(createdAt)}</span>
                    <span>•</span>
                    <span>Project: {title}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1fr_280px]">
                {/* Left side: description and comments */}
                <div className="space-y-6 p-6">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Description
                    </h3>
                    <div className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-700 leading-relaxed">
                      {ticketDesc || "No description provided for this ticket."}
                    </div>
                  </div>

                  {/* Discussion & Activity */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                        <MessageSquare className="h-4 w-4 text-indigo-600" />
                        Discussion & Comments ({ticketComments.length})
                      </h3>
                    </div>

                    <div className="space-y-3 mb-4">
                      {ticketCommentsLoading ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                          <RefreshCw className="mx-auto h-4 w-4 animate-spin mb-1" />
                          Loading comments...
                        </div>
                      ) : ticketComments.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                          No comments or updates yet. Add one below to collaborate.
                        </div>
                      ) : (
                        ticketComments.map((comment: any, idx: number) => {
                          const authorName =
                            cleanText(comment?.author_name) ||
                            cleanText(comment?.author?.name) ||
                            cleanText(comment?.author) ||
                            "Team Member";
                          const commentDate = formatDateTime(
                            comment?.created_at || comment?.createdAt
                          );
                          return (
                            <div
                              key={comment?.id ?? idx}
                              className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs"
                            >
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="font-semibold text-slate-800">{authorName}</span>
                                <span className="text-[10px] text-slate-400">{commentDate}</span>
                              </div>
                              {cleanText(comment?.text || comment?.content || comment?.message) && (
                                <div className="text-slate-700 whitespace-pre-wrap">
                                  {cleanText(comment?.text || comment?.content || comment?.message)}
                                </div>
                              )}

                              {/* Comment Attachments */}
                              {Array.isArray(comment?.attachments) && comment.attachments.length > 0 && (
                                <div className="mt-2.5 pt-2 border-t border-slate-200/60">
                                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                    Attachments ({comment.attachments.length})
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {comment.attachments.map((att: any, attIdx: number) => {
                                      const rawUrl = att.file_url || att.url || att.file || "";
                                      const fileUrl = resolveAttachmentUrl(rawUrl);
                                      const fileName = att.file_name || `Attachment ${attIdx + 1}`;
                                      const isImage =
                                        /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(fileName) ||
                                        /image\//i.test(fileUrl);

                                      return (
                                        <div
                                          key={att.id || attIdx}
                                          className="overflow-hidden rounded-lg border border-slate-200 bg-white text-xs"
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
                                                  className="h-20 w-20 object-cover"
                                                />
                                              </a>
                                              <div className="flex items-center justify-between gap-1 p-1 bg-slate-50 border-t border-slate-200 text-[10px]">
                                                <span className="max-w-[55px] truncate font-medium text-slate-700" title={fileName}>
                                                  {fileName}
                                                </span>
                                                <a
                                                  href={fileUrl}
                                                  download={fileName}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="text-indigo-600 hover:text-indigo-800"
                                                  title="Download"
                                                >
                                                  <Download className="h-3 w-3" />
                                                </a>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="inline-flex max-w-full items-center gap-1.5 px-2.5 py-1.5 text-slate-700">
                                              <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                              <a
                                                href={fileUrl || "#"}
                                                target={fileUrl ? "_blank" : undefined}
                                                rel="noreferrer"
                                                className="truncate hover:text-indigo-600 font-medium max-w-[120px]"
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
                                                  className="text-slate-400 hover:text-indigo-600 ml-0.5"
                                                  title="Download"
                                                >
                                                  <Download className="h-3 w-3" />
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
                          );
                        })
                      )}
                    </div>

                    {/* Post comment form */}
                    <form onSubmit={handleAddComment} className="space-y-2">
                      <Textarea
                        value={newCommentText}
                        onChange={(e) => setNewCommentText(e.target.value)}
                        placeholder="Write a comment or status update..."
                        className="text-xs resize-none bg-white min-h-[70px]"
                      />

                      {/* Attached files preview chips */}
                      {ticketCommentFiles.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 py-1">
                          {ticketCommentFiles.map((file, fIdx) => (
                            <div
                              key={`${file.name}-${fIdx}`}
                              className="inline-flex items-center gap-1 rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] text-indigo-700 font-medium"
                            >
                              <Paperclip className="h-2.5 w-2.5" />
                              <span className="max-w-[130px] truncate">{file.name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setTicketCommentFiles((prev) =>
                                    prev.filter((_, i) => i !== fIdx)
                                  )
                                }
                                className="ml-1 text-indigo-400 hover:text-indigo-700"
                                title="Remove file"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <div>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 shadow-sm">
                            <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                            <span>Attach</span>
                            <input
                              type="file"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files) {
                                  const newFiles = Array.from(e.target.files);
                                  setTicketCommentFiles((prev) => [...prev, ...newFiles]);
                                  e.target.value = "";
                                }
                              }}
                            />
                          </label>
                        </div>

                        <Button
                          type="submit"
                          size="sm"
                          className="h-8 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                          disabled={postingComment || (!newCommentText.trim() && ticketCommentFiles.length === 0)}
                        >
                          <Send className="mr-1.5 h-3 w-3" />
                          {postingComment ? "Posting..." : "Post Comment"}
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Right side: ticket metadata and status actions */}
                <div className="border-t lg:border-t-0 lg:border-l border-slate-100 bg-slate-50/50 p-6 space-y-5 text-xs">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Status Actions
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <Button
                        size="sm"
                        variant={currentStatus === "in-progress" ? "default" : "outline"}
                        className="w-full justify-start text-xs h-8"
                        onClick={() => handlePatchTicketStatus("in_progress")}
                        disabled={patchingTicketStatus}
                      >
                        Start / In Progress
                      </Button>
                      <Button
                        size="sm"
                        variant={currentStatus === "resolved" ? "default" : "outline"}
                        className="w-full justify-start text-xs h-8"
                        onClick={() => handlePatchTicketStatus("resolved")}
                        disabled={patchingTicketStatus}
                      >
                        Mark as Resolved
                      </Button>
                      <Button
                        size="sm"
                        variant={currentStatus === "closed" ? "default" : "outline"}
                        className="w-full justify-start text-xs h-8"
                        onClick={() => handlePatchTicketStatus("closed")}
                        disabled={patchingTicketStatus}
                      >
                        Close Ticket
                      </Button>
                      <Button
                        size="sm"
                        variant={currentStatus === "pending" || currentStatus === "open" ? "default" : "outline"}
                        className="w-full justify-start text-xs h-8"
                        onClick={() => handlePatchTicketStatus("open")}
                        disabled={patchingTicketStatus}
                      >
                        Reopen Ticket
                      </Button>
                    </div>
                  </div>

                  <div className="border-t border-slate-200/60 pt-4 space-y-3">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Assigned To
                      </div>
                      <div className="font-semibold text-slate-800 mt-0.5">{assignee}</div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Employee / Creator
                      </div>
                      <div className="font-semibold text-slate-800 mt-0.5">{empName}</div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Priority
                      </div>
                      <Badge variant="outline" className={`mt-1 capitalize text-xs ${priorityClass(currentPriority)}`}>
                        {currentPriority}
                      </Badge>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Created
                      </div>
                      <div className="text-slate-600 mt-0.5">{formatDateTime(createdAt)}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

