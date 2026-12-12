"use client";

import { API_URL } from "@/lib/config";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useAuth from "@/hooks/useAuth";
import { getEmployeeAccessToken } from "@/lib/auth-tokens";
import Image from "next/image";
import Link from "next/link";
import {
  Briefcase,
  Calendar,
  Clock,
  FileText,
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  LogOut,
  Edit2,
  Save,
  TrendingUp,
  Users,
  Plus,
  MessageSquare,
  Search,
  Eye,
  X,
  Ticket,
  UserCheck,
  UserPlus,
  Tag,
  Download,
  Filter,
  MoreVertical,
  Paperclip,
  Pencil,
  Trash2,
  Loader2,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DatePicker } from "@/components/ui/date-picker";

// ----------------------------------------------------------------------
// Types – keep all original types + new private project types
// ----------------------------------------------------------------------
interface Employee {
  id: string;
  login_id?: string;
  email?: string;
  phone?: string;
  employee_id: string;
  name: string;
  designation: string;
  profile_pic: string | null;
  location: string;
  employment_type: string;
  qualification: string;
  status: "active" | "inactive" | "on_leave";
  role: "employee" | "project_manager" | "director" | "founder";
  private_project?: any;
  private_project_id?: string | number | null;
  private_project_title?: string;
}

interface LeaveRequest {
  id: string;
  leave_type: "paid" | "unpaid";
  start_date: string;
  end_date: string;
  days_count?: number;
  total_days?: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
  session: "full_day" | "first_half" | "second_half";
}

interface OvertimeRequest {
  id: string;
  date: string;
  hours: string | number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  extra_pay?: number;
  extra_pay_per_hour?: number;
  rejection_reason?: string;
}

interface EmployeeDocument {
  id: string;
  title: string;
  description: string;
  file: string;
  document_type: string;
  uploaded_at: string;
  status: "pending" | "verified" | "rejected";
  rejection_reason?: string;
}

interface EmployeeTicket {
  id?: string | number;
  ticket_id?: string | number;
  ticketId?: string | number;
  employee?: string | number | { id?: string | number; name?: string };
  employee_id?: string | number;
  employeeId?: string | number;
  employee_name?: string;
  title?: string;
  ticket_title?: string;
  Ticket_Title?: string;
  subject?: string;
  description?: string;
  details?: string;
  status?: "pending" | "in-progress" | "resolved" | "closed";
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  Reassigned_to?: string | number | null;
  reassigned_to?: string | number | null;
  assigned_to?: string | number | null;
  project?: { id?: string | number; name?: string } | null;
}

interface DashboardStats {
  total_paid_entitlement: number;
  total_leaves_taken: number;
  leaves_remaining: number;
  pending_requests: number;
  approved_overtime_hours: number;
  verified_documents: number;
}

type Project = {
  id: string;
  image?: string;
  title?: string;
  name?: string;
  status?: string;
  details?: string;
  description?: string;
  shortDescription?: string;
  client?: string;
  team?: string;
  timeline?: string;
  technologies?: string[] | string;
  stats?: Record<string, string>;
  challenges?: string[] | string;
  outcomes?: string[] | string;
};

type TeamMember = {
  id: string | number;
  name: string;
  role?: string;
  status?: string;
};

// ----------------------------------------------------------------------
// NEW TYPES – exactly matching the provided private project API response
// ----------------------------------------------------------------------
interface PrivateProjectAssignment {
  id: number;
  employee: number;           // employee profile ID
  employee_id: string;        // DI10001
  name: string;
  designation: string;
  start_date: string | null;
  end_date: string | null;
  work: string;
  status: "assigned" | "in_progress" | "review" | "completed";
  admin_comment: string;
  employee_comment: string;
  daily_updates: { date: string; text: string; created_at: string }[];
}

interface PrivateProjectPlan {
  id: number;
  project: number;
  start_date: string | null;
  end_date: string | null;
  timeline: string;
  project_name: string;
  project_description: string;
  employees: PrivateProjectAssignment[];
  assignments: PrivateProjectAssignment[];
  ticket_assignments: any[];
  updated_at: string;
}

interface PrivateProjectResponse {
  id: number;
  title: string;
  description: string;
  shortDescription: string;
  status: string;
  timeline: string;
  start_date: string | null;
  end_date: string | null;
  image: string | null;
  image_url: string;
  project_manager: number | null;
  project_manager_name: string | null;
  updated_at: string;
  created_at: string;
  color: string;
  project: {
    id: number;
    title: string;
    description: string;
    shortDescription: string;
    status: string;
    timeline: string;
    start_date: string | null;
    end_date: string | null;
    image: string | null;
    image_url: string;
    project_manager: number | null;
    project_manager_name: string | null;
    updated_at: string;
    created_at: string;
    color: string;
  };
  plan: PrivateProjectPlan;
  project_name: string;
  project_description: string;
}
// ----------------------------------------------------------------------

const cleanText = (value: unknown) =>
  typeof value === "string" ? value.trim().replace(/^`+|`+$/g, "").trim() : "";

const resolveMediaUrl = (value: unknown) => {
  const v = cleanText(value);
  if (!v) return "";
  if (v.startsWith("http://") || v.startsWith("https://")) return v;
  if (v.startsWith("/")) return `${API_URL}${v}`;
  return `${API_URL}/${v}`;
};

const resolveId = (value: any) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const id = value?.id ?? value?.pk ?? value?.project_id;
    if (id === undefined || id === null) return "";
    return String(id);
  }
  return "";
};

const toScalarId = (value: any): string => {
  if (value === undefined || value === null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (typeof value === "object") {
    const id =
      (value as any)?.id ??
      (value as any)?.employee_id ??
      (value as any)?.employeeId ??
      (value as any)?.pk;
    return id === undefined || id === null ? "" : String(id).trim();
  }
  return "";
};

const toIdList = (value: any): string[] => {
  const out: string[] = [];
  const extract = (item: any) => {
    if (item === undefined || item === null) return;
    if (Array.isArray(item)) {
      item.forEach((sub) => extract(sub));
    } else {
      const s = toScalarId(item);
      if (s) out.push(s);
    }
  };
  extract(value);
  return Array.from(new Set(out));
};

const isTicketAssignedToEmployee = (ticket: any, employee: any): boolean => {
  if (!ticket || !employee) return false;
  const myId = toScalarId(employee?.id);
  const myCode = toScalarId(employee?.employee_id);
  if (!myId && !myCode) return false;

  const assignedIds = toIdList([
    ticket?.assigned_to_ids,
    ticket?.assignees,
    ticket?.assigned_to_id,
    ticket?.assigned_to,
    ticket?.assignee,
    ticket?.assigned_employee_ids,
  ]);

  return (
    (Boolean(myId) && assignedIds.includes(myId)) ||
    (Boolean(myCode) && assignedIds.includes(myCode))
  );
};

const isTicketCreatedByEmployee = (ticket: any, employee: any): boolean => {
  if (!ticket || !employee) return false;

  const createdBy = ticket?.created_by;
  if (createdBy) {
    const creatorId = toScalarId(createdBy.id);
    const creatorUser = cleanText(createdBy.username).toLowerCase();
    const creatorName = cleanText(createdBy.name).toLowerCase();
    const creatorEmail = cleanText(createdBy.email).toLowerCase();

    // If created by admin / staff, employee did NOT create it
    if (createdBy.is_staff || creatorUser === "admin" || creatorName === "admin") {
      return false;
    }

    const myUserId = toScalarId(employee?.user?.id ?? employee?.user_id ?? employee?.user);
    const myEmail = cleanText(employee?.email || employee?.user_email).toLowerCase();
    const myUsername = cleanText(employee?.login_id || employee?.username).toLowerCase();

    return (
      (Boolean(myUserId) && creatorId === myUserId) ||
      (Boolean(myEmail) && (creatorUser === myEmail || creatorName === myEmail || (Boolean(creatorEmail) && creatorEmail === myEmail))) ||
      (Boolean(myUsername) && (creatorUser === myUsername || creatorName === myUsername)) ||
      (ticket?.employee && toScalarId(ticket?.employee?.id) === toScalarId(employee?.id) && !createdBy.is_staff)
    );
  }

  // If created_by is missing, check if assigned_by was admin
  if (ticket?.assigned_by && cleanText(ticket?.assigned_by?.name).toLowerCase() === "admin") {
    return false;
  }

  return false;
};

const getTicketOpenerLabel = (ticket: any, employee: any): string => {
  const createdBy = ticket?.created_by;
  if (createdBy) {
    const creatorId = toScalarId(createdBy.id);
    const creatorUser = cleanText(createdBy.username).toLowerCase();
    const creatorName = cleanText(createdBy.name);

    if (createdBy.is_staff || creatorUser === "admin" || creatorName.toLowerCase() === "admin") {
      return "Admin";
    }

    const myUserId = toScalarId(employee?.user?.id ?? employee?.user_id ?? employee?.user);
    const myEmail = cleanText(employee?.email).toLowerCase();
    const myUsername = cleanText(employee?.login_id || employee?.username).toLowerCase();

    if (
      (myUserId && creatorId === myUserId) ||
      (myEmail && creatorUser === myEmail) ||
      (myUsername && creatorUser === myUsername)
    ) {
      return "Me";
    }

    return creatorName || createdBy.username || "Staff";
  }

  if (ticket?.assigned_by && cleanText(ticket?.assigned_by?.name).toLowerCase() === "admin") {
    return "Admin";
  }

  return "Admin";
};

const normalizeApiList = (value: any): any[] => {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    const candidates = [
      (value as any).results,
      (value as any).data,
      (value as any).items,
      (value as any).list,
    ];
    for (const c of candidates) {
      if (Array.isArray(c)) return c;
    }
  }
  return [];
};

const normalizeTicketStatus = (value: any): "open" | "in_progress" | "resolved" | "closed" => {
  const status = String(value ?? "").toLowerCase().trim();

  if (status === "pending" || status === "open") return "open";
  if (status === "in-progress" || status === "in progress" || status === "in_progress") return "in_progress";
  if (status === "resolved") return "resolved";
  if (status === "closed") return "closed";

  return "open";
};

const normalizeTicketPriority = (value: any): "low" | "medium" | "high" | "urgent" => {
  const priority = String(value ?? "").toLowerCase().trim();

  if (priority === "urgent") return "urgent";
  if (priority === "high") return "high";
  if (priority === "low") return "low";

  return "medium";
};

const ticketStatusLabel = (status: string) => {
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

const ticketStatusClass = (status: string) => {
  switch (status) {
    case "in_progress":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "resolved":
      return "bg-green-100 text-green-700 border-green-200";
    case "closed":
      return "bg-gray-100 text-gray-700 border-gray-200";
    default:
      return "bg-yellow-100 text-yellow-700 border-yellow-200";
  }
};

const ticketPriorityClass = (priority: string) => {
  switch (priority) {
    case "urgent":
      return "bg-red-100 text-red-700 border-red-200";
    case "high":
      return "bg-orange-100 text-orange-700 border-orange-200";
    case "low":
      return "bg-gray-100 text-gray-600 border-gray-200";
    default:
      return "bg-blue-100 text-blue-700 border-blue-200";
  }
};

const formatTicketDate = (value: any) => {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
};

const getCurrentProjectIdFromEmployee = (emp: any) =>
  resolveId(emp?.private_project_id ?? emp?.private_project?.id ?? emp?.private_project);

const getCurrentProjectTitleFromEmployee = (emp: any) =>
  cleanText(emp?.private_project_title) ||
  cleanText(emp?.private_project?.title) ||
  cleanText(emp?.private_project?.name) ||
  "";

let cachedDashboard: {
  employee: Employee | null;
  employeeProjects: any[];
  selectedPrivateProjectId: string;
  selectedProjectId: string;
  leaveRequests: LeaveRequest[];
  overtimeRequests: OvertimeRequest[];
  documents: EmployeeDocument[];
  employeeTickets: EmployeeTicket[];
  dailyReports: any[];
  stats: DashboardStats;
} | null = null;

export default function EmployeeDashboard() {
  const { user, loading: authLoading, logout, isLoggingOut } = useAuth("employee") as any;
  const router = useRouter();

  const [employee, setEmployee] = useState<Employee | null>(() => cachedDashboard?.employee ?? null);
  const [loading, setLoading] = useState(() => !cachedDashboard);
  const [activeTab, setActiveTab] = useState("profile");
  const lastTabRef = useRef("profile");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab) {
        setActiveTab(tab);
      }
    }
  }, []);
  const [stats, setStats] = useState<DashboardStats>(() => cachedDashboard?.stats ?? {
    total_paid_entitlement: 16,
    total_leaves_taken: 0,
    leaves_remaining: 16,
    pending_requests: 0,
    approved_overtime_hours: 0,
    verified_documents: 0,
  });

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() => cachedDashboard?.leaveRequests ?? []);
  const [overtimeRequests, setOvertimeRequests] = useState<OvertimeRequest[]>(() => cachedDashboard?.overtimeRequests ?? []);
  const [documents, setDocuments] = useState<EmployeeDocument[]>(() => cachedDashboard?.documents ?? []);
  const [employeeTickets, setEmployeeTickets] = useState<EmployeeTicket[]>(() => cachedDashboard?.employeeTickets ?? []);
  const [ticketsLoaded, setTicketsLoaded] = useState(false);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketTabFilter, setTicketTabFilter] = useState<"all" | "assigned" | "created" | "closed">("all");
  const [ticketStatusFilter, setTicketStatusFilter] = useState<"all" | "open" | "in_progress" | "resolved" | "closed">("all");
  const [ticketPage, setTicketPage] = useState<number>(1);
  const [ticketPageSize] = useState<number>(10);
  const [ticketExpandedById, setTicketExpandedById] = useState<Record<string, boolean>>({});
  const [ticketCommentDraftById, setTicketCommentDraftById] = useState<Record<string, string>>({});
  const [ticketCommentFilesById, setTicketCommentFilesById] = useState<Record<string, File[]>>({});
  const [ticketCommentsById, setTicketCommentsById] = useState<Record<string, any[]>>({});
  const [openCommentMenuById, setOpenCommentMenuById] =
    useState<Record<string, boolean>>({});

  const [editingCommentById, setEditingCommentById] =
    useState<Record<string, boolean>>({});

  const [editingCommentTextById, setEditingCommentTextById] =
    useState<Record<string, string>>({});

  const [commentUpdateSavingById, setCommentUpdateSavingById] =
    useState<Record<string, boolean>>({});
  const [ticketCommentsLoadingById, setTicketCommentsLoadingById] = useState<Record<string, boolean>>({});
  const [ticketCommentSavingById, setTicketCommentSavingById] = useState<Record<string, boolean>>({});
  const [selectedTicketView, setSelectedTicketView] = useState<any | null>(null);
  const [ticketViewOpen, setTicketViewOpen] = useState(false);
  const safeLeaveRequests = Array.isArray(leaveRequests) ? leaveRequests : [];
  const safeOvertimeRequests = Array.isArray(overtimeRequests) ? overtimeRequests : [];
  const safeDocuments = Array.isArray(documents) ? documents : [];
  const safeEmployeeTickets = Array.isArray(employeeTickets) ? employeeTickets : [];

  const [editMode, setEditMode] = useState(false);
  const [editProfile, setEditProfile] = useState<Partial<Employee>>({});

  const [submittingAction, setSubmittingAction] = useState<
    null | "leave" | "overtime" | "document" | "project"
  >(null);

  const [leaveForm, setLeaveForm] = useState({
    leave_type: "" as LeaveRequest["leave_type"],
    start_date: "",
    end_date: "",
    session: "",
    reason: "",
  });
  const [leaveErrors, setLeaveErrors] = useState({
    leave_type: "",
    start_date: "",
    end_date: "",
    session: "",
    reason: "",
  });

  const [overtimeForm, setOvertimeForm] = useState({
    date: "",
    hours: "",
    reason: "",
    work_description_1: "",
    work_description_2: "",
  });

  const [docTitle, setDocTitle] = useState("");
  const [docDescription, setDocDescription] = useState("");
  const [docType, setDocType] = useState("Other");
  const [docFile, setDocFile] = useState<File | null>(null);

  // Daily Reports State
  const [dailyReports, setDailyReports] = useState<any[]>(() => cachedDashboard?.dailyReports ?? []);
  const [isDailyReportsLoading, setIsDailyReportsLoading] = useState(false);
  const [dailyReportsError, setDailyReportsError] = useState<string | null>(null);
  const [reportSelectedMonth, setReportSelectedMonth] = useState<string>("");
  const [employeeSelectedReportDate, setEmployeeSelectedReportDate] = useState<string | null>(null);
  const [employeeDateSearch, setEmployeeDateSearch] = useState<string>("");

  const [reportDate, setReportDate] = useState<string>(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  });
  const [workCompleted, setWorkCompleted] = useState<string>("");
  const [workInProgress, setWorkInProgress] = useState<string>("");
  const [pendingWork, setPendingWork] = useState<string>("");
  const [ticketMentions, setTicketMentions] = useState<string>("");
  const [isReportSubmitting, setIsReportSubmitting] = useState(false);
  const [reportSubmitSuccess, setReportSubmitSuccess] = useState<string | null>(null);
  const [reportSubmitError, setReportSubmitError] = useState<string | null>(null);

  // --- State needed for project editing (from original) ---
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => cachedDashboard?.selectedProjectId ?? "");
  const [selectedPrivateProjectId, setSelectedPrivateProjectId] = useState<string>(() => cachedDashboard?.selectedPrivateProjectId ?? "");
  const [projectDetails, setProjectDetails] = useState<Project | null>(null);
  const [memberProjects, setMemberProjects] = useState<Project[]>([]);
  const [memberProjectsLoading, setMemberProjectsLoading] = useState(false);
  const [memberProjectsError, setMemberProjectsError] = useState<string | null>(null);
  const [selectedProjectMembership, setSelectedProjectMembership] = useState<any | null>(null);
  const [selectedProjectMembershipLoading, setSelectedProjectMembershipLoading] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedTeamMemberIds, setSelectedTeamMemberIds] = useState<(string | number)[]>([]);
  const [projectEdit, setProjectEdit] = useState({
    title: "",
    shortDescription: "",
    description: "",
    image: "",
    details: "",
    timeline: "",
    team: "",
    technologies: "",
    working_days: "",
    spare_till_date: "",
    rejoin_note: "",
  });

  // --- NEW STATE for private project data ---
  const [employeeProjects, setEmployeeProjects] = useState<any[]>(() => cachedDashboard?.employeeProjects ?? []);
  const [projectPage, setProjectPage] = useState<number>(1);
  const [projectPageSize] = useState<number>(10);
  const [privateProjectData, setPrivateProjectData] = useState<PrivateProjectResponse | null>(null);
  const [privateProjectTickets, setPrivateProjectTickets] = useState<any[]>([]);
  const [myAssignment, setMyAssignment] = useState<PrivateProjectAssignment | null>(null);
  const [workLoading, setWorkLoading] = useState(false);
  const [workPlanFetchError, setWorkPlanFetchError] = useState<string | null>(null);
  const [dailyUpdateDraft, setDailyUpdateDraft] = useState("");
  const [dailyUpdateDate, setDailyUpdateDate] = useState("");
  const [dailyUpdateSaving, setDailyUpdateSaving] = useState(false);

  // Helper function to get auth header
  const getAuthHeader = useCallback(() => {
    const token = getEmployeeAccessToken();
    if (!token) {
      router.push("/login");
      throw new Error("No auth token");
    }
    return { Authorization: `Bearer ${token}` };
  }, [router]);

  const resolveAttachmentUrl = useCallback((rawUrl?: string | null): string => {
    if (!rawUrl) return "";
    const cleaned = String(rawUrl).trim();
    if (
      cleaned.startsWith("http://") ||
      cleaned.startsWith("https://") ||
      cleaned.startsWith("blob:") ||
      cleaned.startsWith("data:")
    ) {
      return cleaned;
    }
    return `${API_URL}${cleaned.startsWith("/") ? "" : "/"}${cleaned}`;
  }, []);

  const resolveTicketId = useCallback((t: any): string => {
    const raw = t?.id ?? t?.ticket_id ?? t?.ticketId ?? t?.ticket?.id;
    return String(raw ?? "").trim();
  }, []);

  const normalizeTicketComments = useCallback((raw: any): any[] => {
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.results)
        ? raw.results
        : Array.isArray(raw?.comments)
          ? raw.comments
          : Array.isArray(raw?.data)
            ? raw.data
            : [];

    if (!Array.isArray(list)) return [];

    return list
      .map((c: any, idx: number) => {
        if (!c || typeof c !== "object") return null;
        const text =
          cleanText(c.text) ||
          cleanText(c.comment) ||
          cleanText(c.message) ||
          cleanText(c.body) ||
          "";
        const attachments = Array.isArray(c.attachments) ? c.attachments : [];
        if (!text && attachments.length === 0) return null;
        const author =
          cleanText(c.created_by?.name) ||
          cleanText(c.created_by?.username) ||
          cleanText(c.author?.name) ||
          cleanText(c.author?.username) ||
          cleanText(c.employee_name) ||
          cleanText(c.user_name) ||
          cleanText(c.user?.username) ||
          "";
        const authorNormalized = author.trim().toLowerCase() === "admin" ? "Admin" : author;
        const createdAt = c.created_at ?? c.createdAt ?? c.created_on ?? c.createdOn ?? null;
        const id = c.id ?? c.pk ?? `${idx}`;
        return {
          id,
          text,
          author: authorNormalized,
          author_name: cleanText(c.author_name),
          author_employee_id: cleanText(c.author_employee_id),
          created_at: createdAt,
          attachments,
          can_edit: c.can_edit === true,
          can_delete: c.can_delete === true,
        };
      })
      .filter(Boolean);
  }, []);

  const fetchTicketComments = useCallback(
    async (ticketId: string) => {
      const id = cleanText(ticketId);
      if (!id) return;
      if (ticketCommentsLoadingById[id]) return;
      setTicketCommentsLoadingById((p) => ({ ...p, [id]: true }));
      try {
        const urls = [
          `${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/comments/`,
          `${API_URL}/api/employee-ticket-comments/?ticket=${encodeURIComponent(id)}`,
          `${API_URL}/api/ticket-comments/?ticket=${encodeURIComponent(id)}`,
          `${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/`,
        ];

        for (const url of urls) {
          const res = await fetch(url, { headers: getAuthHeader() });
          if (!res.ok) continue;
          const data = await res.json().catch(() => null);
          const maybeTicket = data && typeof data === "object" && (data as any).ticket ? (data as any).ticket : data;

          if (maybeTicket && typeof maybeTicket === "object") {
            const embedded =
              (maybeTicket as any).comments ??
              (maybeTicket as any).comment_threads ??
              (maybeTicket as any).ticket_comments;
            const fieldComments: any[] = [];
            const employeeComment = cleanText((maybeTicket as any).employee_comment);
            if (employeeComment) fieldComments.push({ id: "employee_comment", text: employeeComment, author: "Me", created_at: null });
            const adminComment = cleanText((maybeTicket as any).admin_comment);
            if (adminComment) fieldComments.push({ id: "admin_comment", text: adminComment, author: "Admin", created_at: null });

            if (embedded) {
              const normalized = normalizeTicketComments(embedded);
              setTicketCommentsById((p) => ({ ...p, [id]: [...normalized, ...fieldComments] }));
              return;
            }

            if (fieldComments.length > 0) {
              setTicketCommentsById((p) => ({ ...p, [id]: fieldComments }));
              return;
            }
          }

          const normalized = normalizeTicketComments(data);
          setTicketCommentsById((p) => ({ ...p, [id]: normalized }));
          return;
        }

        setTicketCommentsById((p) => ({ ...p, [id]: [] }));
      } finally {
        setTicketCommentsLoadingById((p) => ({ ...p, [id]: false }));
      }
    },
    [getAuthHeader, normalizeTicketComments, ticketCommentsLoadingById]
  );

  const postTicketComment = useCallback(
    async (ticketId: string, text: string) => {
      const id = cleanText(ticketId);
      const message = cleanText(text);
      const files = ticketCommentFilesById[id] || [];
      if (!id || (!message && files.length === 0)) return;
      if (ticketCommentSavingById[id]) return;

      setTicketCommentSavingById((p) => ({ ...p, [id]: true }));
      try {
        if (files.length > 0) {
          const formData = new FormData();
          formData.append("ticket", String(id));
          if (message) formData.append("text", message);
          files.forEach((f) => formData.append("files", f));

          const token = getEmployeeAccessToken();
          const headers: Record<string, string> = {};
          if (token) headers["Authorization"] = `Bearer ${token}`;

          const res = await fetch(
            `${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/comments/`,
            {
              method: "POST",
              headers,
              body: formData,
            }
          );

          if (res.ok) {
            const data = await res.json().catch(() => null);
            const normalized = normalizeTicketComments(data);
            if (normalized.length > 0) {
              setTicketCommentsById((p) => ({ ...p, [id]: [...(p[id] || []), ...normalized] }));
            } else {
              await fetchTicketComments(id);
            }
            const nowIso = new Date().toISOString();
            setEmployeeTickets((prev) => {
              const target = prev.find((item) => resolveTicketId(item) === id);
              if (!target) return prev;
              const updatedTarget = { ...target, updated_at: nowIso };
              const remaining = prev.filter((item) => resolveTicketId(item) !== id);
              return [updatedTarget, ...remaining];
            });
            setTicketCommentDraftById((p) => ({ ...p, [id]: "" }));
            setTicketCommentFilesById((p) => ({ ...p, [id]: [] }));
            return;
          }
        }

        const endpoints: { url: string; method: "POST" | "PATCH"; bodies: any[] }[] = [
          {
            url: `${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/comments/`,
            method: "POST",
            bodies: [{ text: message }, { comment: message }, { message }],
          },
          {
            url: `${API_URL}/api/employee-ticket-comments/`,
            method: "POST",
            bodies: [{ ticket: Number(id), text: message }, { ticket_id: Number(id), text: message }, { ticket: id, text: message }],
          },
          {
            url: `${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/`,
            method: "PATCH",
            bodies: [{ employee_comment: message }, { comment: message }, { notes: message }],
          },
        ];

        for (const ep of endpoints) {
          for (const body of ep.bodies) {
            const res = await fetch(ep.url, {
              method: ep.method,
              headers: { ...getAuthHeader(), "Content-Type": "application/json" },
              body: JSON.stringify(body),
            });
            if (!res.ok) continue;
            const data = await res.json().catch(() => null);
            const normalized = normalizeTicketComments(data);
            if (normalized.length > 0) {
              setTicketCommentsById((p) => ({ ...p, [id]: [...(p[id] || []), ...normalized] }));
            } else {
              await fetchTicketComments(id);
            }
            const nowIso = new Date().toISOString();
            setEmployeeTickets((prev) => {
              const target = prev.find((item) => resolveTicketId(item) === id);
              if (!target) return prev;
              const updatedTarget = { ...target, updated_at: nowIso };
              const remaining = prev.filter((item) => resolveTicketId(item) !== id);
              return [updatedTarget, ...remaining];
            });
            setTicketCommentDraftById((p) => ({ ...p, [id]: "" }));
            setTicketCommentFilesById((p) => ({ ...p, [id]: [] }));
            return;
          }
        }

        alert("Failed to post comment");
      } finally {
        setTicketCommentSavingById((p) => ({ ...p, [id]: false }));
      }
    },
    [fetchTicketComments, getAuthHeader, normalizeTicketComments, resolveTicketId, ticketCommentFilesById, ticketCommentSavingById]
  );

  const updateTicketComment = useCallback(
    async (
      ticketId: string,
      commentId: string | number,
      text: string
    ) => {
      const id = cleanText(ticketId);
      const commentText = cleanText(text);

      if (!id || !commentId || !commentText) {
        return;
      }

      setCommentUpdateSavingById((prev) => ({
        ...prev,
        [String(commentId)]: true,
      }));

      try {
        const response = await fetch(
          `${API_URL}/api/employee-ticket-comments/${commentId}/`,
          {
            method: "PATCH",
            headers: {
              ...getAuthHeader(),
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              text: commentText,
            }),
          }
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          alert(
            data?.detail ||
            data?.error ||
            "Failed to update comment."
          );
          return;
        }

        setTicketCommentsById((prev) => ({
          ...prev,
          [id]: (prev[id] || []).map((comment: any) =>
            String(comment.id) === String(commentId)
              ? {
                ...comment,
                text:
                  data?.text ||
                  commentText,
              }
              : comment
          ),
        }));

        setEditingCommentById((prev) => ({
          ...prev,
          [String(commentId)]: false,
        }));

        setEditingCommentTextById((prev) => ({
          ...prev,
          [String(commentId)]: "",
        }));

        setOpenCommentMenuById((prev) => ({
          ...prev,
          [String(commentId)]: false,
        }));
      } catch (error) {
        console.error(
          "Error updating ticket comment:",
          error
        );

        alert(
          "Network error while updating comment."
        );
      } finally {
        setCommentUpdateSavingById((prev) => ({
          ...prev,
          [String(commentId)]: false,
        }));
      }
    },
    [getAuthHeader]
  );

  const deleteTicketComment = useCallback(
    async (
      ticketId: string,
      commentId: string | number
    ) => {
      const id = cleanText(ticketId);

      if (!id || !commentId) {
        return;
      }

      const confirmed = window.confirm(
        "Are you sure you want to delete this comment?"
      );

      if (!confirmed) {
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/employee-ticket-comments/${commentId}/`,
          {
            method: "DELETE",
            headers: getAuthHeader(),
          }
        );

        if (!response.ok) {
          const data = await response.json().catch(() => null);

          alert(
            data?.detail ||
            "Failed to delete comment."
          );

          return;
        }

        setTicketCommentsById((prev) => ({
          ...prev,
          [id]: (prev[id] || []).filter(
            (comment: any) =>
              String(comment.id) !==
              String(commentId)
          ),
        }));

        setOpenCommentMenuById((prev) => ({
          ...prev,
          [String(commentId)]: false,
        }));
      } catch (error) {
        console.error(
          "Error deleting ticket comment:",
          error
        );

        alert(
          "Network error while deleting comment."
        );
      }
    },
    [getAuthHeader]
  );



  const patchEmployeeTicket = useCallback(
    async (ticket: any, payload: Record<string, any>) => {
      const id = resolveTicketId(ticket);
      if (!id) return false;

      try {
        const res = await fetch(`${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/`, {
          method: "PATCH",
          headers: { ...getAuthHeader(), "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          alert(data?.detail || data?.error || "Failed to update ticket");
          return false;
        }

        const data = await res.json().catch(() => null);
        const updated = data && typeof data === "object" && data.ticket && typeof data.ticket === "object" ? { ...data, ...data.ticket } : data || ticket;
        const nowIso = new Date().toISOString();
        const normalized = {
          ...ticket,
          ...updated,
          status: normalizeTicketStatus(updated?.status ?? ticket?.status),
          priority: normalizeTicketPriority(updated?.priority ?? ticket?.priority),
          updated_at: updated?.updated_at || nowIso,
        };

        setEmployeeTickets((prev) =>
          prev.map((item) => (resolveTicketId(item) === id ? { ...item, ...normalized } : item))
        );
        setEmployeeTickets((prev) => {
          const remaining = prev.filter((item) => resolveTicketId(item) !== id);
          return [normalized, ...remaining];
        });

        if (selectedTicketView && resolveTicketId(selectedTicketView) === id) {
          setSelectedTicketView(normalized);
        }

        return true;
      } catch (error) {
        console.error("Error updating employee ticket:", error);
        alert("Network error while updating ticket");
        return false;
      }
    },
    [getAuthHeader, resolveTicketId, selectedTicketView]
  );

  const openTicketView = useCallback(
    async (ticket: any) => {
      const id = resolveTicketId(ticket);
      if (id) {
        router.push(
          `/employee/tickets/${encodeURIComponent(id)}?from=${encodeURIComponent("/employee/dashboard?tab=tickets")}`
        );
        return;
      }
      setSelectedTicketView(ticket);
      setTicketViewOpen(true);
      if (id) {
        void fetchTicketComments(id);
        try {
          const res = await fetch(`${API_URL}/api/employee-tickets/${encodeURIComponent(id)}/`, {
            headers: getAuthHeader(),
          });
          if (res.ok) {
            const data = await res.json().catch(() => null);
            const fullTicket =
              data && typeof data === "object" && data.ticket && typeof data.ticket === "object"
                ? { ...data, ...data.ticket }
                : data;
            if (fullTicket && typeof fullTicket === "object") {
              setSelectedTicketView((prev: any) => ({ ...prev, ...fullTicket }));
            }
          }
        } catch (err) {
          console.error("Error loading ticket detail:", err);
        }
      }
    },
    [fetchTicketComments, getAuthHeader, resolveTicketId, router]
  );

  const calcInclusiveDays = useCallback((start: string, end: string) => {
    if (!start || !end) return 0;
    const startDate = new Date(`${start}T00:00:00`);
    const endDate = new Date(`${end}T00:00:00`);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return 0;
    const diff = Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1;
    return diff > 0 ? diff : 0;
  }, []);

  const canEditProject = useCallback(
    (role?: string, designation?: string) => {
      if (role === "project_manager" || role === "director" || role === "founder") return true;
      const d = (designation || "").toLowerCase();
      return d.includes("project manager") || d === "pm";
    },
    []
  );

  // --------------------------------------------------------------------
  const canEditSelectedProject = useMemo(() => {
    if (!employee) return false;
    if (canEditProject(employee.role, employee.designation)) return true;
    if (canEditProject(undefined, myAssignment?.designation)) return true;
    const pid = selectedProjectId || selectedPrivateProjectId || "";
    if (!pid) return false;
    return memberProjects.some((p) => String(p.id) === String(pid));
  }, [employee, canEditProject, myAssignment?.designation, selectedProjectId, selectedPrivateProjectId, memberProjects]);

  const ticketCounts = useMemo(() => {
    let assigned = 0;
    let created = 0;
    let activeAssigned = 0;
    let closed = 0;
    let activeTotal = 0;
    const total = safeEmployeeTickets.length;

    safeEmployeeTickets.forEach((t) => {
      const isAssigned = isTicketAssignedToEmployee(t, employee);
      const isCreated = isTicketCreatedByEmployee(t, employee);
      const status = normalizeTicketStatus(t?.status);
      const isClosed = status === "closed";

      if (isClosed) {
        closed++;
      } else {
        activeTotal++;
      }

      if (isAssigned && !isClosed) {
        assigned++;
        if (status === "open" || status === "in_progress") {
          activeAssigned++;
        }
      }
      if (isCreated && !isClosed) {
        created++;
      }
    });

    return { assigned, created, total, activeTotal, closed, activeAssigned };
  }, [employee, safeEmployeeTickets]);

  const filteredEmployeeTickets = useMemo(() => {
    const query = ticketSearch.trim().toLowerCase();

    return safeEmployeeTickets.filter((ticket: any) => {
      const status = normalizeTicketStatus(ticket?.status);

      // Separate Closed vs Active
      if (ticketTabFilter === "closed") {
        if (status !== "closed") return false;
      } else {
        // In active tabs ("all", "assigned", "created"), closed tickets must NOT appear!
        if (status === "closed") return false;

        if (ticketTabFilter === "assigned" && !isTicketAssignedToEmployee(ticket, employee)) {
          return false;
        }
        if (ticketTabFilter === "created" && !isTicketCreatedByEmployee(ticket, employee)) {
          return false;
        }
      }

      if (ticketTabFilter !== "closed" && ticketStatusFilter !== "all" && status !== ticketStatusFilter) {
        return false;
      }

      if (query) {
        const ticketId = resolveTicketId(ticket);
        const title = cleanText(ticket?.title || ticket?.ticket_title || ticket?.subject || ticket?.Ticket_Title) || "";
        const description = cleanText(ticket?.description || ticket?.details || "") || "";
        const priority = normalizeTicketPriority(ticket?.priority);
        const employeeName = cleanText(ticket?.employee_name) || cleanText(ticket?.employee?.name) || "";
        const assigneeName = cleanText(ticket?.assigned_to_name) || cleanText(ticket?.assigned_to?.name) || "";
        const assigneesList = Array.isArray(ticket?.assignees)
          ? ticket.assignees.map((a: any) => (typeof a === "object" ? a.name || a.username || a.employee_id : a)).join(" ")
          : "";

        const searchable = [ticketId, title, description, status, priority, employeeName, assigneeName, assigneesList].join(" ").toLowerCase();
        if (!searchable.includes(query)) {
          return false;
        }
      }

      return true;
    }).sort((a: any, b: any) => {
      const timeA = new Date(a?.updated_at || a?.modified_at || a?.created_at || 0).getTime();
      const timeB = new Date(b?.updated_at || b?.modified_at || b?.created_at || 0).getTime();
      if (timeB !== timeA) return timeB - timeA;
      return Number(resolveTicketId(b) || 0) - Number(resolveTicketId(a) || 0);
    });
  }, [employee, resolveTicketId, safeEmployeeTickets, ticketSearch, ticketStatusFilter, ticketTabFilter]);

  // NEW: fetch private project details
  // --------------------------------------------------------------------
  const fetchPrivateProject = useCallback(
    async (projectId: string): Promise<PrivateProjectResponse | null> => {
      if (!projectId) return null;
      setWorkPlanFetchError(null);
      try {
        const url = `${API_URL}/api/private-projects/${projectId}/`;
        const res = await fetch(url, { headers: getAuthHeader() });
        if (!res.ok) {
          if (res.status === 403) {
            setWorkPlanFetchError("403");
          } else {
            setWorkPlanFetchError(String(res.status));
          }
          return null;
        }
        const data: PrivateProjectResponse = await res.json();
        return data;
      } catch (error) {
        console.error("Error fetching private project:", error);
        setWorkPlanFetchError("network");
        return null;
      }
    },
    [getAuthHeader]
  );

  const loadWorkPlanForProject = useCallback(
    async (projectId: string, emp: any) => {
      const pid = cleanText(projectId);
      if (!pid) {
        setPrivateProjectData(null);
        setPrivateProjectTickets([]);
        setMyAssignment(null);
        return;
      }
      setWorkLoading(true);
      try {
        const data = await fetchPrivateProject(pid);
        setPrivateProjectData(data);

        // Fetch dedicated project tickets
        try {
          const tRes = await fetch(`${API_URL}/api/private-projects/${encodeURIComponent(pid)}/tickets/`, {
            headers: getAuthHeader(),
          });
          if (tRes.ok) {
            const tData = await tRes.json();
            setPrivateProjectTickets(Array.isArray(tData) ? tData : []);
          } else if (Array.isArray((data as any)?.tickets)) {
            setPrivateProjectTickets((data as any).tickets);
          } else {
            setPrivateProjectTickets([]);
          }
        } catch {
          if (Array.isArray((data as any)?.tickets)) {
            setPrivateProjectTickets((data as any).tickets);
          } else {
            setPrivateProjectTickets([]);
          }
        }

        if (data && emp?.id) {
          const empId = String(emp.id);
          const assignments = data.plan?.assignments || [];
          const found = assignments.find((a) => String(a.employee) === empId);
          setMyAssignment(found || null);
        } else {
          setMyAssignment(null);
        }
      } finally {
        setWorkLoading(false);
      }
    },
    [fetchPrivateProject, getAuthHeader]
  );

  const myProjectTickets = useMemo(() => {
    if (!employee || !privateProjectData) return [];
    const empId = String(employee.id);
    const empIdNum = Number(employee.id);
    const empCode = cleanText(employee.employee_id).toLowerCase();

    const sourceTickets: any[] =
      privateProjectTickets.length > 0
        ? privateProjectTickets
        : Array.isArray((privateProjectData as any)?.tickets) && (privateProjectData as any).tickets.length > 0
          ? (privateProjectData as any).tickets
          : Array.isArray((privateProjectData as any)?.plan?.tickets)
            ? (privateProjectData as any).plan.tickets
            : [];

    const ticketAssignments = Array.isArray(privateProjectData?.plan?.ticket_assignments)
      ? privateProjectData.plan.ticket_assignments
      : [];

    return sourceTickets
      .filter((t: any) => {
        const tId = t?.id;
        // 1. Check bridge ticket assignments
        if (tId && ticketAssignments.length > 0) {
          const matchTa = ticketAssignments.some((ta: any) => {
            const taTicketId = ta?.ticket?.id ?? ta?.ticket;
            if (taTicketId && String(taTicketId) === String(tId)) {
              const taEmp = String(ta?.employee?.id ?? ta?.employee ?? "");
              const taCode = cleanText(ta?.employee_id ?? "").toLowerCase();
              return taEmp === empId || (Boolean(empCode) && taCode === empCode);
            }
            return false;
          });
          if (matchTa) return true;
        }

        // 2. Check assigned_employee_ids
        if (Array.isArray(t?.assigned_employee_ids)) {
          if (t.assigned_employee_ids.some((id: any) => String(id) === empId || Number(id) === empIdNum)) {
            return true;
          }
        }

        // 3. Check isTicketAssignedToEmployee
        if (isTicketAssignedToEmployee(t, employee)) {
          return true;
        }

        // 4. Check creator employee
        const creatorId = String(t?.employee?.id ?? t?.employee ?? "");
        if (creatorId && creatorId === empId) return true;

        return false;
      })
      .sort((a: any, b: any) => {
        const timeA = new Date(a?.updated_at || a?.modified_at || a?.created_at || 0).getTime();
        const timeB = new Date(b?.updated_at || b?.modified_at || b?.created_at || 0).getTime();
        if (timeB !== timeA) return timeB - timeA;
        return Number(b.id || 0) - Number(a.id || 0);
      });
  }, [employee, privateProjectData, privateProjectTickets]);

  // --------------------------------------------------------------------
  const fetchProjectDetailsById = useCallback(
    async (projectId: string): Promise<Project | null> => {
      const pid = cleanText(projectId);
      if (!pid) {
        setProjectDetails(null);
        return null;
      }
      const data = await fetchPrivateProject(pid);
      if (!data) {
        setProjectDetails(null);
        return null;
      }

      const mapped: Project = {
        id: String(data.id),
        title: cleanText(data.project_name) || cleanText(data.title) || `Project ${data.id}`,
        shortDescription: cleanText(data.shortDescription),
        description: cleanText(data.project_description) || cleanText(data.description),
        details: cleanText(data.description),
        timeline: cleanText(data.timeline),
        team: String(data.plan?.assignments?.length || 0),
        technologies: [],
        image: cleanText(data.image_url),
        stats: {},
        challenges: [],
        outcomes: [],
      };

      setProjectDetails(mapped);
      setProjectEdit((prev) => ({
        ...prev,
        title: mapped.title || "",
        shortDescription: mapped.shortDescription || "",
        description: mapped.description || "",
        details: mapped.details || "",
        timeline: mapped.timeline || "",
      }));
      setSelectedTeamMemberIds((data.plan?.assignments || []).map((a) => a.employee));
      return mapped;
    },
    [fetchPrivateProject]
  );

  // Main fetch – uses private-projects only
  // --------------------------------------------------------------------
  const fetchDashboardData = useCallback(async () => {
    try {
      const empRes = await fetch(`${API_URL}/api/employees/me/`, {
        headers: getAuthHeader(),
      });

      if (!empRes.ok) {
        if (empRes.status === 401) {
          router.push("/login");
          return;
        }
        throw new Error("Failed to fetch employee");
      }

      let empData = await empRes.json();
      if (empData && typeof empData === "object" && (empData as any).employee) {
        empData = (empData as any).employee;
      }

      const hasName = (d: any) =>
        typeof d?.name === "string" && d.name.trim().length > 0;
      const employeeCodeRaw = (empData as any)?.employee_id;
      const employeeCode =
        typeof employeeCodeRaw === "string"
          ? employeeCodeRaw.trim()
          : String(employeeCodeRaw || "").trim();

      const empId = (empData as any)?.id;
      if (!hasName(empData) && empId !== undefined && empId !== null && String(empId).trim()) {
        try {
          const detailRes = await fetch(
            `${API_URL}/api/employees/${encodeURIComponent(String(empId))}/`,
            {
              headers: getAuthHeader(),
            }
          );
          if (detailRes.ok) {
            let details: any = await detailRes.json().catch(() => null);
            if (details && typeof details === "object" && (details as any).employee && typeof (details as any).employee === "object") {
              details = (details as any).employee;
            }
            if (details && typeof details === "object") {
              empData = { ...empData, ...details };
            }
          }
        } catch { }
      }

      if (!hasName(empData) && employeeCode) {
        try {
          const code = encodeURIComponent(employeeCode);
          const urls = [
            `${API_URL}/api/employees/?employee_id=${code}`,
            `${API_URL}/api/employees/?search=${code}`,
            `${API_URL}/api/employees/?q=${code}`,
          ];
          for (const url of urls) {
            const res = await fetch(url, { headers: getAuthHeader() });
            if (!res.ok) continue;
            const data = await res.json();
            const arr = Array.isArray(data) ? data : data.results || [];
            if (!Array.isArray(arr) || arr.length === 0) continue;
            const exact = arr.find((x: any) => String(x?.employee_id || "").trim() === employeeCode);
            empData = { ...empData, ...(exact || arr[0]) };
            break;
          }
        } catch { }
      }

      const normalizedEmpData = {
        ...empData,
        name:
          cleanText((empData as any)?.name) ||
          cleanText((empData as any)?.employee_name) ||
          cleanText((empData as any)?.full_name) ||
          cleanText((empData as any)?.user_name) ||
          "",
        email:
          cleanText((empData as any)?.email) ||
          cleanText((empData as any)?.user_email) ||
          cleanText((empData as any)?.user?.email) ||
          cleanText((empData as any)?.account?.email) ||
          cleanText((empData as any)?.profile?.email) ||
          cleanText((empData as any)?.employee_email) ||
          "",
        phone:
          cleanText((empData as any)?.phone) ||
          cleanText((empData as any)?.mobile) ||
          cleanText((empData as any)?.contact_number) ||
          "",
      };

      setEmployee(normalizedEmpData);
      setEditProfile(normalizedEmpData);

      const effectiveEmpId = (normalizedEmpData as any)?.id;

      // Parallel fetch all dashboard resources to eliminate sequential waterfall
      const [
        projectsSettled,
        leavesSettled,
        otSettled,
        docSettled,
        ticketSettled,
        dailyReportsSettled,
        leaveBalanceSettled,
      ] = await Promise.allSettled([
        Promise.resolve<any>(null), // Projects load when their tab opens
        fetch(`${API_URL}/api/leave-requests/`, { headers: getAuthHeader(), }), // Leaves are hidden
        Promise.resolve<any>(null), // Overtime is hidden
        Promise.resolve<any>(null), // Documents are hidden
        Promise.resolve<any>(null), // Tickets load when needed
        Promise.resolve<any>(null), // Daily reports load when their tab opens
        Promise.resolve<any>(null), // Leave balance is not needed on initial load
      ]);

      // 1. Process Projects
      let projectsList: any[] = [];
      if (projectsSettled.status === "fulfilled" && projectsSettled.value && projectsSettled.value.ok) {
        try {
          const listData = await projectsSettled.value.json();
          projectsList = Array.isArray(listData) ? listData : listData.results || [];
          setEmployeeProjects(projectsList);
        } catch (err) {
          console.error("Error parsing private projects list", err);
        }
      }
      // Projects will be loaded when the Private Projects tab is opened.
      const effectivePrivateProjectId = "";

      setSelectedPrivateProjectId("");
      setSelectedProjectId("");
      setPrivateProjectData(null);
      setPrivateProjectTickets([]);
      setMyAssignment(null);

      // 2. Process Leaves
      let leavesData: any[] = [];
      if (leavesSettled.status === "fulfilled" && leavesSettled.value && leavesSettled.value.ok) {
        try {
          const result = await leavesSettled.value.json().catch(() => null);
          leavesData = normalizeApiList(result);
          setLeaveRequests(leavesData);
        } catch {
          setLeaveRequests([]);
        }
      } else {
        setLeaveRequests([]);
      }

      // 3. Process Overtime
      let overtimeData: any[] = [];
      if (otSettled.status === "fulfilled" && otSettled.value && otSettled.value.ok) {
        try {
          const result = await otSettled.value.json().catch(() => null);
          overtimeData = normalizeApiList(result);
          setOvertimeRequests(overtimeData);
        } catch {
          setOvertimeRequests([]);
        }
      } else {
        setOvertimeRequests([]);
      }

      // 4. Process Documents
      let docsData: any[] = [];
      if (docSettled.status === "fulfilled" && docSettled.value && docSettled.value.ok) {
        try {
          const result = await docSettled.value.json().catch(() => null);
          docsData = normalizeApiList(result);
          setDocuments(docsData);
        } catch {
          setDocuments([]);
        }
      } else {
        setDocuments([]);
      }

      // 5. Process Tickets
      let filteredTickets: any[] = [];
      if (ticketSettled.status === "fulfilled" && ticketSettled.value && ticketSettled.value.ok) {
        try {
          const raw = await ticketSettled.value.json().catch(() => null);
          const arr = Array.isArray(raw) ? raw : raw?.results || [];

          const loadedTickets = (Array.isArray(arr) ? arr : [])
            .map((item: any) =>
              item &&
                typeof item === "object" &&
                item.ticket &&
                typeof item.ticket === "object"
                ? item.ticket
                : item
            )
            .filter((item: any) => item && typeof item === "object");

          filteredTickets = loadedTickets.filter((t: any) => {
            return (
              isTicketAssignedToEmployee(t, normalizedEmpData) ||
              isTicketCreatedByEmployee(t, normalizedEmpData) ||
              toScalarId(t?.employee?.id) ===
              toScalarId(normalizedEmpData?.id)
            );
          });

          setEmployeeTickets(filteredTickets);
        } catch {
          setEmployeeTickets([]);
        }
      } else {
        setEmployeeTickets([]);
      }

      // 6. Process Daily Reports
      let dailyReportsList: any[] = [];
      if (dailyReportsSettled.status === "fulfilled" && dailyReportsSettled.value && dailyReportsSettled.value.ok) {
        try {
          const raw = await dailyReportsSettled.value.json().catch(() => null);
          dailyReportsList = Array.isArray(raw) ? raw : raw?.results || [];
          setDailyReports(dailyReportsList);
        } catch {
          // ignore
        }
      }

      // 7. Process Leave Balance
      let leaveBalance: { used?: number; remaining?: number; total?: number } | null = null;
      if (leaveBalanceSettled.status === "fulfilled" && leaveBalanceSettled.value && leaveBalanceSettled.value.ok) {
        try {
          const data = await leaveBalanceSettled.value.json().catch(() => null);
          const parsed = Array.isArray(data) ? data[0] : data;
          if (parsed && (parsed.remaining !== undefined || parsed.used !== undefined)) {
            leaveBalance = parsed;
          }
        } catch { }
      }
      if (!leaveBalance) {
        try {
          const currentYear = new Date().getFullYear();
          const generalBalRes = await fetch(
            `${API_URL}/api/leave-balance/?year=${currentYear}`,
            { headers: getAuthHeader() }
          );
          if (generalBalRes.ok) {
            const data = await generalBalRes.json().catch(() => null);
            const parsed = Array.isArray(data) ? data[0] : data;
            if (parsed && (parsed.remaining !== undefined || parsed.used !== undefined)) {
              leaveBalance = parsed;
            }
          }
        } catch { }
      }

      const approvedLeaves = leavesData.filter((l) => l.status === "approved");
      const countLeaveDays = (items: LeaveRequest[]) => items.reduce((sum, leave) => {
        const start = leave?.start_date ? new Date(leave.start_date) : null;
        const end = leave?.end_date ? new Date(leave.end_date) : null;

        if (
          !start ||
          !end ||
          Number.isNaN(start.getTime()) ||
          Number.isNaN(end.getTime())
        ) {
          return sum;
        }

        const diff =
          Math.floor(
            (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
          ) + 1;

        if (diff <= 0) return sum;

        // A single-day half-day leave counts as 0.5.
        if (
          diff === 1 &&
          (leave.session === "first_half" ||
            leave.session === "second_half")
        ) {
          return sum + 0.5;
        }

        return sum + diff;
      }, 0);

      const pendingCount =
        leavesData.filter((l) => l.status === "pending").length +
        overtimeData.filter((o) => o.status === "pending").length;
      const approvedOT = overtimeData
        .filter((o) => o.status === "approved")
        .reduce(
          (sum: number, o: any) => sum + (typeof o.hours === "string" ? parseInt(o.hours) : o.hours),
          0
        );
      const verifiedDocs = docsData.filter((d) => d.status === "verified");

      const currentYear = new Date().getFullYear();
      const thisYearApprovedLeaves = approvedLeaves.filter((l) => {
        const year = l.start_date ? new Date(l.start_date).getFullYear() : 0;
        return year === currentYear;
      });
      const usedThisYear = countLeaveDays(thisYearApprovedLeaves);

      const calculatedStats: DashboardStats = {
        total_paid_entitlement: leaveBalance?.total ?? 16,
        total_leaves_taken: leaveBalance?.used ?? usedThisYear,
        leaves_remaining: leaveBalance?.remaining ?? Math.max(16 - usedThisYear, 0),
        pending_requests: pendingCount,
        approved_overtime_hours: approvedOT,
        verified_documents: verifiedDocs.length,
      };

      setStats(calculatedStats);

      // Save to module cache for instant render on navigation returns
      cachedDashboard = {
        employee: normalizedEmpData,
        employeeProjects: projectsList,
        selectedPrivateProjectId: effectivePrivateProjectId,
        selectedProjectId: effectivePrivateProjectId,
        leaveRequests: leavesData,
        overtimeRequests: overtimeData,
        documents: docsData,
        employeeTickets: filteredTickets,
        dailyReports: dailyReportsList,
        stats: calculatedStats,
      };
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [
    getAuthHeader,
    loadWorkPlanForProject,
    router,
  ]);


  const fetchEmployeeTickets = useCallback(async () => {
    if (!employee?.id || ticketsLoaded || ticketsLoading) return;

    setTicketsLoading(true);

    try {
      const res = await fetch(
        `${API_URL}/api/employee-tickets/?employee=${encodeURIComponent(
          String(employee.id)
        )}`,
        { headers: getAuthHeader() }
      );

      if (!res.ok) {
        throw new Error("Failed to load tickets");
      }

      const raw = await res.json().catch(() => null);
      const arr = Array.isArray(raw) ? raw : raw?.results || [];

      const loadedTickets = arr
        .map((item: any) =>
          item?.ticket && typeof item.ticket === "object"
            ? item.ticket
            : item
        )
        .filter((item: any) => item && typeof item === "object");

      const filteredTickets = loadedTickets.filter((t: any) =>
        isTicketAssignedToEmployee(t, employee) ||
        isTicketCreatedByEmployee(t, employee) ||
        toScalarId(t?.employee?.id) === toScalarId(employee.id)
      );

      setEmployeeTickets(filteredTickets);
      setTicketsLoaded(true);
    } catch (error) {
      console.error("Error fetching employee tickets:", error);
    } finally {
      setTicketsLoading(false);
    }
  }, [
    employee,
    ticketsLoaded,
    ticketsLoading,
    getAuthHeader,
  ]);


  const fetchEmployeeProjects = useCallback(async () => {
    if (!employee || projectsLoaded || projectsLoading) return;

    setProjectsLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/private-projects/`, {
        headers: getAuthHeader(),
      });

      if (!res.ok) {
        throw new Error("Failed to load private projects");
      }

      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.results || [];

      setEmployeeProjects(list);

      let projectId = getCurrentProjectIdFromEmployee(employee) || "";

      if (
        !projectId ||
        !list.some((p: any) => String(p.id) === String(projectId))
      ) {
        projectId = list.length ? String(list[0].id) : "";
      }

      setSelectedPrivateProjectId(projectId);
      setSelectedProjectId(projectId);

      if (projectId) {
        await loadWorkPlanForProject(projectId, employee);
      } else {
        setPrivateProjectData(null);
        setPrivateProjectTickets([]);
        setMyAssignment(null);
      }

      setProjectsLoaded(true);
    } catch (error) {
      console.error("Error fetching private projects:", error);
    } finally {
      setProjectsLoading(false);
    }
  }, [
    employee,
    projectsLoaded,
    projectsLoading,
    getAuthHeader,
    loadWorkPlanForProject,
  ]);




  // --------------------------------------------------------------------
  // useEffect calls
  // --------------------------------------------------------------------
  useEffect(() => {
    if (authLoading || isLoggingOut) return;

    if (!user) {
      router.push("/login?mode=employee");
      return;
    }

    fetchDashboardData();
  }, [authLoading, isLoggingOut, fetchDashboardData, router, user]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get("tab");
      if (tabParam) {
        setActiveTab(tabParam);
      }
      const filterParam = sp.get("filter");
      if (filterParam === "created" || sp.get("created") === "true") {
        setTicketTabFilter("created");
      } else if (filterParam === "assigned") {
        setTicketTabFilter("assigned");
      } else if (filterParam === "closed") {
        setTicketTabFilter("closed");
      }
    }
  }, []);

  useEffect(() => {
    if (dailyUpdateDate) return;
    setDailyUpdateDate(new Date().toISOString().slice(0, 10));
  }, [dailyUpdateDate]);

  useEffect(() => {
    if (authLoading || isLoggingOut || !user) return;

    const checkForNewYear = async () => {
      const currentYear = new Date().getFullYear();
      const storedYear = Number(sessionStorage.getItem("dashboardYear"));

      if (!storedYear) {
        sessionStorage.setItem("dashboardYear", String(currentYear));
        return;
      }

      // if (storedYear !== currentYear) {
      //   sessionStorage.setItem("dashboardYear", String(currentYear));
      //   fetchDashboardData();
      // }

      if (storedYear !== currentYear) {
        sessionStorage.setItem("dashboardYear", String(currentYear));
        await fetchDashboardData();
      }
    };

    checkForNewYear();

    const intervalId = window.setInterval(checkForNewYear, 60 * 1000);

    return () => window.clearInterval(intervalId);
  }, [authLoading, isLoggingOut, user, fetchDashboardData]);
  // --------------------------------------------------------------------
  // Form handlers restored from original
  // --------------------------------------------------------------------
  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = {
      leave_type: leaveForm.leave_type ? "" : "Please select a Leave Type.",
      start_date: leaveForm.start_date ? "" : "Please select a Start Date.",
      end_date: leaveForm.end_date ? "" : "Please select an End Date.",
      session: leaveForm.session ? "" : "Please select a Leave Session.",
      reason: leaveForm.reason.trim() ? "" : "Please enter a Reason for leave.",
    };

    if (
      leaveForm.start_date &&
      leaveForm.end_date &&
      leaveForm.end_date < leaveForm.start_date
    ) {
      errors.end_date = "End Date cannot be before Start Date.";
    }

    if (
      leaveForm.session !== "full_day" &&
      leaveForm.session !== "" &&
      leaveForm.start_date &&
      leaveForm.end_date &&
      leaveForm.start_date !== leaveForm.end_date
    ) {
      errors.session = "Half-day leave can only be requested for one date.";
    }

    setLeaveErrors(errors);

    if (Object.values(errors).some((error) => error !== "")) {
      return;
    }
    if (!employee) return;
    setSubmittingAction("leave");
    try {
      const res = await fetch(`${API_URL}/api/leave-requests/`, {
        method: "POST",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
        body: JSON.stringify({
          ...leaveForm,
          employee: employee.id,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.detail || "Failed to submit leave request");
        return;
      }
      alert("Your leave request has been successfully sent!");
      setLeaveForm({ leave_type: "" as LeaveRequest["leave_type"], start_date: "", end_date: "", session: "", reason: "" });
      setLeaveErrors({ leave_type: "", start_date: "", end_date: "", session: "", reason: "", });
      await fetchDashboardData();
    } catch (error) {
      console.error(error);
      alert("Failed to submit leave request");
    } finally {
      setSubmittingAction(null);
    }
  };

  const submitOvertime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    setSubmittingAction("overtime");
    try {
      const payload: any = {
        date: overtimeForm.date,
        hours: parseInt(overtimeForm.hours) || 0,
        reason: overtimeForm.reason,
        employee: employee.id,
      };
      if (overtimeForm.work_description_1.trim()) {
        payload.work_description_1 = overtimeForm.work_description_1.trim();
      }
      if (overtimeForm.work_description_2.trim()) {
        payload.work_description_2 = overtimeForm.work_description_2.trim();
      }

      const res = await fetch(`${API_URL}/api/overtime-requests/`, {
        method: "POST",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.detail || "Failed to submit overtime request");
        return;
      }
      setOvertimeForm({ date: "", hours: "", reason: "", work_description_1: "", work_description_2: "" });
      await fetchDashboardData();
    } catch (error) {
      console.error(error);
      alert("Failed to submit overtime request");
    } finally {
      setSubmittingAction(null);
    }
  };

  const uploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    if (!docFile) {
      alert("Please select a file");
      return;
    }
    setSubmittingAction("document");
    try {
      const formData = new FormData();
      formData.append("title", docTitle);
      formData.append("description", docDescription);
      formData.append("file", docFile);
      formData.append("employee", employee.id);
      if (docType) formData.append("document_type", docType);

      const res = await fetch(`${API_URL}/api/employee-documents/`, {
        method: "POST",
        headers: getAuthHeader(),
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.detail || "Failed to upload document");
        return;
      }
      setDocTitle("");
      setDocDescription("");
      setDocType("Other");
      setDocFile(null);
      await fetchDashboardData();
    } catch (error) {
      console.error(error);
      alert("Failed to upload document");
    } finally {
      setSubmittingAction(null);
    }
  };

  const updateProject = async () => {
    if (!employee) return;
    const allowed =
      canEditProject(employee.role, employee.designation) ||
      canEditProject(undefined, myAssignment?.designation) ||
      memberProjects.some((p) => String(p.id) === String(selectedProjectId));
    if (!allowed) return;
    setSubmittingAction("project");
    try {
      const projectValue =
        selectedProjectId && String(selectedProjectId).trim()
          ? /^\d+$/.test(String(selectedProjectId).trim())
            ? Number(String(selectedProjectId).trim())
            : String(selectedProjectId).trim()
          : null;
      const res = await fetch(`${API_URL}/api/employees/${employee.id}/`, {
        method: "PATCH",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
        body: JSON.stringify({ private_project: projectValue }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.detail || "Failed to update project");
        return;
      }
      await fetchDashboardData();
    } catch (error) {
      console.error(error);
      alert("Failed to update project");
    } finally {
      setSubmittingAction(null);
    }
  };

  const saveProjectDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    if (!canEditSelectedProject) return;
    const projectId = selectedProjectId || getCurrentProjectIdFromEmployee(employee) || "";
    if (!projectId) return;

    setSubmittingAction("project");
    try {
      const stats: Record<string, string> = {
        ...(projectDetails?.stats || {}),
        working_days: projectEdit.working_days || "",
        spare_till_date: projectEdit.spare_till_date || "",
        rejoin_note: projectEdit.rejoin_note || "",
        team_member_ids: selectedTeamMemberIds.join(","),
      };

      const techArr = (projectEdit.technologies || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const formData = new FormData();
      formData.append("title", projectEdit.title || "");
      formData.append("shortDescription", projectEdit.shortDescription || "");
      formData.append("description", projectEdit.description || "");
      formData.append("details", projectEdit.details || "");
      formData.append("timeline", projectEdit.timeline || "");
      formData.append("team", projectEdit.team || "");
      formData.append("technologies", JSON.stringify(techArr));
      formData.append("stats", JSON.stringify(stats));
      if (projectEdit.image) {
        formData.append("image", projectEdit.image);
      }

      const urls = [
        `${API_URL}/api/private-projects/${projectId}/`,
      ];
      let res: Response | null = null;
      for (const url of urls) {
        const r = await fetch(url, {
          method: "PATCH",
          headers: getAuthHeader(),
          body: formData,
        });
        if (r.status === 404) continue;
        res = r;
        break;
      }
      if (!res) {
        alert("Failed to update project details");
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.detail || "Failed to update project details");
        return;
      }
      await fetchProjectDetailsById(projectId);
      await fetchDashboardData();
    } catch (error) {
      console.error(error);
      alert("Failed to update project details");
    } finally {
      setSubmittingAction(null);
    }
  };

  const postDailyUpdate = async () => {
    if (!employee) return;
    const projectId = privateProjectData?.id;
    if (!projectId) return;
    const text = dailyUpdateDraft.trim();
    if (!text) return;

    if (!myAssignment?.id) {
      alert("You are not assigned to this project plan, so you cannot post updates.");
      return;
    }

    const date = cleanText(dailyUpdateDate) || new Date().toISOString().slice(0, 10);

    setDailyUpdateSaving(true);
    try {
      const res = await fetch(
        `${API_URL}/api/private-projects/${encodeURIComponent(String(projectId))}/plan/assignments/${encodeURIComponent(String(myAssignment.id))}/daily-updates/`,
        {
          method: "POST",
          headers: { ...getAuthHeader(), "Content-Type": "application/json" },
          body: JSON.stringify({ text, date }),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.detail || "Failed to post daily update");
        return;
      }
      setDailyUpdateDraft("");
      // Refresh project data to see the new update
      await loadWorkPlanForProject(String(projectId), employee);
    } catch (e) {
      console.error(e);
      alert("Failed to post daily update");
    } finally {
      setDailyUpdateSaving(false);
    }
  };

  const handleProfileUpdate = async () => {
    try {
      const res = await fetch(`${API_URL}/api/employees/${employee?.id}/`, {
        method: "PATCH",
        headers: {
          ...getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(editProfile),
      });

      if (res.ok) {
        const updated = await res.json();
        setEmployee(updated);
        setEditMode(false);
        alert("Profile updated successfully!");
      } else {
        alert("Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Error updating profile");
    }
  };

  const fetchDailyReports = useCallback(async () => {
    setIsDailyReportsLoading(true);
    setDailyReportsError(null);
    try {
      const res = await fetch(`${API_URL}/api/daily-reports/`, {
        headers: getAuthHeader(),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.detail || "Failed to load daily reports");
      }
      const raw = await res.json();
      const list = Array.isArray(raw) ? raw : raw?.results || [];
      setDailyReports(list);
    } catch (e: any) {
      console.error("Error fetching daily reports:", e);
      setDailyReportsError(e.message || "Failed to load daily reports");
    } finally {
      setIsDailyReportsLoading(false);
    }
  }, [getAuthHeader]);

  useEffect(() => {
    if (activeTab === "tickets") {
      fetchEmployeeTickets();
    }

    if (activeTab === "projects") {
      fetchEmployeeProjects();
    }

    if (activeTab === "daily-reports") {
      fetchEmployeeTickets();
    }
  }, [
    activeTab,
    fetchEmployeeTickets,
    fetchEmployeeProjects,
  ]);

  useEffect(() => {
    if (activeTab === "daily-reports") {
      fetchDailyReports();
    }
  }, [activeTab, fetchDailyReports]);

  const handleDailyReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitError(null);
    setReportSubmitSuccess(null);

    if (!reportDate) {
      setReportSubmitError("Please select a report date.");
      return;
    }
    const wc = workCompleted.trim();
    const wip = workInProgress.trim();
    const pw = pendingWork.trim();
    if (!wc && !wip && !pw) {
      setReportSubmitError("Please enter your work update (work completed, work in progress, or pending work).");
      return;
    }

    setIsReportSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/daily-reports/`, {
        method: "POST",
        headers: {
          ...getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          date: reportDate,
          work_completed: wc,
          work_in_progress: wip,
          pending_work: pw,
          ticket_ids: ticketMentions.trim(),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        if (data?.invalid_tickets && Array.isArray(data.invalid_tickets)) {
          throw new Error(`Invalid ticket ID(s): ${data.invalid_tickets.join(", ")}. Please mention existing tickets.`);
        }
        throw new Error(data?.detail || "Failed to submit daily report.");
      }

      setReportSubmitSuccess("Daily report submitted successfully!");
      setWorkCompleted("");
      setWorkInProgress("");
      setPendingWork("");
      setTicketMentions("");
      await fetchDailyReports();
    } catch (err: any) {
      console.error("Failed to submit daily report:", err);
      setReportSubmitError(err.message || "Failed to submit daily report. Please try again.");
    } finally {
      setIsReportSubmitting(false);
    }
  };

  const employeeReportsByMonth = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const report of dailyReports) {
      if (!report.date) continue;
      const monthKey = String(report.date).substring(0, 7);
      if (!map.has(monthKey)) {
        map.set(monthKey, []);
      }
      map.get(monthKey)!.push(report);
    }
    const sortedMonths = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));
    for (const m of sortedMonths) {
      map.get(m)!.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    }
    return { map, sortedMonths };
  }, [dailyReports]);

  const activeEmployeeReportMonth = useMemo(() => {
    if (reportSelectedMonth && employeeReportsByMonth.map.has(reportSelectedMonth)) {
      return reportSelectedMonth;
    }
    return employeeReportsByMonth.sortedMonths[0] || "";
  }, [reportSelectedMonth, employeeReportsByMonth]);

  const activeEmployeeMonthReports = useMemo(() => {
    if (!activeEmployeeReportMonth) return [];
    return employeeReportsByMonth.map.get(activeEmployeeReportMonth) || [];
  }, [activeEmployeeReportMonth, employeeReportsByMonth]);

  const formatReportMonthLabel = (monthKey: string) => {
    try {
      const [y, m] = monthKey.split("-");
      const d = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
      return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } catch {
      return monthKey;
    }
  };

  const formatReportDayLabel = (dateStr: string) => {
    try {
      const [y, m, d] = dateStr.split("-");
      const dt = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
      return dt.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });
    } catch {
      return dateStr;
    }
  };

  const datesInActiveEmployeeMonth = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const report of activeEmployeeMonthReports) {
      if (!report.date) continue;
      const dStr = String(report.date);
      if (!map.has(dStr)) {
        map.set(dStr, []);
      }
      map.get(dStr)!.push(report);
    }
    const sortedDates = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));
    for (const d of sortedDates) {
      map.get(d)!.sort((a, b) => {
        const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return timeB - timeA;
      });
    }
    return { map, sortedDates };
  }, [activeEmployeeMonthReports]);

  const filteredEmployeeDates = useMemo(() => {
    const query = employeeDateSearch.trim().toLowerCase();
    if (!query) return datesInActiveEmployeeMonth.sortedDates;
    return datesInActiveEmployeeMonth.sortedDates.filter((dStr) => {
      const formatted = formatReportDayLabel(dStr).toLowerCase();
      return dStr.toLowerCase().includes(query) || formatted.includes(query);
    });
  }, [datesInActiveEmployeeMonth, employeeDateSearch]);

  const reportsOnSelectedEmployeeDate = useMemo(() => {
    if (!employeeSelectedReportDate) return [];
    return datesInActiveEmployeeMonth.map.get(employeeSelectedReportDate) || [];
  }, [employeeSelectedReportDate, datesInActiveEmployeeMonth]);

  const handleLogout = async () => {
    cachedDashboard = null;
    await logout("employee");
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-gray-600">Loading dashboard...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="pt-6">
            <p className="text-center text-red-600">Failed to load employee data</p>
            <Button onClick={() => router.push("/login")} className="w-full mt-4">
              Back to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const authEmail = typeof (user as any)?.email === "string" ? (user as any).email.trim() : "";
  const resolvedEmail =
    cleanText(employee.email) ||
    cleanText((employee as any)?.user_email) ||
    cleanText((employee as any)?.user?.email) ||
    cleanText((employee as any)?.account?.email) ||
    cleanText((employee as any)?.profile?.email) ||
    cleanText((employee as any)?.employee_email) ||
    (employee.login_id && employee.login_id.includes("@") ? cleanText(employee.login_id) : "") ||
    authEmail;
  const resolvedPhone =
    employee.phone || (employee.login_id && !employee.login_id.includes("@") ? employee.login_id : "");
  const resolvedName =
    (typeof (employee as any)?.name === "string" && (employee as any).name.trim()) ||
    (typeof (employee as any)?.employee_name === "string" && (employee as any).employee_name.trim()) ||
    (typeof (employee as any)?.full_name === "string" && (employee as any).full_name.trim()) ||
    (typeof (employee as any)?.user_name === "string" && (employee as any).user_name.trim()) ||
    (typeof resolvedEmail === "string" && resolvedEmail.trim()) ||
    "Employee";
  const profilePicUrl = resolveMediaUrl(employee.profile_pic);

  return (
    <div className="h-screen overflow-y-auto pt-16 md:pt-20 bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {profilePicUrl && (
                <div className="relative w-16 h-16 rounded-full overflow-hidden border-4 border-white">
                  <Image
                    src={profilePicUrl}
                    alt={resolvedName}
                    fill
                    className="object-cover"
                  />
                </div>
              )}
              <div>
                <h2 className="text-3xl font-bold">{resolvedName}</h2>
                <h3 className="text-blue-100">{employee.designation || "Employee"}</h3>
                {employee.employee_id && (
                  <div className="text-blue-100/90 text-sm mt-0.5 font-mono">{employee.employee_id}</div>
                )}
                {resolvedEmail && <div className="text-blue-100/90 text-sm mt-0.5">{resolvedEmail}</div>}
              </div>
            </div>
            <Button
              onClick={handleLogout}
              variant="ghost"
              className="rounded-full bg-white/10 text-white border border-white/20 hover:bg-white hover:text-blue-700 h-10 px-5"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">


        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-gray-100 p-1 rounded-lg h-auto">
            <TabsTrigger value="profile" className="min-w-0 px-1 text-xs sm:text-sm">
              Profile
            </TabsTrigger>

            <TabsTrigger value="leaves" className="min-w-0 px-1 text-xs sm:text-sm">
              Leaves
            </TabsTrigger>

            {/* <TabsTrigger value="overtime">Overtime</TabsTrigger> */}
            {/* <TabsTrigger value="documents">Documents</TabsTrigger> */}

            <TabsTrigger
              value="tickets"
              className="min-w-0 px-1 text-xs sm:text-sm flex items-center justify-center gap-1"
            >
              <span>Tickets</span>
              {ticketCounts.total > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {ticketCounts.total}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="projects"
              className="min-w-0 px-1 text-xs sm:text-sm flex items-center justify-center gap-1"
            >
              <span>Private Projects</span>
              {employeeProjects.length > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {employeeProjects.length}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="daily-reports"
              className="min-w-0 px-1 text-xs sm:text-sm flex items-center justify-center gap-1"
            >
              <span>Daily Report</span>
              {dailyReports.length > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {dailyReports.length}
                </span>
              )}
            </TabsTrigger>

            {/* <TabsTrigger value="summary">Summary</TabsTrigger> */}
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle>Employee Profile</CardTitle>
                {!editMode ? (
                  <Button variant="outline" size="sm" onClick={() => setEditMode(true)}>
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditMode(false);
                        setEditProfile(employee);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleProfileUpdate}>
                      <Save className="w-4 h-4 mr-2" />
                      Save
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  {[
                    {
                      label: "Employee ID",
                      key: "employee_id",
                      editable: false,
                    },
                    {
                      label: "Name",
                      key: "name",
                      editable: editMode,
                    },
                    {
                      label: "Email",
                      key: "email",
                      editable: false,
                      value: resolvedEmail || "-",
                    },
                    {
                      label: "Phone",
                      key: "phone",
                      editable: false,
                      value: resolvedPhone || "-",
                    },
                    {
                      label: "Designation",
                      key: "designation",
                      editable: false,
                    },
                    {
                      label: "Location",
                      key: "location",
                      editable: editMode,
                    },
                    {
                      label: "Employment Type",
                      key: "employment_type",
                      editable: false,
                    },
                    {
                      label: "Qualification",
                      key: "qualification",
                      editable: editMode,
                    },
                    {
                      label: "Status",
                      key: "status",
                      editable: false,
                    },
                  ].map((field) => (
                    <div key={field.key}>
                      <Label className="text-sm font-medium text-gray-600">
                        {field.label}
                      </Label>
                      {field.editable ? (
                        <Input
                          value={editProfile[field.key as keyof Employee] as string}
                          onChange={(e) =>
                            setEditProfile({
                              ...editProfile,
                              [field.key]: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      ) : (
                        <p className="text-gray-900 font-medium mt-1">
                          {("value" in field ? (field as any).value : (employee[field.key as keyof Employee] as string)) || "-"}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leaves Tab - hidden for now */}
          {/* <TabsContent value="leaves">
            <div className="grid lg:grid-cols-2 gap-6"> */}
          <TabsContent value="leaves">
            {/* Annual Leave Summary */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Annual Leave Summary - {new Date().getFullYear()}</CardTitle>
              </CardHeader>

              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                  <div className="rounded-lg bg-blue-50 p-4">
                    <p className="text-sm text-gray-600">Total Entitlement</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {stats.total_paid_entitlement}
                    </p>
                    <p className="text-xs text-gray-500">Days per year</p>
                  </div>

                  <div className="rounded-lg bg-green-50 p-4">
                    <p className="text-sm text-gray-600">Approved Leave</p>
                    <p className="text-2xl font-bold text-green-700">
                      {stats.total_leaves_taken}
                    </p>
                    <p className="text-xs text-gray-500">Days taken</p>
                  </div>

                  <div className="rounded-lg bg-yellow-50 p-4">
                    <p className="text-sm text-gray-600">Pending Requests</p>
                    <p className="text-2xl font-bold text-yellow-700">
                      {leaveRequests.filter((l) => l.status === "pending").length}
                    </p>
                    <p className="text-xs text-gray-500">Awaiting approval</p>
                  </div>

                  <div className="rounded-lg bg-purple-50 p-4">
                    <p className="text-sm text-gray-600">Remaining Balance</p>
                    <p className="text-2xl font-bold text-purple-700">
                      {stats.leaves_remaining}
                    </p>
                    <p className="text-xs text-gray-500">Days available</p>
                  </div>

                </div>
                {stats.leaves_remaining <= 0 && (
                  <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-4">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5" />
                      <div>
                        <p className="font-semibold text-orange-800">
                          Paid Leave Entitlement Exhausted
                        </p>
                        <p className="text-sm text-orange-700 mt-1">
                          You have used all your paid leave days for this calendar year.
                          Any additional request submitted as Paid Leave will be treated
                          as Unpaid Leave upon approval.
                        </p>
                        <p className="text-xs text-orange-600 mt-2">
                          Your paid leave entitlement will renew to 16 days on January 1.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Submit Leave</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submitLeave} className="space-y-4">
                    <div>
                      <Label>Leave Type<span className="text-red-500">*</span></Label>
                      <select
                        value={leaveForm.leave_type}
                        onChange={(e) =>
                          setLeaveForm((prev) => ({
                            ...prev,
                            leave_type: e.target.value as any,
                          }))
                        }
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                      >
                        <option value="">Select Leave Type</option>
                        <option value="paid">Paid</option>
                        <option value="unpaid">Unpaid</option>
                        {/* <option value="earned">Earned</option>
                        <option value="other">Other</option> */}
                      </select>
                      {leaveErrors.leave_type && (<p className="text-sm text-red-500 mt-1">{leaveErrors.leave_type}</p>)}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <Label>Start Date<span className="text-red-500">*</span></Label>
                        <DatePicker
                          value={leaveForm.start_date}
                          onChange={(newStartDate) =>
                            setLeaveForm((prev) => ({
                              ...prev,
                              start_date: newStartDate,
                              end_date: "",
                            }))
                          }
                        />
                        {leaveErrors.start_date && (<p className="text-sm text-red-500 mt-1">{leaveErrors.start_date}</p>)}
                      </div>
                      <div>
                        <Label>End Date<span className="text-red-500">*</span></Label>
                        <DatePicker
                          value={leaveForm.end_date}
                          minDate={leaveForm.start_date}
                          onChange={(newEndDate) =>
                            setLeaveForm((prev) => ({
                              ...prev,
                              end_date: newEndDate,
                            }))
                          }
                        />
                        {leaveErrors.end_date && (<p className="text-sm text-red-500 mt-1">{leaveErrors.end_date}</p>)}
                      </div>
                      <div>
                        <Label>Leave Session<span className="text-red-500">*</span></Label>
                        <select
                          value={leaveForm.session}
                          onChange={(e) =>
                            setLeaveForm((prev) => ({
                              ...prev,
                              session: e.target.value,
                            }))
                          }
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                        >
                          <option value="">Select Leave Session</option>
                          <option value="full_day">Full Day</option>
                          <option value="first_half">First Half</option>
                          <option value="second_half">Second Half</option>
                        </select>
                        {leaveErrors.session && (<p className="text-sm text-red-500 mt-1">{leaveErrors.session}</p>)}
                      </div>
                    </div>

                    <div className="text-sm text-gray-600">
                      Total Days:{" "}
                      <span className="font-semibold text-gray-900">
                        {leaveForm.start_date && leaveForm.end_date && leaveForm.session ? leaveForm.start_date === leaveForm.end_date && leaveForm.session !== "full_day" ? 0.5 : calcInclusiveDays(leaveForm.start_date, leaveForm.end_date) || "-" : "-"} </span>
                    </div>
                    <div>
                      <Label>
                        Reason <span className="text-red-500">*</span>
                      </Label>

                      <Textarea
                        value={leaveForm.reason}
                        onChange={(e) =>
                          setLeaveForm((prev) => ({
                            ...prev,
                            reason: e.target.value.slice(0, 200),
                          }))
                        }
                        className="mt-1"
                        rows={4}
                        maxLength={200}
                        placeholder="Enter reason for leave (maximum 200 characters)"
                      />
                      {leaveErrors.reason && (<p className="text-sm text-red-500 mt-1">{leaveErrors.reason}</p>)}
                      <div className="flex justify-between mt-1">
                        <span className="text-xs text-gray-500">
                          Maximum 200 characters
                        </span>

                        <span className="text-xs text-gray-500">
                          {leaveForm.reason.length}/200
                        </span>
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={submittingAction === "leave"}
                      className="w-full"
                    >
                      {submittingAction === "leave" ? "Submitting..." : "Submit Leave Request"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Leave Requests</CardTitle>
                </CardHeader>
                <CardContent>
                  {safeLeaveRequests.length === 0 ? (
                    <div className="text-center py-8">
                      <Calendar className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                      <p className="text-gray-500">No leave requests yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {safeLeaveRequests.map((request) => (
                        <Link key={request.id} href={`/employee/leaves/${request.id}`} className="block">
                          <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold capitalize">{request.leave_type} Leave</p>
                                <p className="text-sm text-gray-600 mt-1">
                                  {new Date(request.start_date).toLocaleDateString()} to{" "}
                                  {new Date(request.end_date).toLocaleDateString()}
                                </p>
                                <p className="text-xs text-gray-500 mt-2">{request.reason}</p>
                                {request.status === "rejected" && request.rejection_reason && (
                                  <p className="text-xs text-red-600 mt-2">{request.rejection_reason}</p>
                                )}
                              </div>
                              <div className="flex flex-col items-end gap-2">
                                <Badge
                                  className={`${request.status === "approved"
                                    ? "bg-green-500"
                                    : request.status === "rejected"
                                      ? "bg-red-500"
                                      : "bg-yellow-500"
                                    }`}
                                >
                                  {request.status}
                                </Badge>
                                <span className="text-sm font-medium text-gray-600">
                                  {(request.total_days ||
                                    request.days_count ||
                                    calcInclusiveDays(request.start_date, request.end_date) ||
                                    0)}{" "}
                                  days
                                </span>
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Private Project Summary card */}
              {(() => {
                const project = privateProjectData;
                if (!project) return null;
                const pId = String(project?.id ?? "");
                return (
                  <Card className="lg:col-span-2 border-blue-100 bg-gradient-to-br from-white to-blue-50/20 shadow-xs">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-5 w-5 text-blue-600" />
                        <CardTitle className="text-base font-bold text-gray-900">Current Assigned Project</CardTitle>
                      </div>
                      <Button
                        size="sm"
                        className="h-8 px-3 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                        onClick={() => router.push(`/employee/private-projects/${pId}`)}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Open Project Page
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    </CardHeader>
                    <CardContent>
                      <div
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white rounded-xl border border-gray-100 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer group"
                        onClick={() => router.push(`/employee/private-projects/${pId}`)}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                              {project?.project_name || project?.title}
                            </span>
                            <span className="font-mono text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                              #{pId}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>Role: <strong className="text-gray-700">{myAssignment?.designation || employee?.designation || "Team Member"}</strong></span>
                            <span>•</span>
                            <span>Timeline: <strong className="text-gray-700">{project?.timeline || `${project?.start_date || ""} → ${project?.end_date || ""}`}</strong></span>
                            {privateProjectTickets.length > 0 && (
                              <>
                                <span>•</span>
                                <span>Tickets: <strong className="text-indigo-600">{privateProjectTickets.length}</strong></span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700 capitalize text-xs">
                            {project?.status || "ongoing"}
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-3 text-xs font-medium group-hover:bg-blue-50 group-hover:text-blue-700 group-hover:border-blue-300 transition-colors"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/employee/private-projects/${pId}`);
                            }}
                          >
                            View Project <ArrowRight className="ml-1 h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}
            </div>
          </TabsContent>


          {/* Overtime Tab - hidden for now */}
          {false && (<TabsContent value="overtime">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Submit Overtime</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={submitOvertime} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <Label>Date</Label>
                        <Input
                          type="date"
                          value={overtimeForm.date}
                          onChange={(e) => setOvertimeForm((p) => ({ ...p, date: e.target.value }))}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label>Hours</Label>
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={overtimeForm.hours}
                          onChange={(e) => setOvertimeForm((p) => ({ ...p, hours: e.target.value }))}
                          className="mt-1"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Reason</Label>
                      <Textarea
                        value={overtimeForm.reason}
                        onChange={(e) => setOvertimeForm((p) => ({ ...p, reason: e.target.value }))}
                        className="mt-1"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label>Work Description 1</Label>
                      <Textarea
                        value={overtimeForm.work_description_1}
                        onChange={(e) =>
                          setOvertimeForm((p) => ({ ...p, work_description_1: e.target.value }))
                        }
                        className="mt-1"
                        rows={4}
                      />
                    </div>
                    <div>
                      <Label>Work Description 2</Label>
                      <Textarea
                        value={overtimeForm.work_description_2}
                        onChange={(e) =>
                          setOvertimeForm((p) => ({ ...p, work_description_2: e.target.value }))
                        }
                        className="mt-1"
                        rows={4}
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={submittingAction === "overtime"}
                      className="w-full"
                    >
                      {submittingAction === "overtime" ? "Submitting..." : "Submit Overtime Request"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Overtime Requests</CardTitle>
                </CardHeader>
                <CardContent>
                  {safeOvertimeRequests.length === 0 ? (
                    <div className="text-center py-8">
                      <Clock className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                      <p className="text-gray-500">No overtime requests yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {safeOvertimeRequests.map((request) => (
                        <Link key={request.id} href={`/employee/overtime/${request.id}`} className="block">
                          <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold">
                                  {new Date(request.date).toLocaleDateString()}
                                </p>
                                <p className="text-sm text-gray-600 mt-1">{request.hours} hours</p>
                                <p className="text-xs text-gray-500 mt-2">{request.reason}</p>
                                {request.status === "rejected" && request.rejection_reason && (
                                  <p className="text-xs text-red-600 mt-2">{request.rejection_reason}</p>
                                )}
                              </div>
                              <div className="flex flex-col items-end gap-2">
                                <Badge
                                  className={`${request.status === "approved"
                                    ? "bg-green-500"
                                    : request.status === "rejected"
                                      ? "bg-red-500"
                                      : "bg-yellow-500"
                                    }`}
                                >
                                  {request.status}
                                </Badge>
                                {request.extra_pay && (
                                  <span className="text-sm font-medium text-gray-600">
                                    ₹{request.extra_pay}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          )}

          {/* Documents Tab - hidden for now */}
          {false && (<TabsContent value="documents">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Submit Document</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={uploadDocument} className="space-y-4">
                    <div>
                      <Label>Title</Label>
                      <Input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="mt-1" />
                    </div>
                    <div>
                      <Label>Document Type</Label>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                      >
                        <option value="ID Proof">ID Proof</option>
                        <option value="Address Proof">Address Proof</option>
                        <option value="Qualification Certificate">Qualification Certificate</option>
                        <option value="Experience Certificate">Experience Certificate</option>
                        <option value="Joining Document">Joining Document</option>
                        <option value="Resume">Resume</option>
                        <option value="Professional License">Professional License</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Textarea
                        value={docDescription}
                        onChange={(e) => setDocDescription(e.target.value)}
                        className="mt-1"
                        rows={4}
                      />
                    </div>
                    <div>
                      <Label>File</Label>
                      <Input
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.png"
                        onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                        className="mt-1"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={submittingAction === "document"}
                      className="w-full"
                    >
                      {submittingAction === "document" ? "Uploading..." : "Upload Document"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Submitted Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  {safeDocuments.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                      <p className="text-gray-500">No documents submitted yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {safeDocuments.map((doc) => (
                        <Link key={doc.id} href={`/employee/documents/${doc.id}`} className="block">
                          <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold">{doc.title}</p>
                                {doc.description && (
                                  <p className="text-sm text-gray-600 mt-1">{doc.description}</p>
                                )}
                                <p className="text-xs text-gray-500 mt-2">Type: {doc.document_type}</p>
                                {doc.status === "rejected" && doc.rejection_reason && (
                                  <p className="text-xs text-red-600 mt-2">{doc.rejection_reason}</p>
                                )}
                              </div>
                              <Badge
                                className={`${doc.status === "verified"
                                  ? "bg-green-500"
                                  : doc.status === "rejected"
                                    ? "bg-red-500"
                                    : "bg-yellow-500"
                                  }`}
                              >
                                {doc.status}
                              </Badge>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          )}

          {/* Tickets Tab */}
          <TabsContent value="tickets" className="space-y-6">
            <Card>
              <CardHeader className="border-b bg-gray-50/50 pb-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <Ticket className="h-5 w-5 text-indigo-600" />
                      Tickets & Issues
                    </CardTitle>
                    <p className="text-xs text-gray-500 mt-1">
                      View tickets assigned to you by administration or created by you, track progress, and collaborate.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">
                      {ticketCounts.total} Total ({ticketCounts.assigned} Assigned, {ticketCounts.created} Created)
                    </Badge>
                    <Link href="/employee/tickets/new">
                      <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white font-semibold flex items-center gap-1.5 shadow-sm">
                        <Plus className="h-4 w-4" />
                        Create Ticket
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {/* GitHub-style Filters and Search */}
                <div className="mb-6 flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Left Tabs: Active Tickets / Assigned to me / Created by me / Closed Tickets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTicketTabFilter("all");
                        setTicketPage(1);
                      }}
                      className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${ticketTabFilter === "all"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      <span>Active Tickets</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${ticketTabFilter === "all"
                          ? "bg-white/25 text-white"
                          : "bg-gray-200 text-gray-800"
                          }`}
                      >
                        {ticketCounts.activeTotal}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTicketTabFilter("assigned");
                        setTicketPage(1);
                      }}
                      className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${ticketTabFilter === "assigned"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      <Tag className="h-3.5 w-3.5" />
                      <span>Assigned to me</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${ticketTabFilter === "assigned"
                          ? "bg-white/25 text-white"
                          : "bg-gray-200 text-gray-800"
                          }`}
                      >
                        {ticketCounts.assigned}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTicketTabFilter("created");
                        setTicketPage(1);
                      }}
                      className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${ticketTabFilter === "created"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Created by me</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${ticketTabFilter === "created"
                          ? "bg-white/25 text-white"
                          : "bg-gray-200 text-gray-800"
                          }`}
                      >
                        {ticketCounts.created}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTicketTabFilter("closed");
                        setTicketPage(1);
                      }}
                      className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${ticketTabFilter === "closed"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Closed Tickets</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${ticketTabFilter === "closed"
                          ? "bg-white/25 text-white"
                          : "bg-gray-200 text-gray-800"
                          }`}
                      >
                        {ticketCounts.closed}
                      </span>
                    </button>
                  </div>

                  {/* Right: Status filter dropdown and Search */}
                  <div className="flex flex-wrap items-center gap-2">
                    {ticketTabFilter !== "closed" && (
                      <div className="flex items-center gap-1.5">
                        <Filter className="h-3.5 w-3.5 text-gray-400" />
                        <select
                          value={ticketStatusFilter}
                          onChange={(e) => {
                            setTicketStatusFilter(e.target.value as any);
                            setTicketPage(1);
                          }}
                          className="h-8 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 shadow-sm focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="all">All Active Statuses</option>
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>
                    )}

                    <div className="relative min-w-[200px] flex-1 sm:w-60 sm:flex-none">
                      <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                      <Input
                        value={ticketSearch}
                        onChange={(event) => {
                          setTicketSearch(event.target.value);
                          setTicketPage(1);
                        }}
                        placeholder="Filter tickets..."
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Ticket Items List */}
                {filteredEmployeeTickets.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center bg-gray-50/50">
                    <MessageSquare className="mb-3 h-10 w-10 text-gray-300" />
                    <p className="font-semibold text-gray-700 text-base">
                      {ticketTabFilter === "assigned"
                        ? "No tickets currently assigned to you"
                        : ticketTabFilter === "created"
                          ? "No tickets created by you"
                          : ticketTabFilter === "closed"
                            ? "No closed tickets found"
                            : "No active tickets found"}
                    </p>
                    <p className="mt-1 text-sm text-gray-400 max-w-md">
                      {ticketTabFilter === "assigned"
                        ? "When an administrator assigns you to a ticket, it will appear here immediately."
                        : "Tickets matching your current filter criteria will be listed here."}
                    </p>
                    {ticketTabFilter === "created" && (
                      <Link href="/employee/tickets/new">
                        <Button
                          size="sm"
                          className="mt-4 bg-green-600 hover:bg-green-700 text-white font-semibold flex items-center gap-1.5 shadow-sm"
                        >
                          <Plus className="h-4 w-4" />
                          Create New Ticket
                        </Button>
                      </Link>
                    )}
                    {ticketTabFilter !== "all" && ticketCounts.total > 0 && ticketTabFilter !== "created" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                        onClick={() => {
                          setTicketTabFilter("all");
                          setTicketPage(1);
                        }}
                      >
                        View all {ticketCounts.total} tickets
                      </Button>
                    )}
                  </div>
                ) : (() => {
                  const totalTicketsCount = filteredEmployeeTickets.length;
                  const totalTicketPages = Math.max(1, Math.ceil(totalTicketsCount / ticketPageSize));
                  const currentTicketPage = Math.min(Math.max(1, ticketPage), totalTicketPages);
                  const paginatedTickets = filteredEmployeeTickets.slice(
                    (currentTicketPage - 1) * ticketPageSize,
                    currentTicketPage * ticketPageSize
                  );

                  return (
                    <>
                      <div className="space-y-3">
                        {paginatedTickets.map((ticket: any) => {
                          const ticketId = resolveTicketId(ticket);
                          const status = normalizeTicketStatus(ticket?.status);
                          const priority = normalizeTicketPriority(ticket?.priority);
                          const title = cleanText(ticket?.title || ticket?.ticket_title || ticket?.subject || ticket?.Ticket_Title) || "Untitled ticket";
                          const description = cleanText(ticket?.description || ticket?.details || "") || "No description provided.";
                          const isAssigned = isTicketAssignedToEmployee(ticket, employee);

                          const assigneesDisplay = (() => {
                            if (Array.isArray(ticket?.assignees) && ticket.assignees.length > 0) {
                              return ticket.assignees
                                .map((a: any) => (typeof a === "object" ? a.name || a.username || a.employee_id : String(a)))
                                .filter(Boolean)
                                .join(", ");
                            }
                            return cleanText(ticket?.assigned_to_name) || cleanText(ticket?.assigned_to?.name) || "";
                          })();

                          return (
                            <div
                              key={ticketId || `${title}-${Math.random()}`}
                              onClick={() => openTicketView(ticket)}
                              className={`group rounded-xl border p-4 shadow-sm transition-all cursor-pointer hover:border-indigo-400 hover:shadow-md ${isAssigned ? "border-indigo-100 bg-indigo-50/20 hover:bg-indigo-50/40" : "bg-white hover:bg-slate-50/80"
                                }`}
                            >
                              <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-mono font-semibold text-gray-500">
                                      {ticket?.ticket_number || ticket?.ticket_no || (ticketId ? `#${ticketId}` : "Ticket")}
                                    </span>
                                    {isAssigned && (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 border border-indigo-200">
                                        <Tag className="h-3 w-3" />
                                        Assigned to you
                                      </span>
                                    )}
                                    <Badge variant="outline" className={ticketStatusClass(status)}>
                                      {ticketStatusLabel(status)}
                                    </Badge>
                                    <Badge variant="outline" className={ticketPriorityClass(priority)}>
                                      {priority}
                                    </Badge>
                                    {ticket?.project?.name ? (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                                        <Briefcase className="h-3 w-3" />
                                        {ticket.project.name}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                                        No Project
                                      </span>
                                    )}
                                  </div>

                                  <h3 className="mt-2 text-base font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
                                    {title}
                                  </h3>
                                  <p className="mt-1 line-clamp-2 text-sm text-gray-600 leading-relaxed">
                                    {description}
                                  </p>

                                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
                                    {ticket?.project?.name ? (
                                      <span className="flex items-center gap-1">
                                        <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
                                        <span>Project: <strong className="text-gray-700 font-medium">{ticket.project.name}</strong></span>
                                      </span>
                                    ) : (
                                      <span className="flex items-center gap-1 text-gray-400">
                                        <Briefcase className="h-3.5 w-3.5 text-gray-400" />
                                        <span>Direct Ticket (No Project)</span>
                                      </span>
                                    )}
                                    <span className="flex items-center gap-1">
                                      <Users className="h-3.5 w-3.5 text-gray-400" />
                                      <span>Opened by <strong className="text-gray-700 font-medium">{getTicketOpenerLabel(ticket, employee)}</strong></span>
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="h-3.5 w-3.5 text-gray-400" />
                                      <span>{formatTicketDate(ticket?.created_at || ticket?.createdAt)}</span>
                                    </span>
                                    {assigneesDisplay && (
                                      <span className="flex items-center gap-1">
                                        <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                                        <span>Assignee: <strong className="text-gray-700 font-medium">{assigneesDisplay}</strong></span>
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 self-end xl:self-center">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="group-hover:border-indigo-400 group-hover:bg-indigo-50 group-hover:text-indigo-700 transition-colors pointer-events-none"
                                  >
                                    <Eye className="mr-1.5 h-4 w-4" />
                                    View Issue
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Ticket Pagination Footer */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 mt-4 border-t border-gray-100">
                        <p className="text-xs text-gray-500">
                          Showing{" "}
                          <span className="font-semibold text-gray-700">
                            {totalTicketsCount === 0 ? 0 : (currentTicketPage - 1) * ticketPageSize + 1}
                          </span>{" "}
                          to{" "}
                          <span className="font-semibold text-gray-700">
                            {Math.min(currentTicketPage * ticketPageSize, totalTicketsCount)}
                          </span>{" "}
                          of{" "}
                          <span className="font-semibold text-gray-700">
                            {totalTicketsCount}
                          </span>{" "}
                          tickets
                        </p>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentTicketPage <= 1}
                            onClick={() => setTicketPage((p) => Math.max(1, p - 1))}
                            className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                          >
                            <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                            Previous
                          </Button>

                          <div className="flex items-center px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md">
                            <span>
                              Page {currentTicketPage} of {totalTicketPages}
                            </span>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentTicketPage >= totalTicketPages}
                            onClick={() => setTicketPage((p) => Math.min(totalTicketPages, p + 1))}
                            className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                          >
                            Next
                            <ChevronRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Ticket View Modal */}
            {ticketViewOpen && selectedTicketView && (() => {
              const ticketId = resolveTicketId(selectedTicketView);
              const currentStatus = normalizeTicketStatus(selectedTicketView?.status);
              const currentPriority = normalizeTicketPriority(selectedTicketView?.priority);
              const comments = ticketId ? ticketCommentsById[ticketId] || [] : [];
              const isAssigned = isTicketAssignedToEmployee(selectedTicketView, employee);

              return (
                <div className="fixed inset-0 z-[2600] flex items-center justify-center bg-black/50 p-4">
                  <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                    <div className="flex items-start justify-between border-b px-6 py-5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-gray-500">
                            {selectedTicketView?.ticket_number || selectedTicketView?.ticket_no || (ticketId ? `#${ticketId}` : "Ticket")}
                          </span>
                          {isAssigned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 border border-indigo-200">
                              <Tag className="h-3 w-3" />
                              Assigned to you
                            </span>
                          )}
                          <Badge variant="outline" className={ticketStatusClass(currentStatus)}>
                            {ticketStatusLabel(currentStatus)}
                          </Badge>
                          <Badge variant="outline" className={ticketPriorityClass(currentPriority)}>
                            {currentPriority}
                          </Badge>
                          {selectedTicketView?.project?.name ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                              <Briefcase className="h-3 w-3" />
                              {selectedTicketView.project.name}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                              No Project
                            </span>
                          )}
                        </div>

                        <h2 className="mt-2 text-xl font-bold text-gray-900">
                          {cleanText(selectedTicketView?.title || selectedTicketView?.ticket_title || selectedTicketView?.subject || selectedTicketView?.Ticket_Title) || "Untitled ticket"}
                        </h2>

                        <p className="mt-1 text-xs text-gray-500">
                          Created {formatTicketDate(selectedTicketView?.created_at || selectedTicketView?.createdAt)}
                        </p>
                      </div>

                      <Button variant="ghost" size="icon" onClick={() => setTicketViewOpen(false)}>
                        <X className="h-5 w-5" />
                      </Button>
                    </div>

                    {/* Notice Banner if assigned */}
                    {isAssigned && (
                      <div className="bg-indigo-50 border-b border-indigo-100 px-6 py-2.5 flex items-center gap-2.5 text-xs text-indigo-900">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-[11px] font-bold">
                          ✓
                        </span>
                        <span>
                          <strong className="font-semibold">You are assigned to this issue.</strong> You can track progress, change its status in the sidebar, or discuss updates in the comments below.
                        </span>
                      </div>
                    )}

                    <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1fr_320px]">
                      <div className="space-y-6 p-6">
                        <div>
                          <h3 className="mb-2 text-sm font-semibold text-gray-900">Description</h3>
                          <div className="whitespace-pre-wrap rounded-lg border bg-gray-50 p-4 text-sm text-gray-700 leading-relaxed">
                            {cleanText(selectedTicketView?.description || selectedTicketView?.details) || "No description provided."}
                          </div>
                        </div>

                        <div>
                          <div className="mb-3 flex items-center justify-between">
                            <h3 className="flex items-center gap-2 text-sm font-semibold">
                              <MessageSquare className="h-4 w-4" />
                              Discussion & Activity
                            </h3>
                            <span className="text-xs text-gray-500">{comments.length} comments</span>
                          </div>

                          <div className="space-y-3">
                            {ticketCommentsLoadingById[ticketId || ""] ? (
                              <div className="py-8 text-center text-sm text-gray-500">Loading comments...</div>
                            ) : comments.length === 0 ? (
                              <div className="rounded-lg border border-dashed p-8 text-center text-sm text-gray-500">
                                No comments yet. Start the conversation below.
                              </div>
                            ) : (
                              comments.map((comment: any, index: number) => {

                                const commentId = String(
                                  comment?.id ?? `${ticketId}-${index}`
                                );

                                const canEdit =
                                  comment?.can_edit === true;

                                const canDelete =
                                  comment?.can_delete === true;

                                const isEditing =
                                  editingCommentById[commentId] === true;

                                const isMenuOpen =
                                  openCommentMenuById[commentId] === true;

                                const editingText =
                                  editingCommentTextById[commentId] ??
                                  comment?.text ??
                                  "";

                                return (
                                  <div
                                    key={commentId}
                                    className="rounded-lg border bg-white p-4"
                                  >
                                    {/* COMMENT HEADER */}
                                    <div className="flex items-center justify-between gap-3">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-gray-800">
                                          {cleanText(comment?.author_name) ||
                                            cleanText(comment?.author) ||
                                            "Unknown"}
                                        </span>

                                        <span className="text-xs text-gray-400">
                                          commented
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        <span className="text-[11px] text-gray-400">
                                          {formatTicketDate(
                                            comment?.created_at ||
                                            comment?.createdAt
                                          )}
                                        </span>

                                        {/* THREE DOT MENU */}
                                        {(canEdit || canDelete) && (
                                          <div className="relative">
                                            <button
                                              type="button"
                                              onClick={(event) => {
                                                event.stopPropagation();

                                                setOpenCommentMenuById(
                                                  (prev) => ({
                                                    ...prev,
                                                    [commentId]:
                                                      !prev[commentId],
                                                  })
                                                );
                                              }}
                                              className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                                              title="More actions"
                                            >
                                              <MoreVertical className="h-4 w-4" />
                                            </button>

                                            {isMenuOpen && (
                                              <div className="absolute right-0 top-full z-50 mt-1 min-w-[150px] overflow-hidden rounded-lg border bg-white shadow-lg">

                                                {/* EDIT */}
                                                {canEdit && (
                                                  <button
                                                    type="button"
                                                    onClick={(event) => {
                                                      event.stopPropagation();

                                                      setEditingCommentById(
                                                        (prev) => ({
                                                          ...prev,
                                                          [commentId]: true,
                                                        })
                                                      );

                                                      setEditingCommentTextById(
                                                        (prev) => ({
                                                          ...prev,
                                                          [commentId]:
                                                            comment?.text ||
                                                            "",
                                                        })
                                                      );

                                                      setOpenCommentMenuById(
                                                        (prev) => ({
                                                          ...prev,
                                                          [commentId]: false,
                                                        })
                                                      );
                                                    }}
                                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50"
                                                  >
                                                    <Pencil className="h-4 w-4 text-gray-500" />
                                                    Edit
                                                  </button>
                                                )}

                                                {/* DELETE */}
                                                {canDelete && (
                                                  <button
                                                    type="button"
                                                    onClick={(event) => {
                                                      event.stopPropagation();

                                                      void deleteTicketComment(
                                                        ticketId,
                                                        comment.id
                                                      );
                                                    }}
                                                    className="flex w-full items-center gap-2 border-t px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                                  >
                                                    <Trash2 className="h-4 w-4" />
                                                    Delete
                                                  </button>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* COMMENT BODY / EDIT MODE */}
                                    {isEditing ? (
                                      <div className="mt-3 space-y-2">
                                        <Textarea
                                          value={editingText}
                                          onChange={(event) =>
                                            setEditingCommentTextById(
                                              (prev) => ({
                                                ...prev,
                                                [commentId]:
                                                  event.target.value,
                                              })
                                            )
                                          }
                                          rows={4}
                                          disabled={
                                            commentUpdateSavingById[
                                            commentId
                                            ] === true
                                          }
                                        />

                                        <div className="flex justify-end gap-2">
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={
                                              commentUpdateSavingById[
                                              commentId
                                              ] === true
                                            }
                                            onClick={() => {
                                              setEditingCommentById(
                                                (prev) => ({
                                                  ...prev,
                                                  [commentId]: false,
                                                })
                                              );

                                              setEditingCommentTextById(
                                                (prev) => ({
                                                  ...prev,
                                                  [commentId]: "",
                                                })
                                              );
                                            }}
                                          >
                                            Cancel
                                          </Button>

                                          <Button
                                            type="button"
                                            size="sm"
                                            disabled={
                                              commentUpdateSavingById[
                                              commentId
                                              ] === true ||
                                              !editingText.trim()
                                            }
                                            onClick={() => {
                                              void updateTicketComment(
                                                ticketId,
                                                comment.id,
                                                editingText
                                              );
                                            }}
                                          >
                                            {commentUpdateSavingById[
                                              commentId
                                            ]
                                              ? "Saving..."
                                              : "Save"}
                                          </Button>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="mt-2 space-y-2">
                                        {comment?.text && (
                                          <p className="whitespace-pre-wrap text-sm text-gray-700">
                                            {comment?.text}
                                          </p>
                                        )}

                                        {/* COMMENT ATTACHMENTS */}
                                        {Array.isArray(comment?.attachments) &&
                                          comment.attachments.length > 0 && (
                                            <div className="pt-1">
                                              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                                                Attachments ({comment.attachments.length})
                                              </div>
                                              <div className="flex flex-wrap gap-2">
                                                {comment.attachments.map(
                                                  (attachment: any, attIdx: number) => {
                                                    const rawUrl =
                                                      attachment.file_url ||
                                                      attachment.url ||
                                                      attachment.file ||
                                                      "";
                                                    const fileUrl = resolveAttachmentUrl(rawUrl);
                                                    const fileName =
                                                      attachment.file_name ||
                                                      `Attachment ${attIdx + 1}`;
                                                    const isImage =
                                                      /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(
                                                        fileName
                                                      ) || /image\//i.test(fileUrl);

                                                    return (
                                                      <div
                                                        key={`${attachment.id ?? attIdx}-${fileName}`}
                                                        className="overflow-hidden rounded border border-gray-200 bg-gray-50 text-xs"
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
                                                            <div className="flex items-center justify-between gap-1 p-1 bg-white border-t border-gray-200 text-[11px]">
                                                              <span
                                                                className="max-w-[70px] truncate font-medium text-gray-700"
                                                                title={fileName}
                                                              >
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
                                                          <div className="inline-flex max-w-full items-center gap-1.5 px-2.5 py-1.5 text-gray-700 bg-white">
                                                            <FileText className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                                                            <a
                                                              href={fileUrl || "#"}
                                                              target={fileUrl ? "_blank" : undefined}
                                                              rel="noreferrer"
                                                              className="truncate hover:text-blue-700 font-medium max-w-[130px]"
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
                                                                className="text-gray-400 hover:text-blue-600 ml-1"
                                                                title="Download"
                                                              >
                                                                <Download className="h-3.5 w-3.5" />
                                                              </a>
                                                            )}
                                                          </div>
                                                        )}
                                                      </div>
                                                    );
                                                  }
                                                )}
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

                          <div className="mt-4">
                            <Textarea
                              value={ticketCommentDraftById[ticketId || ""] || ""}
                              onChange={(event) =>
                                setTicketCommentDraftById((prev) => ({
                                  ...prev,
                                  [ticketId || ""]: event.target.value,
                                }))
                              }
                              placeholder="Leave a comment or progress update..."
                              rows={4}
                            />

                            {/* Attached files preview chips */}
                            {ticketId && (ticketCommentFilesById[ticketId] || []).length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-2">
                                {(ticketCommentFilesById[ticketId] || []).map((file, fIdx) => (
                                  <div
                                    key={`${file.name}-${fIdx}`}
                                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs text-blue-700 font-medium"
                                  >
                                    <Paperclip className="h-3 w-3" />
                                    <span className="max-w-[150px] truncate">{file.name}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTicketCommentFilesById((prev) => ({
                                          ...prev,
                                          [ticketId]: (prev[ticketId] || []).filter((_, i) => i !== fIdx),
                                        }))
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

                            <div className="mt-2 flex items-center justify-between">
                              <div>
                                <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 shadow-sm">
                                  <Paperclip className="h-3.5 w-3.5 text-gray-500" />
                                  <span>Attach Files</span>
                                  <input
                                    type="file"
                                    multiple
                                    className="hidden"
                                    onChange={(event) => {
                                      if (!ticketId || !event.target.files) return;
                                      const newFiles = Array.from(event.target.files);
                                      setTicketCommentFilesById((prev) => ({
                                        ...prev,
                                        [ticketId]: [...(prev[ticketId] || []), ...newFiles],
                                      }));
                                      event.target.value = "";
                                    }}
                                  />
                                </label>
                              </div>

                              <Button
                                size="sm"
                                onClick={() => {
                                  if (!ticketId) return;
                                  void postTicketComment(ticketId, ticketCommentDraftById[ticketId] || "");
                                }}
                                disabled={
                                  ticketCommentSavingById[ticketId || ""] ||
                                  (!(ticketCommentDraftById[ticketId || ""] || "").trim() &&
                                    (ticketCommentFilesById[ticketId || ""] || []).length === 0)
                                }
                              >
                                {ticketCommentSavingById[ticketId || ""] ? "Posting..." : "Comment"}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="border-l bg-gray-50 p-5">
                        <div className="space-y-5">
                          <div>
                            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">Status</label>
                            <select
                              value={currentStatus}
                              onChange={async (event) => {
                                const nextStatus = event.target.value as "open" | "in_progress" | "resolved" | "closed";
                                if (ticketId) {
                                  await patchEmployeeTicket(selectedTicketView, { status: nextStatus });
                                }
                              }}
                              className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm font-medium"
                            >
                              <option value="open">Open</option>
                              <option value="in_progress">In Progress</option>
                              <option value="resolved">Resolved</option>
                              <option value="closed">Closed</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">Priority</label>
                            <select
                              value={currentPriority}
                              onChange={async (event) => {
                                const nextPriority = event.target.value as "low" | "medium" | "high" | "urgent";
                                if (ticketId) {
                                  await patchEmployeeTicket(selectedTicketView, { priority: nextPriority });
                                }
                              }}
                              className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm font-medium"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                              <option value="urgent">Urgent</option>
                            </select>
                          </div>

                          <div>
                            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                              Project / Mode
                            </label>
                            <div className="rounded-lg border bg-white p-3">
                              {selectedTicketView?.project?.name ? (
                                <div>
                                  <p className="text-sm font-semibold text-indigo-700 flex items-center gap-1.5">
                                    <Briefcase className="h-4 w-4 text-indigo-600 shrink-0" />
                                    <span>{selectedTicketView.project.name}</span>
                                  </p>
                                  <p className="text-xs text-gray-500 mt-0.5">Project Ticket</p>
                                </div>
                              ) : (
                                <div>
                                  <p className="text-sm font-medium text-gray-700">No Project</p>
                                  <p className="text-xs text-gray-400 mt-0.5">Direct Employee Ticket</p>
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">Creator / Author</label>
                            <div className="rounded-lg border bg-white p-3">
                              <p className="text-sm font-medium">{getTicketOpenerLabel(selectedTicketView, employee)}</p>
                              <p className="text-xs text-gray-400">Reporter</p>
                            </div>
                          </div>

                          {/* Multi-assignee support */}
                          {Array.isArray(selectedTicketView?.assignees) && selectedTicketView.assignees.length > 0 ? (
                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                                Assignees ({selectedTicketView.assignees.length})
                              </label>
                              <div className="space-y-1.5">
                                {selectedTicketView.assignees.map((a: any, idx: number) => {
                                  const aName = typeof a === "object" ? a.name || a.username || a.employee_id : String(a);
                                  const aId = typeof a === "object" ? toScalarId(a.id || a.employee_id) : String(a);
                                  const myId = toScalarId(employee?.id);
                                  const myCode = toScalarId(employee?.employee_id);
                                  const isMe = (myId && aId === myId) || (myCode && aId === myCode);
                                  return (
                                    <div key={idx} className="flex items-center justify-between rounded-lg border bg-white p-2.5 text-xs">
                                      <span className="font-medium text-gray-800 flex items-center gap-1.5">
                                        <Users className="h-3.5 w-3.5 text-gray-400" />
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
                            </div>
                          ) : (selectedTicketView?.assigned_to_name || selectedTicketView?.assigned_to) ? (
                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">Assigned To</label>
                              <div className="rounded-lg border bg-white p-3">
                                <p className="text-sm font-medium">
                                  {cleanText(selectedTicketView?.assigned_to_name) || cleanText(selectedTicketView?.assigned_to?.name) || "Unassigned"}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">Assigned To</label>
                              <div className="rounded-lg border border-dashed bg-white p-3 text-xs text-gray-400">
                                Unassigned
                              </div>
                            </div>
                          )}

                          {selectedTicketView?.assigned_at ? (
                            <div className="rounded-lg border bg-white p-3">
                              <p className="text-xs text-gray-500">Assigned At</p>
                              <p className="mt-1 text-sm font-medium">{formatTicketDate(selectedTicketView.assigned_at)}</p>
                            </div>
                          ) : null}

                          {selectedTicketView?.assignment_history?.length ? (
                            <div>
                              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">Assignment History</label>
                              <div className="space-y-2">
                                {selectedTicketView.assignment_history.map((history: any, index: number) => (
                                  <div key={history?.id ?? `${history?.to_employee ?? "history"}-${index}`} className="rounded-lg border bg-white p-3 text-xs">
                                    <div className="font-medium">{history?.to_employee ? `Assigned to ${history.to_employee}` : "Unassigned"}</div>
                                    {history?.reason ? <p className="mt-1 text-gray-500">{history.reason}</p> : null}
                                    {history?.at ? <p className="mt-1 text-gray-400">{formatTicketDate(history.at)}</p> : null}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}

                          <div>
                            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">Quick Status Actions</label>
                            <div className="grid grid-cols-2 gap-2">
                              <Button size="sm" variant="outline" onClick={() => { if (ticketId) void patchEmployeeTicket(selectedTicketView, { status: "in_progress" }); }}>
                                Start
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => { if (ticketId) void patchEmployeeTicket(selectedTicketView, { status: "resolved" }); }}>
                                Resolve
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => { if (ticketId) void patchEmployeeTicket(selectedTicketView, { status: "closed" }); }}>
                                Close
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => { if (ticketId) void patchEmployeeTicket(selectedTicketView, { status: "open" }); }}>
                                Reopen
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </TabsContent>

          {/* Projects Tab */}
          <TabsContent value="projects" className="space-y-6">
            <Card className="border-gray-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-gray-100 bg-white px-5 py-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <CardTitle className="text-base font-bold text-gray-900">Linked Private Projects</CardTitle>
                    <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700 font-semibold text-xs px-2.5 py-0.5">
                      {employeeProjects.length} {employeeProjects.length === 1 ? "Project" : "Projects"}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Click any project to view its full details, team members, deliverables, and project tickets in a dedicated page.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs font-medium"
                  disabled={!employee}
                  onClick={async () => {
                    if (!employee) return;
                    setProjectsLoading(true);
                    try {
                      const listRes = await fetch(`${API_URL}/api/private-projects/`, {
                        headers: getAuthHeader(),
                      });
                      if (listRes.ok) {
                        const listData = await listRes.json();
                        const pList = Array.isArray(listData) ? listData : listData.results || [];
                        setEmployeeProjects(pList);
                        setProjectPage(1);
                      }
                    } catch { }
                  }}
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Refresh
                </Button>
              </CardHeader>

              <CardContent className="p-0">
                {employeeProjects.length === 0 ? (
                  <div className="text-center py-12 text-sm text-gray-500">
                    <Briefcase className="mx-auto h-10 w-10 text-gray-300 mb-2" />
                    No private projects linked to your account.
                  </div>
                ) : (() => {
                  const totalProjectsCount = employeeProjects.length;
                  const totalProjectPages = Math.max(1, Math.ceil(totalProjectsCount / projectPageSize));
                  const currentProjectPage = Math.min(Math.max(1, projectPage), totalProjectPages);
                  const paginatedProjects = employeeProjects.slice(
                    (currentProjectPage - 1) * projectPageSize,
                    currentProjectPage * projectPageSize
                  );

                  return (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                              <th className="px-5 py-3">Project Name & ID</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3">Timeline</th>
                              <th className="px-4 py-3">Tickets</th>
                              <th className="px-4 py-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {paginatedProjects.map((proj: any) => {
                              const pId = String(proj.id);
                              const pName = proj.project_name || proj.title || proj.name || `Project #${pId}`;
                              const pStatus = String(proj.status || "ongoing").toLowerCase();
                              const pTickets = Array.isArray(proj.tickets) ? proj.tickets : [];
                              const myTicketsCount = pTickets.filter((t: any) => isTicketAssignedToEmployee(t, employee)).length;
                              const displayTicketCount = myTicketsCount > 0 ? myTicketsCount : pTickets.length;

                              const statusBadgeClass =
                                pStatus === "ongoing" || pStatus === "active"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : pStatus === "completed"
                                    ? "border-blue-200 bg-blue-50 text-blue-700"
                                    : "border-amber-200 bg-amber-50 text-amber-700";

                              return (
                                <tr
                                  key={pId}
                                  className="transition-colors hover:bg-blue-50/50 cursor-pointer group"
                                  onClick={() => router.push(`/employee/private-projects/${pId}`)}
                                >
                                  <td className="px-5 py-3.5">
                                    <div className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors flex items-center gap-2">
                                      <span>{pName}</span>
                                      <span className="font-mono text-[11px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">#{pId}</span>
                                    </div>
                                    {(proj.shortDescription || proj.description) && (
                                      <div className="text-xs text-gray-500 line-clamp-1 mt-0.5 max-w-[380px]">
                                        {proj.shortDescription || proj.description}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${statusBadgeClass}`}>
                                      {pStatus}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3.5 text-xs text-gray-600">
                                    {proj.timeline || (proj.start_date ? `${proj.start_date} → ${proj.end_date || ""}` : "Ongoing")}
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <span className="inline-flex items-center gap-1 rounded-md border border-indigo-100 bg-indigo-50/70 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                      <Ticket className="h-3 w-3 inline" />
                                      {displayTicketCount} {displayTicketCount === 1 ? "ticket" : "tickets"}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3.5 text-right">
                                    <Button
                                      size="sm"
                                      className="h-8 px-3 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        router.push(`/employee/private-projects/${pId}`);
                                      }}
                                    >
                                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                                      View Project
                                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Project Pagination Footer */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-gray-100 bg-gray-50/50">
                        <p className="text-xs text-gray-500">
                          Showing{" "}
                          <span className="font-semibold text-gray-700">
                            {totalProjectsCount === 0 ? 0 : (currentProjectPage - 1) * projectPageSize + 1}
                          </span>{" "}
                          to{" "}
                          <span className="font-semibold text-gray-700">
                            {Math.min(currentProjectPage * projectPageSize, totalProjectsCount)}
                          </span>{" "}
                          of{" "}
                          <span className="font-semibold text-gray-700">
                            {totalProjectsCount}
                          </span>{" "}
                          projects
                        </p>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentProjectPage <= 1}
                            onClick={() => setProjectPage((p) => Math.max(1, p - 1))}
                            className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                          >
                            <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                            Previous
                          </Button>

                          <div className="flex items-center px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md">
                            <span>
                              Page {currentProjectPage} of {totalProjectPages}
                            </span>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentProjectPage >= totalProjectPages}
                            onClick={() => setProjectPage((p) => Math.min(totalProjectPages, p + 1))}
                            className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                          >
                            Next
                            <ChevronRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Daily Report Tab */}
          <TabsContent value="daily-reports" className="space-y-6">
            {/* Top Section: Daily Report Submission Form */}
            <Card className="bg-white border-gray-100 shadow-sm">
              <CardHeader className="pb-3 border-b">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-semibold text-gray-800 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      Submit Daily Report
                    </CardTitle>
                    <p className="text-xs text-gray-500 mt-1">
                      Submit your daily work update, progress, pending blockers, and mention any related tickets.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={fetchDailyReports}
                    disabled={isDailyReportsLoading}
                    className="h-8 text-xs font-medium self-start sm:self-auto"
                  >
                    <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isDailyReportsLoading ? "animate-spin" : ""}`} />
                    Refresh History
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleDailyReportSubmit} className="space-y-5">
                  {/* Status alerts */}
                  {reportSubmitSuccess && (
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 text-xs">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{reportSubmitSuccess}</span>
                    </div>
                  )}

                  {reportSubmitError && (
                    <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-start gap-2 text-xs">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Submission Error: </span>
                        <span>{reportSubmitError}</span>
                      </div>
                    </div>
                  )}

                  {/* Report Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="report-date" className="text-xs font-semibold text-gray-700">
                        Report Date <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="report-date"
                        type="date"
                        value={reportDate}
                        onChange={(e) => setReportDate(e.target.value)}
                        className="mt-1.5 text-xs"
                        required
                      />
                    </div>
                  </div>

                  {/* Work Update fields */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Work Completed */}
                    <div className="space-y-1.5">
                      <Label htmlFor="work-completed" className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        Work Completed
                      </Label>
                      <Textarea
                        id="work-completed"
                        placeholder="Detail the tasks, commits, or features finished today..."
                        value={workCompleted}
                        onChange={(e) => setWorkCompleted(e.target.value)}
                        rows={5}
                        className="text-xs leading-relaxed border-gray-200 focus-visible:ring-emerald-500"
                      />
                    </div>

                    {/* Work In Progress */}
                    <div className="space-y-1.5">
                      <Label htmlFor="work-in-progress" className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Work In Progress
                      </Label>
                      <Textarea
                        id="work-in-progress"
                        placeholder="Tasks currently underway or partially complete..."
                        value={workInProgress}
                        onChange={(e) => setWorkInProgress(e.target.value)}
                        rows={5}
                        className="text-xs leading-relaxed border-gray-200 focus-visible:ring-amber-500"
                      />
                    </div>


                  </div>

                  {/* Mention Existing Ticket IDs */}
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    <Label htmlFor="ticket-mentions" className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-indigo-600" />
                      Mention Existing Ticket IDs (Optional)
                    </Label>
                    <p className="text-[11px] text-gray-500">
                      Enter existing ticket IDs or numbers separated by commas (e.g., <code className="bg-gray-100 px-1 py-0.5 rounded font-mono text-gray-700">TCK-2026-000001, 15</code>).
                      No new tickets will be created. Valid tickets will be linked automatically.
                    </p>
                    <Input
                      id="ticket-mentions"
                      placeholder="e.g. TCK-2026-000001, 15"
                      value={ticketMentions}
                      onChange={(e) => setTicketMentions(e.target.value)}
                      className="text-xs font-mono"
                    />

                    {/* Quick-add suggestions from employee's assigned tickets if available */}
                    {safeEmployeeTickets.length > 0 && (
                      <div className="pt-1.5">
                        <span className="text-[11px] text-gray-400 mr-2">Click to mention active ticket:</span>
                        <div className="inline-flex flex-wrap gap-1.5 align-middle mt-1">
                          {safeEmployeeTickets.slice(0, 6).map((ticketItem: any) => {
                            const tNum = ticketItem.ticket_number || `#${ticketItem.id}`;
                            const isIncluded = ticketMentions.includes(String(ticketItem.ticket_number || ticketItem.id));
                            return (
                              <button
                                key={ticketItem.id}
                                type="button"
                                onClick={() => {
                                  const mentionVal = ticketItem.ticket_number || String(ticketItem.id);
                                  if (!ticketMentions.trim()) {
                                    setTicketMentions(mentionVal);
                                  } else if (!isIncluded) {
                                    setTicketMentions((prev) => `${prev.trim()}, ${mentionVal}`);
                                  }
                                }}
                                className={`text-[11px] px-2 py-0.5 rounded-md border font-mono transition-colors ${isIncluded
                                  ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                                  : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                                  }`}
                              >
                                + {tNum}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      disabled={isReportSubmitting}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-5 h-9"
                    >
                      {isReportSubmitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />
                          Submitting Report...
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5 mr-2" />
                          Submit Daily Report
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Bottom Section: My Daily Report History */}
            <Card className="bg-white border-gray-100 shadow-sm">
              <CardHeader className="pb-3 border-b">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-semibold text-gray-800 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-indigo-600" />
                      My Daily Report History
                    </CardTitle>
                    <p className="text-xs text-gray-500 mt-1">
                      View your previously submitted daily reports grouped by month and day.
                    </p>
                  </div>
                  {dailyReports.length > 0 && (
                    <Badge variant="outline" className="text-xs font-medium self-start sm:self-auto border-indigo-200 bg-indigo-50 text-indigo-700">
                      Total Reports: {dailyReports.length}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {isDailyReportsLoading && dailyReports.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                    <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
                    <p className="text-sm">Loading daily report history...</p>
                  </div>
                ) : dailyReportsError ? (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <AlertCircle className="w-4 h-4 text-red-600" />
                      <span>Failed to load daily reports</span>
                    </div>
                    <p className="text-xs text-red-600">{dailyReportsError}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={fetchDailyReports}
                      className="mt-2 text-xs border-red-300 text-red-700 hover:bg-red-100"
                    >
                      Retry
                    </Button>
                  </div>
                ) : dailyReports.length === 0 ? (
                  <div className="text-center py-16 bg-gray-50/70 rounded-xl border border-dashed border-gray-200">
                    <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-gray-700">No Daily Reports Submitted Yet</p>
                    <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
                      Fill out the form above to submit your first daily work report.
                    </p>
                  </div>
                ) : employeeSelectedReportDate ? (
                  /* DEDICATED DATE-DETAILS VIEW */
                  <div className="space-y-6">
                    {/* Top navigation bar: Back button + Date badges */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEmployeeSelectedReportDate(null)}
                        className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-2 font-medium w-fit -ml-2"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back to {formatReportMonthLabel(activeEmployeeReportMonth)} dates</span>
                      </Button>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs font-mono border-slate-200 bg-slate-50 text-slate-700">
                          {employeeSelectedReportDate}
                        </Badge>
                        <Badge variant="outline" className="text-xs font-medium border-indigo-200 bg-indigo-50 text-indigo-700">
                          {reportsOnSelectedEmployeeDate.length} {reportsOnSelectedEmployeeDate.length === 1 ? "report submitted" : "reports submitted"}
                        </Badge>
                      </div>
                    </div>

                    {/* Date Title Header */}
                    <div>
                      <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-indigo-600" />
                        <span>{formatReportDayLabel(employeeSelectedReportDate)}</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Reviewing your daily work {reportsOnSelectedEmployeeDate.length === 1 ? "report" : "reports"} submitted on this date.
                      </p>
                    </div>

                    {/* List of Report Cards for this date - Minimal SaaS Layout */}
                    <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
                      {reportsOnSelectedEmployeeDate.map((report: any, idx: number) => (
                        <div
                          key={report.id || idx}
                          className="p-6 space-y-5"
                        >
                          {/* Header: Employee view includes report date, submission time */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                Report #{idx + 1}
                              </span>
                              {report.id && (
                                <span className="text-xs font-mono text-slate-400">
                                  #{report.id}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-500">
                              <span className="font-mono text-slate-600">{report.date}</span>
                              {report.created_at && (
                                <div className="flex items-center gap-1.5 text-slate-500">
                                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                                  <span>
                                    Submitted: {new Date(report.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Work Completed */}
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>Work Completed</span>
                            </div>
                            <p className="text-sm text-slate-700 whitespace-pre-wrap pl-6 leading-relaxed">
                              {report.work_completed ? (
                                report.work_completed
                              ) : (
                                <span className="text-slate-400 italic">None reported</span>
                              )}
                            </p>
                          </div>

                          {/* Work in Progress */}
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                              <span>Work In Progress</span>
                            </div>
                            <p className="text-sm text-slate-700 whitespace-pre-wrap pl-6 leading-relaxed">
                              {report.work_in_progress ? (
                                report.work_in_progress
                              ) : (
                                <span className="text-slate-400 italic">None reported</span>
                              )}
                            </p>
                          </div>

                          {/* Mentioned Tickets */}
                          {report.tickets && report.tickets.length > 0 && (
                            <div className="pt-2 pl-6 space-y-2">
                              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                <Tag className="w-3.5 h-3.5 text-slate-400" />
                                <span>Mentioned Tickets ({report.tickets.length})</span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {report.tickets.map((t: any) => (
                                  <Link
                                    key={t.id}
                                    href={`/employee/tickets/${t.id}?from=/employee/dashboard?tab=daily-reports`}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                    title={t.title || "Ticket Detail"}
                                  >
                                    <span className="font-mono font-semibold text-slate-900">
                                      {t.ticket_number || `#${t.id}`}
                                    </span>
                                    {t.title && (
                                      <span className="text-slate-600 font-normal max-w-[200px] truncate">
                                        - {t.title}
                                      </span>
                                    )}
                                    {t.status && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 uppercase font-medium">
                                        {t.status}
                                      </span>
                                    )}
                                    <ExternalLink className="w-3 h-3 text-slate-400 ml-0.5" />
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* REPORTING DATES LIST VIEW */
                  <>
                    {/* Month selector tabs */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Select Month
                      </label>
                      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                        {employeeReportsByMonth.sortedMonths.map((mKey) => {
                          const isCurrent = mKey === activeEmployeeReportMonth;
                          const count = employeeReportsByMonth.map.get(mKey)?.length || 0;
                          return (
                            <button
                              key={mKey}
                              type="button"
                              onClick={() => {
                                setReportSelectedMonth(mKey);
                                setEmployeeSelectedReportDate(null);
                                setEmployeeDateSearch("");
                              }}
                              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex items-center gap-2 ${isCurrent
                                ? "bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-600 ring-offset-1"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                              <span>{formatReportMonthLabel(mKey)}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${isCurrent ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                                  }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Search field and reporting dates list */}
                    <div className="space-y-3 pt-2">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-800">
                            {formatReportMonthLabel(activeEmployeeReportMonth)} Reporting Dates
                          </h3>
                          <p className="text-xs text-slate-500">
                            Select a date to view full work reports.
                          </p>
                        </div>
                        {/* Search field to filter reporting dates within selected month */}
                        <div className="relative w-full sm:w-72">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <Input
                            type="text"
                            value={employeeDateSearch}
                            onChange={(e) => setEmployeeDateSearch(e.target.value)}
                            placeholder="Filter dates (e.g. 2026-10-10, Mon)..."
                            className="h-9 pl-9 pr-8 text-xs bg-white border-slate-200 focus:border-indigo-500 rounded-lg shadow-2xs"
                          />
                          {employeeDateSearch && (
                            <button
                              type="button"
                              onClick={() => setEmployeeDateSearch("")}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* List of dates */}
                      {filteredEmployeeDates.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
                          <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-semibold text-slate-700">
                            {employeeDateSearch ? "No reporting dates match your filter" : "No reports found for this month"}
                          </p>
                          {employeeDateSearch && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setEmployeeDateSearch("")}
                              className="mt-3 text-xs h-7 border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              Clear Filter
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {filteredEmployeeDates.map((dStr) => {
                            const reportsForDate = datesInActiveEmployeeMonth.map.get(dStr) || [];
                            const count = reportsForDate.length;
                            return (
                              <button
                                key={dStr}
                                type="button"
                                onClick={() => setEmployeeSelectedReportDate(dStr)}
                                className="w-full text-left rounded-xl border border-slate-200 bg-white p-3.5 hover:bg-indigo-50/40 hover:border-indigo-300 transition-all flex items-center justify-between group shadow-2xs cursor-pointer"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100 transition-colors">
                                    <Calendar className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <div className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors">
                                      {formatReportDayLabel(dStr)}
                                    </div>
                                    <div className="text-xs font-mono text-slate-400">
                                      {dStr}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-800 transition-colors">
                                    {count} {count === 1 ? "report submitted" : "reports submitted"}
                                  </span>
                                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Summary Tab - hidden for now */}
          {false && (<TabsContent value="summary">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Leave Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b">
                      <span className="text-gray-600">Total Leaves Available</span>
                      {/* <span className="font-bold text-lg">20</span> */}
                      <span className="font-bold text-lg">{stats.leaves_remaining + stats.total_leaves_taken}</span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b">
                      <span className="text-gray-600">Approved Leaves</span>
                      <span className="font-bold text-lg text-green-600">
                        {stats.total_leaves_taken}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b">
                      <span className="text-gray-600">Pending Requests</span>
                      <span className="font-bold text-lg text-yellow-600">
                        {leaveRequests.filter((l) => l.status === "pending").length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Leaves Balance</span>
                      <span className="font-bold text-lg text-blue-600">
                        {stats.leaves_remaining}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Overtime Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b">
                      <span className="text-gray-600">Total Requests</span>
                      <span className="font-bold text-lg">{overtimeRequests.length}</span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b">
                      <span className="text-gray-600">Approved Hours</span>
                      <span className="font-bold text-lg text-green-600">
                        {stats.approved_overtime_hours}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b">
                      <span className="text-gray-600">Pending Hours</span>
                      <span className="font-bold text-lg text-yellow-600">
                        {overtimeRequests
                          .filter((o) => o.status === "pending")
                          .reduce((sum, o) => sum + (parseInt(String(o.hours)) || 0), 0)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Rejected</span>
                      <span className="font-bold text-lg text-red-600">
                        {overtimeRequests.filter((o) => o.status === "rejected").length}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}





