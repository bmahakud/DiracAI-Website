"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { API_URL } from "@/lib/config";
import useAuth from "@/hooks/useAuth";

import {
  Users,
  Briefcase,
  Plus,
  Edit,
  Trash2,
  Search,
  X,
  Save,
  Check,
  Calendar,
  MapPin,
  Eye,
  EyeOff,
  FileText,
  CheckCircle,
  AlertCircle,
  Clock,
  ChevronRight,
  ArrowLeft,
  RefreshCw,
  Loader2,
  Ticket,
  Mail,
  Phone,
  GraduationCap,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Lock,
  User,
  Upload,
  Download,
  Tag,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface Employee {
  id: string;
  login_id?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
  private_project?: any;
  private_project_id?: string | number | null;
  private_project_title?: string;
  employee_id: string;
  name: string;
  designation: string;
  department?: string;
  profile_pic: string | File | null;
  location: string;
  employment_type: string;
  qualification: string;
  documents: string | File | null;
  joining_documents: string | File | null;
  documents_submitted_to_admin: string | File | null;
  status: "active" | "inactive" | "on_leave";
  linkedin_url?: string;
  created_at: string;
  updated_at: string;
}

export type EmployeeForm = Omit<Employee, "profile_pic" | "documents"> & {
  profile_pic: string | File | null;
  documents: string | File | null;
  joining_documents: string | File | null;
  documents_submitted_to_admin: string | File | null;
  password?: string;
};

export interface LeaveRequest {
  id: number;
  employee: number;
  employee_name?: string;
  leave_type: 'sick' | 'casual' | 'earned' | 'other';
  start_date: string;
  end_date: string;
  days_count?: number;
  total_days?: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  documents?: string;
  created_at: string;
}

export interface OvertimeRequest {
  id: number;
  employee: number;
  employee_name?: string;
  date: string;
  hours: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  work_description_1?: string;
  work_description_2?: string;
  rejection_reason?: string;
  extra_pay?: number;
  extra_pay_per_hour?: number;
  created_at: string;
}

export interface EmployeeDocument {
  id: number;
  employee: number;
  employee_name?: string;
  title: string;
  file: string;
  uploaded_at: string;
  description?: string;
  document_type?: string;
  status?: 'pending' | 'verified' | 'rejected';
  rejection_reason?: string;
}

export interface Project {
  id: string;
  title: string;
  shortDescription?: string;
  description?: string;
  image?: string;
  banner_image?: string;
  gallery?: string[];
  icon?: string;
  category?: string;
  technologies?: string[] | string;
  color?: string;
  stats?: Record<string, string>;
  details?: string;
  challenges?: string[] | string;
  outcomes?: string[] | string;
  timeline?: string;
  team?: string;
  client?: string;
  liveUrl?: string;
  videoUrl?: string;
  status?: "completed" | "ongoing" | "planned";
  featured?: boolean;
  testimonial?: any;
  testimonial_name?: string;
  testimonial_role?: string;
  testimonial_image?: string;
  testimonial_quote?: string;
  testimonial_rating?: number;
  sortOrder?: number;
  pdf_booklet?: any;
  assigned_employee_ids?: number[];
  assigned_employee_codes?: string[];
}

const cleanText = (value: unknown) => {
  if (typeof value === "string") return value.trim().replace(/^`+|`+$/g, "").trim();
  if (typeof value === "number") return String(value);
  return "";
};

const resolveMediaUrl = (value: unknown) => {
  const v = cleanText(value);
  if (!v) return "";
  if (v.startsWith("http://") || v.startsWith("https://")) return v;
  if (v.startsWith("/")) return `${API_URL}${v}`;
  return `${API_URL}/${v}`;
};

const withCacheBuster = (url: string, key: unknown) => {
  if (!url) return "";
  const k = cleanText(key);
  if (!k) return url;
  return url.includes("?") ? `${url}&v=${encodeURIComponent(k)}` : `${url}?v=${encodeURIComponent(k)}`;
};

const normalizeEmploymentTypeValue = (value: unknown) => {
  const raw = cleanText(value).toLowerCase();
  if (!raw) return "";
  if (raw === "full-time" || raw === "full time") return "full_time";
  if (raw === "part-time" || raw === "part time") return "part_time";
  return raw.replace(/-/g, "_").replace(/\s+/g, "_");
};

const getEmployeePrivateProjectId = (employee: any) => {
  const raw =
    employee?.private_project_id ??
    employee?.private_project?.id ??
    employee?.private_project;
  return raw === undefined || raw === null ? "" : String(raw);
};

const employeeDesignations = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "UI/UX Designer",
  "Product Manager",
  "Project Manager",
  "DevOps Engineer",
  "QA Engineer",
  "Data Scientist",
  "GIS Developer",
  "Mobile App Developer",
  "HR Manager",
  "Business Analyst",
  "Marketing Specialist",
  "Sales Executive",
  "Intern",
  "Consultant",
  "Other",
];

const EmployeeModal = ({
  isOpen,
  onClose,
  employee,
  onSave,
  isEdit = false,
  fullPage = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  employee: Partial<EmployeeForm>;
  onSave: (employee: Partial<EmployeeForm>) => void;
  isEdit?: boolean;
  fullPage?: boolean;
}) => {
  const [localEmployee, setLocalEmployee] = useState<Partial<EmployeeForm>>(() => ({
    login_id: "",
    email: "",
    phone: "",
    employee_id: "",
    name: "",
    designation: "",
    department: "",
    password: "", // admin can assign password
    profile_pic: null,
    location: "",
    employment_type: "",
    qualification: "",
    documents: null,
    status: "active",
    ...employee,
  }));

  // toggle visibility of the password field
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const loginId = typeof employee.login_id === "string" ? employee.login_id : "";
    const email =
      typeof employee.email === "string"
        ? employee.email
        : loginId.includes("@")
          ? loginId
          : "";
    const phone =
      typeof employee.phone === "string"
        ? employee.phone
        : loginId && !loginId.includes("@")
          ? loginId
          : "";

    setLocalEmployee({
      login_id: loginId || email || phone,
      email,
      phone,
      employee_id: "",
      name: "",
      designation: "",
      department: "",
      password: "",
      profile_pic: null,
      location: "",
      qualification: "",
      documents: null,
      status: "active",
      ...employee,
      employment_type: normalizeEmploymentTypeValue(employee.employment_type),
    });
  }, [employee]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(localEmployee);
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "profile_pic" | "documents"
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setLocalEmployee((prev) => ({
        ...prev,
        [field]: file,
      }));
    }
  };

  return (
  <div
    className={
      fullPage
        ? "w-full"
        : "fixed inset-0 bg-black/50 backdrop-blur-sm z-[2000] flex items-center justify-center p-4"
    }
  >
    <motion.div
      initial={fullPage ? { opacity: 0, y: 8 } : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={
        fullPage
          ? "w-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
          : "bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      }
    >
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {isEdit ? "Edit Employee" : "Add Employee"}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6 space-y-4">
          {/* Profile Picture */}
          <div className="flex flex-col items-center mb-4">
            <div className="relative w-24 h-24 mb-4">
              {localEmployee.profile_pic ? (
                <img
                  src={
                    localEmployee.profile_pic instanceof File
                      ? URL.createObjectURL(localEmployee.profile_pic)
                      : resolveMediaUrl(localEmployee.profile_pic) || "/default-avatar.png"
                  }
                  alt="Profile preview"
                  className="w-full h-full rounded-full object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center">
                  <User className="w-12 h-12 text-gray-400" />
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="profile-pic-upload" className="cursor-pointer">
                <Button variant="outline" size="sm" asChild>
                  <span>
                    <Upload className="w-4 h-4 mr-2" />
                    {localEmployee.profile_pic ? "Change Photo" : "Upload Photo"}
                  </span>
                </Button>
              </Label>
              <Input
                id="profile-pic-upload"
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, "profile_pic")}
                className="hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">Email</Label>
              <Input
                value={localEmployee.email || ""}
                onChange={(e) => {
                  const email = e.target.value;
                  setLocalEmployee({
                    ...localEmployee,
                    email,
                    login_id: email || localEmployee.phone || localEmployee.login_id,
                  });
                }}
                placeholder="name@company.com"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Phone *</Label>
              <Input
                value={localEmployee.phone || ""}
                onChange={(e) => {
                  const phone = e.target.value;
                  setLocalEmployee({
                    ...localEmployee,
                    phone,
                    login_id: localEmployee.email || phone || localEmployee.login_id,
                  });
                }}
                placeholder="9876543210"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Employee ID</Label>
              <Input
                value={localEmployee.employee_id || ""}
                onChange={(e) =>
                  setLocalEmployee({ ...localEmployee, employee_id: e.target.value })
                }
                placeholder="Auto-generated if left blank (e.g. DI10001)"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Full Name *</Label>
              <Input
                value={localEmployee.name || ""}
                onChange={(e) =>
                  setLocalEmployee({ ...localEmployee, name: e.target.value })
                }
                placeholder="John Doe"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Designation *</Label>
              <div>
                <input
                  list="designation-options"
                  value={localEmployee.designation || ""}
                  onChange={(e) =>
                    setLocalEmployee({ ...localEmployee, designation: e.target.value })
                  }
                  placeholder="Type or select designation"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                />
                <datalist id="designation-options">
                  {employeeDesignations.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Department</Label>
              <Input
                value={localEmployee.department || ""}
                onChange={(e) => setLocalEmployee({ ...localEmployee, department: e.target.value })}
                placeholder="Department"
                className="mt-1"
              />
            </div>

            {/* password input for admin to set/override */}
            <div>
              <Label className="text-sm font-medium">Password</Label>
              <div className="relative mt-1">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={localEmployee.password || ""}
                  onChange={(e) =>
                    setLocalEmployee({ ...localEmployee, password: e.target.value })
                  }
                  placeholder="Set employee password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Leave blank to keep unchanged when editing
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium">Location</Label>
              <Input
                value={localEmployee.location || ""}
                onChange={(e) =>
                  setLocalEmployee({ ...localEmployee, location: e.target.value })
                }
                placeholder="Bhubaneswar, India"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Employment Type</Label>
              <select
                value={localEmployee.employment_type || ""}
                onChange={(e) =>
                  setLocalEmployee({ ...localEmployee, employment_type: e.target.value })
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
              >
                <option value="">Select type</option>
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="intern">Intern</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div>
              <Label className="text-sm font-medium">Status</Label>
              <select
                value={localEmployee.status}
                onChange={(e) =>
                  setLocalEmployee({ ...localEmployee, status: e.target.value as "active" | "inactive" | "on_leave" })
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                  <option value="on_leave">On leave</option>
              </select>
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">Qualification</Label>
            <Textarea
              value={localEmployee.qualification || ""}
              onChange={(e) =>
                setLocalEmployee({ ...localEmployee, qualification: e.target.value })
              }
              placeholder="B.Tech in Computer Science, MBA, etc."
              rows={3}
              className="mt-1"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">LinkedIn URL</Label>
            <Input
              type="url"
              value={localEmployee.linkedin_url || ""}
              onChange={(e) =>
                setLocalEmployee({ ...localEmployee, linkedin_url: e.target.value })
              }
              placeholder="https://linkedin.com/in/username"
              className="mt-1"
            />
          </div>

          <div>
            <Label className="text-sm font-medium">Documents (Resume, ID proof, etc.)</Label>
            <Input
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.png"
              onChange={(e) => handleFileUpload(e, "documents")}
              className="h-10 mt-1"
            />
            {localEmployee.documents instanceof File && (
              <p className="text-xs text-green-600 mt-1">
                Selected: {localEmployee.documents.name}
              </p>
            )}
            {typeof localEmployee.documents === "string" && localEmployee.documents && (
              <p className="text-xs text-gray-600 mt-1">
                Current file: {localEmployee.documents}
              </p>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!localEmployee.login_id || !localEmployee.name || !localEmployee.designation}
            className="bg-primary"
          >
            <Save className="w-4 h-4 mr-2" />
            {isEdit ? "Update Employee" : "Add Employee"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

const EmployeeDetailsModal = ({
  isOpen,
  onClose,
  employee,
  fullPage = false,
  leaveRequests,
  overtimeRequests,
  employeeDocuments,
  projects,
  onFetchProjectById,
  onResetPassword,
}: {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  fullPage?: boolean;
  leaveRequests: LeaveRequest[];
  overtimeRequests: OvertimeRequest[];
  employeeDocuments: EmployeeDocument[];
  projects: Project[];
  onFetchProjectById: (projectId: string) => Promise<Project | null>;
  onResetPassword: (employeeId: string, newPassword: string) => Promise<void>;
}) => {
  const router = useRouter();
  const auth = useAuth("admin");
  const [tab, setTab] = useState<"profile" | "leaves" | "overtime" | "documents" | "project" | "security" | "daily-reports">(
    "profile"
  );
  const [newPassword, setNewPassword] = useState("");
  const [dailyReports, setDailyReports] = useState<any[]>([]);
  const [isDailyReportsLoading, setIsDailyReportsLoading] = useState(false);
  const [dailyReportsError, setDailyReportsError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [selectedReportDate, setSelectedReportDate] = useState<string | null>(null);
  const [dateSearch, setDateSearch] = useState<string>("");

  const fetchEmployeeDailyReports = useCallback(async () => {
    if (!employee?.id) return;
    setIsDailyReportsLoading(true);
    setDailyReportsError(null);
    try {
      let res = await auth.authFetch(
        `${API_URL}/api/employee-daily-reports/?employee=${encodeURIComponent(employee.id)}`,
        { method: "GET" }
      );
      if (!res || !res.ok) {
        res = await auth.authFetch(
          `${API_URL}/api/daily-reports/?employee=${encodeURIComponent(employee.id)}`,
          { method: "GET" }
        );
      }
      if (res && res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.results || [];
        setDailyReports(list);
      } else {
        setDailyReportsError("Failed to fetch daily reports");
      }
    } catch (err: any) {
      setDailyReportsError(err?.message || "Failed to fetch daily reports");
    } finally {
      setIsDailyReportsLoading(false);
    }
  }, [auth, employee?.id]);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [employeeAllProjects, setEmployeeAllProjects] = useState<any[]>([]);
  const [isProjectLoading, setIsProjectLoading] = useState(false);
  const [tickets, setTickets] = useState<
    { id: string; title: string; description: string; priority: "low" | "medium" | "high"; status: "open" | "in_progress" | "closed"; created_at: string }[]
  >([]);
  const [ticketTitle, setTicketTitle] = useState("");
  const [ticketDescription, setTicketDescription] = useState("");
  const [ticketPriority, setTicketPriority] = useState<"low" | "medium" | "high">("medium");

  useEffect(() => {
    if (!isOpen) return;
    setTab("profile");
    setNewPassword("");
    setShowNewPassword(false);
    setResettingPassword(false);
    setCurrentProject(null);
    setIsProjectLoading(false);
    setTickets([]);
    setTicketTitle("");
    setTicketDescription("");
    setTicketPriority("medium");
    setDailyReports([]);
    setIsDailyReportsLoading(false);
    setDailyReportsError(null);
    setSelectedMonth("");
    setSelectedReportDate(null);
    setDateSearch("");
  }, [isOpen, employee?.id]);

  useEffect(() => {
    if (!isOpen || !employee?.id) return;
    if (tab === "daily-reports") {
      fetchEmployeeDailyReports();
    }
  }, [isOpen, employee?.id, tab, fetchEmployeeDailyReports]);

  const reportsByMonth = useMemo(() => {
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

  const activeMonth = useMemo(() => {
    if (selectedMonth && reportsByMonth.map.has(selectedMonth)) {
      return selectedMonth;
    }
    return reportsByMonth.sortedMonths[0] || "";
  }, [selectedMonth, reportsByMonth]);

  const activeMonthReports = useMemo(() => {
    if (!activeMonth) return [];
    return reportsByMonth.map.get(activeMonth) || [];
  }, [activeMonth, reportsByMonth]);

  const formatMonthLabel = (monthKey: string) => {
    try {
      const [y, m] = monthKey.split("-");
      const d = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
      return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } catch {
      return monthKey;
    }
  };

  const formatDayLabel = (dateStr: string) => {
    try {
      const [y, m, d] = dateStr.split("-");
      const dt = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
      return dt.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });
    } catch {
      return dateStr;
    }
  };

  const datesInActiveMonth = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const report of activeMonthReports) {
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
  }, [activeMonthReports]);

  const filteredDates = useMemo(() => {
    const query = dateSearch.trim().toLowerCase();
    if (!query) return datesInActiveMonth.sortedDates;
    return datesInActiveMonth.sortedDates.filter((dStr) => {
      const formatted = formatDayLabel(dStr).toLowerCase();
      return dStr.toLowerCase().includes(query) || formatted.includes(query);
    });
  }, [datesInActiveMonth, dateSearch]);

  const reportsOnSelectedDate = useMemo(() => {
    if (!selectedReportDate) return [];
    return datesInActiveMonth.map.get(selectedReportDate) || [];
  }, [selectedReportDate, datesInActiveMonth]);

  useEffect(() => {
    const rawProject =
      getEmployeePrivateProjectId(employee);
    const projectId = rawProject ? String(rawProject) : "";
    if (!isOpen || !projectId) return;

    const existing = projects.find((p) => String(p.id) === projectId) || null;
    if (existing) setCurrentProject(existing);

    let cancelled = false;
    setIsProjectLoading(true);
    onFetchProjectById(projectId)
      .then((p) => {
        if (cancelled) return;
        if (p) setCurrentProject(p);
      })
      .finally(() => {
        if (cancelled) return;
        setIsProjectLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [employee, isOpen, onFetchProjectById, projects]);

  useEffect(() => {
    if (!isOpen || !employee?.id) {
      setEmployeeAllProjects([]);
      return;
    }
    let cancelled = false;
    auth
      .authFetch(`${API_URL}/api/private-projects/?employee=${encodeURIComponent(employee.id)}`, {
        method: "GET",
      })
      .then(async (res: any) => {
        if (cancelled) return;
        if (res && res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.results || [];
          setEmployeeAllProjects(list);
          if (list.length > 0 && !currentProject) {
            setCurrentProject(list[0]);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [employee?.id, isOpen]);
  const empKey = employee ? String(employee.id) : "";
  const rawProject =
    getEmployeePrivateProjectId(employee);
  const projectId = rawProject ? String(rawProject) : "";
  const ticketsStorageKey = "dirac_admin_project_tickets_v1";
  const ticketsKey = `${empKey}:${projectId || "none"}`;

  useEffect(() => {
    if (!isOpen || !employee) return;
    if (projectId) {
      void auth
        .authFetch(
          `${API_URL}/api/private-projects/${encodeURIComponent(projectId)}/tickets/?employee=${encodeURIComponent(empKey)}`,
          { method: "GET" }
        )
        .then(async (res: any) => {
          if (res && res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              setTickets(
                data.map((t: any) => ({
                  id: String(t.id),
                  title: t.title || t.ticket_number || `Ticket #${t.id}`,
                  description: t.description || "",
                  priority: (t.priority || "medium").toLowerCase() as any,
                  status: (t.status || "open").toLowerCase() as any,
                  created_at: t.created_at || new Date().toISOString(),
                }))
              );
              return;
            }
          }
          try {
            const raw = window.localStorage.getItem(ticketsStorageKey);
            const parsed = raw ? JSON.parse(raw) : {};
            const list = Array.isArray(parsed?.[ticketsKey]) ? parsed[ticketsKey] : [];
            setTickets(list);
          } catch {
            setTickets([]);
          }
        })
        .catch(() => {
          setTickets([]);
        });
    } else {
      setTickets([]);
    }
  }, [isOpen, employee?.id, ticketsKey, projectId, empKey, auth]);

  if (!isOpen || !employee) return null;
  const empLeaves = leaveRequests
    .filter((l) => String(l.employee) === empKey)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const empOvertime = overtimeRequests
    .filter((o) => String(o.employee) === empKey)
    .filter((o) => String(o.employee) === empKey)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const empDocs = employeeDocuments
    .filter((d) => String(d.employee) === empKey)
    .sort((a, b) => (a.uploaded_at < b.uploaded_at ? 1 : -1));

  const resolvedEmail =
    employee.email || (employee.login_id && employee.login_id.includes("@") ? employee.login_id : "");
  const resolvedPhone =
    employee.phone || (employee.login_id && !employee.login_id.includes("@") ? employee.login_id : "");

  const persistTickets = (
    nextTickets: { id: string; title: string; description: string; priority: "low" | "medium" | "high"; status: "open" | "in_progress" | "closed"; created_at: string }[]
  ) => {
    setTickets(nextTickets);
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(ticketsStorageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      parsed[ticketsKey] = nextTickets;
      window.localStorage.setItem(ticketsStorageKey, JSON.stringify(parsed));
    } catch { }
  };

  const addTicket = () => {
    if (!ticketTitle.trim()) return;
    const id =
      typeof crypto !== "undefined" && typeof (crypto as any).randomUUID === "function"
        ? (crypto as any).randomUUID()
        : `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const next = [
      {
        id,
        title: ticketTitle.trim(),
        description: ticketDescription.trim(),
        priority: ticketPriority,
        status: "open" as const,
        created_at: new Date().toISOString(),
      },
      ...tickets,
    ];
    persistTickets(next);
    setTicketTitle("");
    setTicketDescription("");
    setTicketPriority("medium");
  };

  const doResetPassword = async () => {
    if (!newPassword.trim()) return;
    setResettingPassword(true);
    try {
      await onResetPassword(employee.id, newPassword.trim());
      setNewPassword("");
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <div
  className={
    fullPage
      ? "w-full"
      : "fixed inset-0 bg-black/50 backdrop-blur-sm z-[2200] flex items-center justify-center p-4"
  }
>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className={
          fullPage
            ? "bg-white w-full min-h-screen overflow-hidden"
            : "bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto"
        }
      >
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold truncate">{employee.name}</h2>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant="outline" className="text-xs font-mono">
                {employee.employee_id}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {employee.designation}
              </Badge>
              <Badge
                className={`text-xs ${employee.status === "active" ? "bg-green-500" : "bg-gray-500"}`}
              >
                {employee.status}
              </Badge>
              <Badge variant="outline" className="text-xs">
                Leaves: {empLeaves.length}
              </Badge>
              <Badge variant="outline" className="text-xs">
                Overtime: {empOvertime.length}
              </Badge>
              <Badge variant="outline" className="text-xs">
                Docs: {empDocs.length}
              </Badge>
              <Badge variant="outline" className="text-xs">
                Reports: {dailyReports.length}
              </Badge>
            </div>
          </div>

          {!fullPage && (
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          )}
        </div>

        <div className="p-6">
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-7 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="leaves">Leaves</TabsTrigger>
              <TabsTrigger value="overtime">Overtime</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="project">Project</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="daily-reports">Daily Reports</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="mt-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center">
                      <div className="relative w-28 h-28">
                        {employee.profile_pic ? (
                          <img
                            src={
                              withCacheBuster(
                                resolveMediaUrl(employee.profile_pic) || "/default-avatar.png",
                                employee.updated_at || employee.id
                              )
                            }
                            alt={employee.name}
                            className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-lg"
                          />
                        ) : (
                          <div className="w-28 h-28 rounded-full bg-gray-200 flex items-center justify-center">
                            <User className="w-12 h-12 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <p className="text-lg font-semibold mt-4">{employee.name}</p>
                      <p className="text-sm text-gray-600">{employee.designation}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle className="text-base">Employee Info</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-500">Employee ID</p>
                        <p className="text-sm font-semibold mt-1">{employee.employee_id}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Login ID</p>
                        <p className="text-sm font-semibold mt-1">{employee.login_id || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Email</p>
                        <p className="text-sm font-semibold mt-1">{resolvedEmail || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Phone</p>
                        <p className="text-sm font-semibold mt-1">{resolvedPhone || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Employment Type</p>
                        <p className="text-sm font-semibold mt-1">{employee.employment_type || "-"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Location</p>
                        <p className="text-sm font-semibold mt-1">{employee.location || "-"}</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-xs text-gray-500">Qualification</p>
                        <p className="text-sm font-semibold mt-1">{employee.qualification || "-"}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="leaves" className="mt-6">
              <Card className="bg-white border-gray-100 shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-gray-700">Leave Requests</CardTitle>
                </CardHeader>
                <CardContent>
                  {empLeaves.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">No leave requests</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gradient-to-r from-primary/10 to-blue-500/10 border-b">
                          <tr>
                            <th className="text-left p-3 text-xs font-semibold">Dates</th>
                            <th className="text-left p-3 text-xs font-semibold">Days</th>
                            <th className="text-left p-3 text-xs font-semibold">Reason</th>
                            <th className="text-left p-3 text-xs font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {empLeaves.map((l) => (
                            <tr key={l.id} className="border-b hover:bg-blue-50/50">
                              <td className="p-3 text-sm">
                                {l.start_date} → {l.end_date}
                              </td>
                              <td className="p-3 text-sm font-mono">
                                {l.total_days || l.days_count || "-"}
                              </td>
                              <td className="p-3 text-sm max-w-[420px]">
                                <div className="truncate">{l.reason}</div>
                                {l.status === "rejected" && l.rejection_reason && (
                                  <div className="text-xs text-red-600 mt-1 truncate">
                                    {l.rejection_reason}
                                  </div>
                                )}
                              </td>
                              <td className="p-3">
                                <Badge
                                  className={`text-xs ${l.status === "approved"
                                    ? "bg-green-500"
                                    : l.status === "rejected"
                                      ? "bg-red-500"
                                      : "bg-yellow-500"
                                    }`}
                                >
                                  {l.status}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="overtime" className="mt-6">
              <Card className="bg-white border-gray-100 shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-gray-700">Overtime Requests</CardTitle>
                </CardHeader>
                <CardContent>
                  {empOvertime.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">No overtime requests</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gradient-to-r from-primary/10 to-blue-500/10 border-b">
                          <tr>
                            <th className="text-left p-3 text-xs font-semibold">Date</th>
                            <th className="text-left p-3 text-xs font-semibold">Hours</th>
                            <th className="text-left p-3 text-xs font-semibold">Reason</th>
                            <th className="text-left p-3 text-xs font-semibold">Extra Pay</th>
                            <th className="text-left p-3 text-xs font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {empOvertime.map((o) => (
                            <tr key={o.id} className="border-b hover:bg-blue-50/50">
                              <td className="p-3 text-sm">
                                {new Date(o.date).toLocaleDateString()}
                              </td>
                              <td className="p-3 text-sm font-mono">{o.hours}</td>
                              <td className="p-3 text-sm max-w-[420px]">
                                <div className="truncate">{o.reason}</div>
                                {o.status === "rejected" && o.rejection_reason && (
                                  <div className="text-xs text-red-600 mt-1 truncate">
                                    {o.rejection_reason}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 text-sm font-mono">
                                {typeof o.extra_pay === "number" ? `₹${o.extra_pay}` : "-"}
                              </td>
                              <td className="p-3">
                                <Badge
                                  className={`text-xs ${o.status === "approved"
                                    ? "bg-green-500"
                                    : o.status === "rejected"
                                      ? "bg-red-500"
                                      : "bg-yellow-500"
                                    }`}
                                >
                                  {o.status}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="documents" className="mt-6">
              <Card className="bg-white border-gray-100 shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-gray-700">Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  {empDocs.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">No documents submitted</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {empDocs.map((d) => (
                        <Card key={d.id} className="p-4 border shadow-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{d.title}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(d.uploaded_at).toLocaleDateString()}
                              </p>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge
                                  className={`text-xs ${(d.status || "pending") === "verified"
                                    ? "bg-green-500"
                                    : (d.status || "pending") === "rejected"
                                      ? "bg-red-500"
                                      : "bg-yellow-500"
                                    }`}
                                >
                                  {d.status || "pending"}
                                </Badge>
                                {d.document_type && (
                                  <Badge variant="outline" className="text-xs">
                                    {d.document_type}
                                  </Badge>
                                )}
                              </div>
                              {d.description && (
                                <p className="text-xs text-gray-600 mt-2 line-clamp-3">{d.description}</p>
                              )}
                              {(d.status || "pending") === "rejected" && d.rejection_reason && (
                                <p className="text-xs text-red-600 mt-2 line-clamp-2">
                                  {d.rejection_reason}
                                </p>
                              )}
                            </div>
                            <a
                              href={d.file}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 text-xs flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              Download
                            </a>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="project" className="mt-6 space-y-6">
              {/* COMPACT TABLE OF ALL LINKED PRIVATE PROJECTS */}
              <Card className="border-gray-200 bg-white shadow-sm overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-gray-100 bg-white px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <Briefcase className="h-4 w-4 text-blue-600" />
                    <CardTitle className="text-sm font-bold text-gray-900">Linked Private Projects</CardTitle>
                    <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700 font-semibold text-xs px-2 py-0.5">
                      {employeeAllProjects.length > 0 ? employeeAllProjects.length : (currentProject ? 1 : 0)} {employeeAllProjects.length === 1 || (!employeeAllProjects.length && currentProject) ? "Project" : "Projects"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {employeeAllProjects.length === 0 && !currentProject ? (
                    <div className="text-center py-6 text-xs text-gray-500">
                      No private projects linked to this employee.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-gray-100 bg-gray-50/80 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            <th className="px-5 py-2.5">Project Name</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5">Tickets</th>
                            <th className="px-4 py-2.5 text-right">View Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {(employeeAllProjects.length > 0 ? employeeAllProjects : (currentProject ? [currentProject] : [])).map((proj: any) => {
                            const pId = String(proj.id);
                            const isSelected = String(currentProject?.id) === pId;
                            const pName = proj.project_name || proj.title || proj.name || `Project #${pId}`;
                            const pStatus = String(proj.status || "ongoing").toLowerCase();
                            const pTickets = Array.isArray(proj.tickets) ? proj.tickets : [];
                            const empIdStr = String(employee?.id);
                            const myTickets = pTickets.filter((t: any) => {
                              const assignedIds = Array.isArray(t.assigned_employee_ids) ? t.assigned_employee_ids.map(String) : [];
                              const assignees = Array.isArray(t.assignees) ? t.assignees.map((a: any) => String(a.id)) : [];
                              return assignedIds.includes(empIdStr) || assignees.includes(empIdStr) || String(t.employee?.id) === empIdStr || String(t.assigned_to?.id) === empIdStr;
                            });
                            const ticketCount = myTickets.length > 0 ? myTickets.length : pTickets.length;

                            const statusBadgeClass =
                              pStatus === "ongoing" || pStatus === "active"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : pStatus === "completed"
                                ? "border-blue-200 bg-blue-50 text-blue-700"
                                : "border-amber-200 bg-amber-50 text-amber-700";

                            return (
                              <tr
                                key={pId}
                                className={`transition-colors ${
                                  isSelected ? "bg-blue-50/40" : "hover:bg-gray-50/60"
                                }`}
                              >
                                <td className="px-5 py-3">
                                  <div className="font-semibold text-gray-900 flex items-center gap-2">
                                    <span>{pName}</span>
                                    <span className="font-mono text-[11px] text-gray-400">#{pId}</span>
                                  </div>
                                  {(proj.timeline || proj.start_date) && (
                                    <div className="text-[11px] text-gray-500 mt-0.5">
                                      {proj.timeline || `${proj.start_date || ""} → ${proj.end_date || ""}`}
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${statusBadgeClass}`}>
                                    {pStatus}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <span className="inline-flex items-center gap-1 rounded-md border border-indigo-100 bg-indigo-50/70 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                    <Ticket className="h-3 w-3 inline" />
                                    {ticketCount} {ticketCount === 1 ? "ticket" : "tickets"}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <Button
                                      size="sm"
                                      variant={isSelected ? "default" : "outline"}
                                      className={`h-7 px-2.5 text-xs font-medium ${
                                        isSelected
                                          ? "bg-blue-600 text-white hover:bg-blue-700"
                                          : "hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                      }`}
                                      onClick={() => {
                                        setCurrentProject(proj);
                                      }}
                                    >
                                      {isSelected ? "Active" : "Select"}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 px-2.5 text-xs font-medium hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                      onClick={() => router.push(`/admin1/private-projects/${pId}`)}
                                    >
                                      <Eye className="mr-1 h-3 w-3" />
                                      Plan
                                    </Button>
                                  </div>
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

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="bg-white border-gray-100 shadow-md lg:col-span-2">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-gray-700">Private Project</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isProjectLoading ? (
                      <div className="text-sm text-gray-600">Loading project...</div>
                    ) : currentProject ? (
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-lg font-bold truncate">{currentProject.title}</div>
                            <div className="text-sm text-gray-600 mt-1 line-clamp-2">
                              {currentProject.shortDescription || "-"}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap justify-end">
                            <Badge variant="outline" className="text-xs font-mono">
                              {currentProject.id}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {currentProject.status}
                            </Badge>
                          </div>
                        </div>

                        {(currentProject.description || currentProject.details) && (
                          <div className="grid grid-cols-1 gap-4">
                            {currentProject.description && (
                              <div>
                                <div className="text-xs text-gray-500">Description</div>
                                <div className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                                  {currentProject.description}
                                </div>
                              </div>
                            )}
                            {currentProject.details && (
                              <div>
                                <div className="text-xs text-gray-500">Details</div>
                                <div className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                                  {currentProject.details}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs text-gray-500">Timeline</div>
                            <div className="text-sm font-semibold mt-1">{currentProject.timeline || "-"}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500">Client</div>
                            <div className="text-sm font-semibold mt-1">{currentProject.client || "-"}</div>
                          </div>
                          <div className="md:col-span-2">
                            <div className="text-xs text-gray-500">Team</div>
                            <div className="text-sm font-semibold mt-1">{currentProject.team || "-"}</div>
                          </div>
                          <div className="md:col-span-2">
                            <div className="text-xs text-gray-500">Technologies</div>
                            <div className="text-sm font-semibold mt-1">
                              {Array.isArray(currentProject.technologies)
                                ? currentProject.technologies.join(", ")
                                : currentProject.technologies || "-"}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-600">No current project assigned.</div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white border-gray-100 shadow-md lg:col-span-1">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-gray-700">Upcoming Work</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {isProjectLoading ? (
                      <div className="text-sm text-gray-600">Loading...</div>
                    ) : currentProject ? (
                      <>
                        <div>
                          <div className="text-xs text-gray-500">Working Days</div>
                          <div className="text-sm font-semibold mt-1">
                            {(currentProject.stats as any)?.working_days || "-"}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Spare Till Date</div>
                          <div className="text-sm font-semibold mt-1">
                            {(currentProject.stats as any)?.spare_till_date || "-"}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Rejoin Note</div>
                          <div className="text-sm font-semibold mt-1">
                            {(currentProject.stats as any)?.rejoin_note || "-"}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-sm text-gray-600">No upcoming work.</div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-white border-gray-100 shadow-md">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-gray-700">Tickets</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {!projectId ? (
                      <div className="text-sm text-gray-600">Assign a project to start ticketing.</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-3">
                          <div>
                            <Label className="text-xs">Title</Label>
                            <Input
                              value={ticketTitle}
                              onChange={(e) => setTicketTitle(e.target.value)}
                              className="h-9 text-sm mt-1"
                              placeholder="Ticket title"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Description</Label>
                            <Textarea
                              value={ticketDescription}
                              onChange={(e) => setTicketDescription(e.target.value)}
                              className="text-sm mt-1"
                              rows={3}
                              placeholder="Describe the task / issue"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3 items-end">
                            <div>
                              <Label className="text-xs">Priority</Label>
                              <select
                                value={ticketPriority}
                                onChange={(e) => setTicketPriority(e.target.value as any)}
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                              >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                              </select>
                            </div>
                            <Button onClick={addTicket} className="h-9">
                              <Plus className="w-4 h-4 mr-2" />
                              Add
                            </Button>
                          </div>
                        </div>

                        <div className="border-t pt-4 space-y-2">
                          {tickets.length === 0 ? (
                            <div className="text-sm text-gray-600">No tickets yet.</div>
                          ) : (
                            tickets.map((t) => (
                              <div key={t.id} className="border rounded-lg p-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-sm font-semibold truncate">{t.title}</div>
                                    {t.description && (
                                      <div className="text-xs text-gray-600 mt-1 whitespace-pre-wrap">
                                        {t.description}
                                      </div>
                                    )}
                                    <div className="text-[11px] text-gray-500 mt-2">
                                      {new Date(t.created_at).toLocaleString()}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap justify-end">
                                    <Badge
                                      className={`text-xs ${t.priority === "high"
                                        ? "bg-red-500"
                                        : t.priority === "low"
                                          ? "bg-gray-500"
                                          : "bg-yellow-500"
                                        }`}
                                    >
                                      {t.priority}
                                    </Badge>
                                    <select
                                      value={t.status}
                                      onChange={(e) => {
                                        const next = tickets.map((x) =>
                                          x.id === t.id ? { ...x, status: e.target.value as any } : x
                                        );
                                        persistTickets(next);
                                      }}
                                      className="h-8 text-xs rounded-md border border-input bg-background px-2"
                                    >
                                      <option value="open">Open</option>
                                      <option value="in_progress">In Progress</option>
                                      <option value="closed">Closed</option>
                                    </select>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => {
                                        const next = tickets.filter((x) => x.id !== t.id);
                                        persistTickets(next);
                                      }}
                                    >
                                      <Trash2 className="w-4 h-4 text-red-500" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white border-gray-100 shadow-md">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-gray-700">Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {(() => {
                      const items: { type: string; at: string; label: string; status?: string }[] = [];
                      empLeaves.forEach((l) =>
                        items.push({
                          type: "Leave",
                          at: l.created_at,
                          label: `${l.leave_type} (${l.start_date} → ${l.end_date})`,
                          status: l.status,
                        })
                      );
                      empOvertime.forEach((o) =>
                        items.push({
                          type: "Overtime",
                          at: o.created_at,
                          label: `${o.date} • ${o.hours}h`,
                          status: o.status,
                        })
                      );
                      empDocs.forEach((d) =>
                        items.push({
                          type: "Document",
                          at: d.uploaded_at,
                          label: d.title,
                          status: d.status || "pending",
                        })
                      );
                      const sorted = items
                        .map((i) => ({ ...i, ts: new Date(i.at).getTime() }))
                        .filter((i) => !Number.isNaN(i.ts))
                        .sort((a, b) => b.ts - a.ts)
                        .slice(0, 10);
                      if (sorted.length === 0) {
                        return <div className="text-sm text-gray-600">No activity found.</div>;
                      }
                      return (
                        <div className="space-y-2">
                          {sorted.map((i) => (
                            <div key={`${i.type}_${i.at}_${i.label}`} className="border rounded-lg p-3">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="text-xs text-gray-500">{new Date(i.at).toLocaleString()}</div>
                                  <div className="text-sm font-semibold mt-1">
                                    {i.type}: <span className="font-medium">{i.label}</span>
                                  </div>
                                </div>
                                {i.status && (
                                  <Badge
                                    className={`text-xs ${i.status === "approved" || i.status === "verified"
                                      ? "bg-green-500"
                                      : i.status === "rejected"
                                        ? "bg-red-500"
                                        : i.status === "in_progress"
                                          ? "bg-blue-500"
                                          : "bg-yellow-500"
                                      }`}
                                  >
                                    {i.status}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="security" className="mt-6">
              <Card className="bg-white border-gray-100 shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-gray-700">Security</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-sm text-gray-600">
                    Current password cannot be viewed. Set a new password below.
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                    <div className="md:col-span-2">
                      <Label className="text-sm font-medium">New Password</Label>
                      <div className="relative mt-1">
                        <Input
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((s) => !s)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <Button
                      onClick={doResetPassword}
                      disabled={resettingPassword || !newPassword.trim()}
                      className="bg-primary"
                    >
                      {resettingPassword ? "Saving..." : "Reset Password"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="daily-reports" className="mt-6">
              <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-600" />
                        Daily Reports
                      </CardTitle>
                      <p className="text-xs text-slate-500 mt-1">
                        Work updates submitted by {employee.name || "this employee"}, grouped by month and shown day by day.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={fetchEmployeeDailyReports}
                        disabled={isDailyReportsLoading}
                        className="h-8 text-xs font-medium"
                      >
                        <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isDailyReportsLoading ? "animate-spin" : ""}`} />
                        Refresh
                      </Button>
                      {dailyReports.length > 0 && (
                        <Badge variant="outline" className="text-xs font-medium border-blue-200 bg-blue-50 text-blue-700">
                          Total Reports: {dailyReports.length}
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  {isDailyReportsLoading && dailyReports.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
                      <p className="text-sm">Loading daily reports...</p>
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
                        onClick={fetchEmployeeDailyReports}
                        className="mt-2 text-xs border-red-300 text-red-700 hover:bg-red-100"
                      >
                        Retry
                      </Button>
                    </div>
                  ) : dailyReports.length === 0 ? (
                    <div className="text-center py-16 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                      <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-slate-700">No Daily Reports Found</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                        {employee.name || "This employee"} has not submitted any daily reports yet.
                      </p>
                    </div>
                  ) : selectedReportDate ? (
                    /* DEDICATED DATE-DETAILS VIEW */
                    <div className="space-y-6">
                      {/* Top navigation bar: Back button + Date badges */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedReportDate(null)}
                          className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-2 font-medium w-fit -ml-2"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span>Back to {formatMonthLabel(activeMonth)} dates</span>
                        </Button>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="text-xs font-mono border-slate-200 bg-slate-50 text-slate-700">
                            {selectedReportDate}
                          </Badge>
                          <Badge variant="outline" className="text-xs font-medium border-blue-200 bg-blue-50 text-blue-700">
                            {reportsOnSelectedDate.length} {reportsOnSelectedDate.length === 1 ? "report submitted" : "reports submitted"}
                          </Badge>
                        </div>
                      </div>

                      {/* Date Title Header */}
                      <div>
                        <div className="flex flex-wrap items-baseline gap-2">
                          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-blue-600" />
                            <span>{formatDayLabel(selectedReportDate)}</span>
                          </h3>
                          <span className="text-xs text-slate-500 font-medium">
                            • {employee.name || "Employee"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Reviewing daily work {reportsOnSelectedDate.length === 1 ? "report" : "reports"} submitted on this date.
                        </p>
                      </div>

                      {/* List of Report Cards for this date - Minimal SaaS Layout */}
                      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
                        {reportsOnSelectedDate.map((report: any, idx: number) => (
                          <div
                            key={report.id || idx}
                            className="p-6 space-y-5"
                          >
                            {/* Header: Admin view includes employee name, report date, submission time */}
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
                                <span className="text-xs text-slate-500 font-medium">
                                  • {employee.name || "Employee"}
                                </span>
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
                                      href={`/admin1/dashboard/tickets/${t.id}`}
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
                          {reportsByMonth.sortedMonths.map((mKey) => {
                            const isCurrent = mKey === activeMonth;
                            const count = reportsByMonth.map.get(mKey)?.length || 0;
                            return (
                              <button
                                key={mKey}
                                type="button"
                                onClick={() => {
                                  setSelectedMonth(mKey);
                                  setSelectedReportDate(null);
                                  setDateSearch("");
                                }}
                                className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex items-center gap-2 ${
                                  isCurrent
                                    ? "bg-blue-600 text-white shadow-sm ring-2 ring-blue-600 ring-offset-1"
                                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                              >
                                <span>{formatMonthLabel(mKey)}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                    isCurrent ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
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
                              {formatMonthLabel(activeMonth)} Reporting Dates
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
                              value={dateSearch}
                              onChange={(e) => setDateSearch(e.target.value)}
                              placeholder="Filter dates (e.g. 2026-10-10, Mon)..."
                              className="h-9 pl-9 pr-8 text-xs bg-white border-slate-200 focus:border-blue-500 rounded-lg shadow-2xs"
                            />
                            {dateSearch && (
                              <button
                                type="button"
                                onClick={() => setDateSearch("")}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* List of dates */}
                        {filteredDates.length === 0 ? (
                          <div className="text-center py-12 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
                            <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-xs font-semibold text-slate-700">
                              {dateSearch ? "No reporting dates match your filter" : "No reports found for this month"}
                            </p>
                            {dateSearch && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setDateSearch("")}
                                className="mt-3 text-xs h-7 border-slate-200 text-slate-600 hover:bg-slate-100"
                              >
                                Clear Filter
                              </Button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {filteredDates.map((dStr) => {
                              const reportsForDate = datesInActiveMonth.map.get(dStr) || [];
                              const count = reportsForDate.length;
                              return (
                                <button
                                  key={dStr}
                                  type="button"
                                  onClick={() => setSelectedReportDate(dStr)}
                                  className="w-full text-left rounded-xl border border-slate-200 bg-white p-3.5 hover:bg-blue-50/40 hover:border-blue-300 transition-all flex items-center justify-between group shadow-2xs cursor-pointer"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-100 transition-colors">
                                      <Calendar className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <div className="font-semibold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                                        {formatDayLabel(dStr)}
                                      </div>
                                      <div className="text-xs font-mono text-slate-400">
                                        {dStr}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3">
                                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 group-hover:bg-blue-100 group-hover:text-blue-800 transition-colors">
                                      {count} {count === 1 ? "report submitted" : "reports submitted"}
                                    </span>
                                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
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
          </Tabs>
        </div>
      </motion.div>
    </div>
  );
};

export { EmployeeModal, EmployeeDetailsModal };
