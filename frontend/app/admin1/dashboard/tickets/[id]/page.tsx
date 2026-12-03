"use client";

import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
  Suspense,
} from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import useAuth from "@/hooks/useAuth";

import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  MessageSquare,
  MoreVertical,
  Paperclip,
  RefreshCw,
  UserPlus,
  X,
  Pencil,
  Save,
  Trash2,
  Heading,
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Code,
  Code2,
  Eye,
  Edit3,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type TicketStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";

type TicketPriority =
  | "low"
  | "medium"
  | "high"
  | "urgent";

interface Employee {
  id: number | string;
  employee_id?: string;
  name?: string;
  username?: string;
  email?: string;
  designation?: string;
}

interface TicketAttachment {
  id?: number;
  file_url?: string | null;
  file_name?: string;
  uploaded_at?: string;
}

interface TicketComment {
  id?: number;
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
  id?: number;
  from_employee?: number | null;
  to_employee?: number | null;
  by?: number | null;
  reason?: string;
  at?: string;
}

interface EmployeeTicket {
  id: number;
  ticket_number?: string;
  title: string;
  description?: string;
  category?: string;

  status?: TicketStatus;
  priority?: TicketPriority;

  employee?:
    | number
    | {
        id?: number;
        name?: string;
        employee_id?: string;
      };

  employee_id?: number;
  employee_name?: string;

  assigned_to?:
    | number
    | {
        id?: number;
        name?: string;
        employee_id?: string;
      }
    | null;

  assigned_to_name?: string;
  assigned_to_ids?: Array<
    number | string | { id?: number; employee_id?: string }
  >;

  assignees?: Array<
    number | string | { id?: number; employee_id?: string; name?: string }
  >;

  assigned_at?: string | null;

  created_by?: {
    id?: number;
    name?: string;
    username?: string;
    email?: string;
  };

  created_at?: string;
  updated_at?: string;
  closed_at?: string | null;

  assignment_history?: AssignmentHistory[];
  comments?: TicketComment[];
  project?: {
    id?: number | string;
    name?: string;
  } | null;
}

/* =========================================================
   NORMALIZATION HELPERS
   ========================================================= */

const normalizeStatus = (
  value: unknown
): TicketStatus => {
  const status = String(value || "")
    .toLowerCase()
    .trim();

  if (
    status === "in-progress" ||
    status === "in progress" ||
    status === "in_progress"
  ) {
    return "in_progress";
  }

  if (status === "resolved") return "resolved";
  if (status === "closed") return "closed";

  return "open";
};

const normalizePriority = (
  value: unknown
): TicketPriority => {
  const priority = String(value || "")
    .toLowerCase()
    .trim();

  if (priority === "urgent") return "urgent";
  if (priority === "high") return "high";
  if (priority === "low") return "low";

  return "medium";
};

const getId = (
  value: unknown
): number | null => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "object") {
    const id = (value as any)?.id;
    const parsed = Number(id);

    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : null;
};

/* =========================================================
   TICKET CREATOR
   ========================================================= */

const getTicketCreatorLabel = (
  ticket: EmployeeTicket
) => {
  const creator = ticket.created_by;

  if (!creator) {
    return "Unknown";
  }

  return (
    creator.name ||
    creator.username ||
    (creator.id
      ? `User #${creator.id}`
      : "Unknown")
  );
};

/* =========================================================
   EMPLOYEE HELPERS
   ========================================================= */

const getEmployeeName = (
  employee: Employee | undefined,
  fallback = "Employee"
) => {
  if (!employee) return fallback;

  return (
    employee.name ||
    employee.username ||
    employee.employee_id ||
    employee.email ||
    fallback
  );
};

/* =========================================================
   COMMENT NORMALIZATION
   ========================================================= */

const normalizeCommentEntry = (
  comment: any,
  fallbackIndex?: number
): TicketComment | null => {
  if (!comment || typeof comment !== "object") {
    return null;
  }

  const textValue =
    comment.text ??
    comment.comment ??
    comment.message ??
    comment.body ??
    "";

  const text =
    typeof textValue === "string"
      ? textValue
      : typeof textValue === "object" &&
          textValue
        ? textValue.text ??
          JSON.stringify(textValue)
        : String(textValue ?? "");

  const normalizedText =
    text?.trim?.() || "";

  const attachments =
    Array.isArray(comment.attachments)
      ? comment.attachments.map(
          (attachment: any) => ({
            id: attachment?.id,

            file_url:
              attachment?.file_url ||
              attachment?.fileUrl ||
              attachment?.url ||
              null,

            file_name:
              attachment?.file_name ||
              attachment?.fileName ||
              attachment?.name ||
              "Attachment",

            uploaded_at:
              attachment?.uploaded_at ||
              attachment?.uploadedAt ||
              null,
          })
        )
      : [];

  if (
    !normalizedText &&
    attachments.length === 0
  ) {
    return null;
  }

  const authorName =
    comment.author_name || "";

  const authorEmployeeId =
    comment.author_employee_id || "";

  return {
    id:
      comment.id ??
      comment.pk ??
      fallbackIndex,

    text: normalizedText,

    author:
      comment.author ||
      authorName,

    author_name: authorName,

    author_employee_id:
      authorEmployeeId,

    employee_name:
      comment.employee_name ??
      authorName,

    attachments,

    created_at:
      comment.created_at ??
      comment.createdAt ??
      comment.created_on ??
      comment.createdOn ??
      null,
  };
};

/* =========================================================
   TICKET EMPLOYEE / ASSIGNEE IDS
   ========================================================= */

const getTicketEmployeeId = (
  ticket: EmployeeTicket
) => {
  return (
    getId(ticket.employee) ??
    getId(ticket.employee_id) ??
    null
  );
};

const getTicketAssigneeId = (
  ticket: EmployeeTicket
) => {
  return getId(ticket.assigned_to);
};

/* =========================================================
   DATE
   ========================================================= */

const formatDate = (
  value?: string | null
) => {
  if (!value) return "-";

  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
};

/* =========================================================
   STATUS
   ========================================================= */

const statusLabel = (
  status: TicketStatus
) => {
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

const statusClass = (
  status: TicketStatus
) => {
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

/* =========================================================
   PRIORITY
   ========================================================= */

const priorityClass = (
  priority: TicketPriority
) => {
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

/* =========================================================
   PAGE
   ========================================================= */

function TicketDetailPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const auth = useAuth();

  const ticketId = Number(params?.id);

  const projectId =
    searchParams?.get("projectId") ||
    searchParams?.get("project_id") ||
    searchParams?.get("privateProjectId");
  const fromRoute =
    searchParams?.get("from") ||
    searchParams?.get("returnUrl") ||
    searchParams?.get("route");

  const backHref = useMemo(() => {
    if (fromRoute && fromRoute.startsWith("/") && !fromRoute.startsWith("//")) {
      return fromRoute;
    }
    if (projectId) {
      return `/admin1/private-projects/${encodeURIComponent(projectId)}/view`;
    }
    return "/admin1/dashboard/tickets";
  }, [fromRoute, projectId]);

  const isFromProject = Boolean(fromRoute || projectId);

  /* =======================================================
     STATE
     ======================================================= */

  const [ticket, setTicket] =
    useState<EmployeeTicket | null>(null);

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [commentDraft, setCommentDraft] =
    useState("");

  const [commentTab, setCommentTab] =
    useState<"write" | "preview">("write");

  const commentTextareaRef =
    useRef<HTMLTextAreaElement>(null);

  const [comments, setComments] =
    useState<TicketComment[]>([]);

  const [commentsLoading, setCommentsLoading] =
    useState(false);

  const [commentSaving, setCommentSaving] =
    useState(false);

  const [attachedFiles, setAttachedFiles] =
    useState<File[]>([]);

  const [assignmentReason, setAssignmentReason] =
    useState("");

  const [openMenuId, setOpenMenuId] =
    useState<number | null>(null);

  const [editingCommentId, setEditingCommentId] =
    useState<number | null>(null);

  const [
    editingCommentText,
    setEditingCommentText,
  ] = useState("");

  const [
    commentUpdateSaving,
    setCommentUpdateSaving,
  ] = useState(false);

  const [
    assigneePickerOpen,
    setAssigneePickerOpen,
  ] = useState(false);

  // Separate picker state prevents rapid multi-selection clicks from racing
  // against ticket responses and accidentally dropping earlier selections.
  const [pickerAssigneeIds, setPickerAssigneeIds] = useState<number[]>([]);
  const [assigneeSaving, setAssigneeSaving] = useState(false);
  const pickerAssigneeIdsRef = useRef<number[]>([]);
  const assigneeRequestIdRef = useRef(0);

  /* =======================================================
     EMPLOYEE MAP
     ======================================================= */

  const employeeMap = useMemo(() => {
    const map = new Map<
      number,
      Employee
    >();

    employees.forEach((employee) => {
      if (employee.id) {
        map.set(
          Number(employee.id),
          employee
        );
      }
    });

    return map;
  }, [employees]);

  /* =======================================================
     EMPLOYEE LABEL
     ======================================================= */

  const getEmployeeLabel = useCallback(
    (employeeId: number | null) => {
      if (!employeeId) {
        return "Unassigned";
      }

      const employee =
        employeeMap.get(employeeId);

      return getEmployeeName(
        employee,
        `Employee #${employeeId}`
      );
    },
    [employeeMap]
  );

  /* =======================================================
     ASSIGNEES
     IMPORTANT:
     This is declared BEFORE selectedAssigneeIds
     ======================================================= */

  const assigneeEntries = useMemo(() => {
    const entries: Array<{
      id: number | null;
      name: string;
    }> = [];

    const rawAssignees =
      (ticket as any)?.assignees ??
      (ticket as any)?.assigned_to_ids ??
      [];

    /* -----------------------------------------------------
       NEW MULTI-ASSIGNEE DATA
       ----------------------------------------------------- */

    if (
      Array.isArray(rawAssignees) &&
      rawAssignees.length > 0
    ) {
      rawAssignees.forEach(
        (entry: any) => {
          if (!entry) return;

          if (
            typeof entry === "object"
          ) {
            const id = getId(
              entry.id ??
                entry.employee_id ??
                entry.employeeId ??
                entry.employee
            );

            const name =
              entry.name ||
              entry.employee_name ||
              entry.label ||
              (id
                ? getEmployeeLabel(id)
                : "Unassigned");

            if (id || name) {
              entries.push({
                id,
                name,
              });
            }
          } else {
            const id = getId(entry);

            entries.push({
              id,
              name: id
                ? getEmployeeLabel(id)
                : "Unassigned",
            });
          }
        }
      );
    }

    /* -----------------------------------------------------
       LEGACY SINGLE ASSIGNEE FALLBACK
       ----------------------------------------------------- */

    else if (ticket?.assigned_to) {
      const id =
        getTicketAssigneeId(ticket);

      const name =
        ticket.assigned_to &&
        typeof ticket.assigned_to ===
          "object"
          ? ticket.assigned_to.name ||
            ticket.assigned_to.employee_id ||
            getEmployeeLabel(id)
          : getEmployeeLabel(id);

      if (id || name) {
        entries.push({
          id,
          name,
        });
      }
    }

    /* -----------------------------------------------------
       REMOVE DUPLICATES
       ----------------------------------------------------- */

    return entries.filter(
      (entry, index, arr) =>
        arr.findIndex(
          (item) =>
            item.id === entry.id &&
            item.name === entry.name
        ) === index
    );
  }, [
    ticket,
    getEmployeeLabel,
  ]);

  /* =======================================================
     SELECTED ASSIGNEE IDS
     ======================================================= */

  const selectedAssigneeIds =
    useMemo(() => {
      return assigneeEntries
        .map(
          (entry) => entry.id
        )
        .filter(
          (id): id is number =>
            typeof id === "number" &&
            id > 0
        );
    }, [assigneeEntries]);

  /* =======================================================
     GITHUB-LIKE ASSIGNEE SELECTION
     ======================================================= */

  useEffect(() => {
    if (!assigneePickerOpen) {
      const ids = [...selectedAssigneeIds];
      pickerAssigneeIdsRef.current = ids;
      setPickerAssigneeIds(ids);
    }
  }, [selectedAssigneeIds, assigneePickerOpen]);

  const saveAssignees = useCallback(
    async (nextIds: number[], previousIds: number[]) => {
      if (!ticket) return false;

      const cleanIds = Array.from(
        new Set(
          nextIds
            .map((id) => Number(id))
            .filter((id) => Number.isFinite(id) && id > 0)
        )
      );

      const requestId = ++assigneeRequestIdRef.current;

      pickerAssigneeIdsRef.current = cleanIds;
      setPickerAssigneeIds(cleanIds);

      // Optimistic update: assignee chips change immediately without any ticket-edit UI.
      setTicket((previous) => {
        if (!previous) return previous;
        return {
          ...previous,
          assignees: cleanIds,
          assigned_to_ids: cleanIds,
          assigned_to: cleanIds[0] ?? null,
        };
      });

      setAssigneeSaving(true);

      try {
        const response = await auth.authFetch(
          `${API_URL}/api/employee-tickets/${ticket.id}/`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              assignee_ids: cleanIds,
              ...(assignmentReason.trim()
                ? { reason: assignmentReason.trim() }
                : {}),
            }),
          }
        );

        const rawResponse = await response.text();
        let data: any = null;

        try {
          data = rawResponse ? JSON.parse(rawResponse) : null;
        } catch {
          data = null;
        }

        if (!response.ok) {
          console.error(
            "Failed to update assignees:",
            response.status,
            rawResponse
          );

          if (requestId === assigneeRequestIdRef.current) {
            pickerAssigneeIdsRef.current = previousIds;
            setPickerAssigneeIds(previousIds);
            setTicket((previous) => {
              if (!previous) return previous;
              return {
                ...previous,
                assignees: previousIds,
                assigned_to_ids: previousIds,
                assigned_to: previousIds[0] ?? null,
              };
            });
          }

          alert(
            data?.detail ||
              data?.error ||
              data?.message ||
              `Failed to update assignees (${response.status}).`
          );
          return false;
        }

        // Ignore stale responses from earlier clicks.
        if (requestId === assigneeRequestIdRef.current) {
          const responseTicket =
            data?.ticket && typeof data.ticket === "object"
              ? { ...data, ...data.ticket }
              : data;

          if (responseTicket && typeof responseTicket === "object") {
            setTicket((previous) => ({
              ...previous,
              ...responseTicket,
              assignees: cleanIds,
              assigned_to_ids: cleanIds,
              assigned_to:
                responseTicket.assigned_to ?? cleanIds[0] ?? null,
              status: normalizeStatus(
                responseTicket.status ?? previous?.status
              ),
              priority: normalizePriority(
                responseTicket.priority ?? previous?.priority
              ),
            }));
          }
        }

        return true;
      } catch (error) {
        console.error("Error updating assignees:", error);

        if (requestId === assigneeRequestIdRef.current) {
          pickerAssigneeIdsRef.current = previousIds;
          setPickerAssigneeIds(previousIds);
          setTicket((previous) => {
            if (!previous) return previous;
            return {
              ...previous,
              assignees: previousIds,
              assigned_to_ids: previousIds,
              assigned_to: previousIds[0] ?? null,
            };
          });
        }

        alert("Network error while updating assignees.");
        return false;
      } finally {
        if (requestId === assigneeRequestIdRef.current) {
          setAssigneeSaving(false);
        }
      }
    },
    [ticket, auth, assignmentReason]
  );

  const toggleAssignee = useCallback(
    (employeeId: number) => {
      const currentIds = pickerAssigneeIdsRef.current;
      const nextIds = currentIds.includes(employeeId)
        ? currentIds.filter((id) => id !== employeeId)
        : [...currentIds, employeeId];

      pickerAssigneeIdsRef.current = nextIds;
      setPickerAssigneeIds(nextIds);
      void saveAssignees(nextIds, currentIds);
    },
    [saveAssignees]
  );

  const removeAssignee = useCallback(
    (employeeId: number) => {
      const currentIds = [...pickerAssigneeIdsRef.current];
      const nextIds = currentIds.filter(
        (id) => id !== employeeId
      );

      pickerAssigneeIdsRef.current = nextIds;
      setPickerAssigneeIds(nextIds);
      void saveAssignees(nextIds, currentIds);
    },
    [saveAssignees]
  );

  /* =======================================================
     ADMIN DETECTION
     ======================================================= */

  const isAdminUser = useMemo(() => {
    const user = (auth as any)?.user;

    if (!user) {
      return false;
    }

    /*
     * Employees are never admins.
     */
    if (
      user?.employee_id ||
      user?.employee
    ) {
      return false;
    }

    /*
     * Explicit Django admin flags.
     */
    if (
      user?.is_staff === true ||
      user?.is_superuser === true ||
      user?.is_admin === true ||
      user?.isAdmin === true
    ) {
      return true;
    }

    /*
     * Role-based check.
     */
    const roleValues = [
      user?.role,
      user?.user_type,
      user?.userType,
      user?.usertype?.name,
      user?.userType?.name,
      user?.type,
    ]
      .filter(Boolean)
      .map((value) =>
        String(value)
          .trim()
          .toLowerCase()
      );

    if (
      roleValues.includes("admin") ||
      roleValues.includes(
        "administrator"
      ) ||
      roleValues.includes("staff") ||
      roleValues.includes("superuser")
    ) {
      return true;
    }

    /*
     * Admin dashboard users normally have
     * no employee_id.
     */
    if (
      !user.employee_id &&
      !user.employee &&
      user.id
    ) {
      return true;
    }

    return false;
  }, [auth]);

  /* =======================================================
     LOAD TICKET
     ======================================================= */

  const loadTicket = useCallback(
    async () => {
      if (!ticketId) {
        return;
      }

      setLoading(true);

      try {
        const response =
          await auth.authFetch(
            `${API_URL}/api/employee-tickets/${ticketId}/`,
            {
              method: "GET",
            }
          );

        if (!response.ok) {
          console.error(
            "Failed to load ticket:",
            response.status
          );

          return;
        }

        const data =
          await response.json();

        const ticketData =
          data?.ticket &&
          typeof data.ticket ===
            "object"
            ? {
                ...data,
                ...data.ticket,
              }
            : data;

        const normalized = {
          ...ticketData,

          id: Number(
            ticketData.id ??
              ticketData.ticket_id
          ),

          status:
            normalizeStatus(
              ticketData.status
            ),

          priority:
            normalizePriority(
              ticketData.priority
            ),
        };

        setTicket(normalized);
      } catch (error) {
        console.error(
          "Error loading ticket:",
          error
        );
      } finally {
        setLoading(false);
      }
    },
    [ticketId, auth]
  );

  /* =======================================================
     LOAD EMPLOYEES
     ======================================================= */

  useEffect(() => {
    const loadEmployees =
      async () => {
        try {
          const response =
            await auth.authFetch(
              `${API_URL}/api/employees/`,
              {
                method: "GET",
              }
            );

          if (!response.ok) {
            return;
          }

          const data =
            await response.json();

          const result =
            Array.isArray(data)
              ? data
              : Array.isArray(
                    data?.results
                  )
                ? data.results
                : [];

          setEmployees(
            result.filter(
              (employee: any) =>
                employee?.id
            )
          );
        } catch (error) {
          console.error(
            "Error loading employees:",
            error
          );
        }
      };

    loadEmployees();
  }, [auth]);

  /* =======================================================
     LOAD COMMENTS
     ======================================================= */

  const loadComments =
    useCallback(
      async (id: number) => {
        setCommentsLoading(true);

        try {
          const endpoints = [
            `${API_URL}/api/employee-tickets/${id}/comments/`,
            `${API_URL}/api/employee-ticket-comments/?ticket=${id}`,
          ];

          for (const endpoint of endpoints) {
            const response =
              await auth.authFetch(
                endpoint,
                {
                  method: "GET",
                }
              );

            if (!response.ok) {
              continue;
            }

            const data =
              await response.json();

            let result: any[] = [];

            if (Array.isArray(data)) {
              result = data;
            } else if (
              Array.isArray(
                data?.results
              )
            ) {
              result = data.results;
            } else if (
              Array.isArray(
                data?.comments
              )
            ) {
              result =
                data.comments;
            } else if (
              Array.isArray(
                data?.ticket_comments
              )
            ) {
              result =
                data.ticket_comments;
            } else if (
              Array.isArray(
                data?.data
              )
            ) {
              result = data.data;
            } else if (
              data &&
              typeof data === "object"
            ) {
              const wrapped =
                Array.isArray(
                  data.comment
                )
                  ? data.comment
                  : Array.isArray(
                        data.comments
                      )
                    ? data.comments
                    : Array.isArray(
                          data.ticket
                        )
                      ? data.ticket
                      : null;

              if (wrapped) {
                result = wrapped;
              } else if (
                data.comment &&
                typeof data.comment ===
                  "object"
              ) {
                result = [
                  data.comment,
                ];
              }
            }

            const normalized =
              result
                .map(
                  (
                    comment,
                    index
                  ) =>
                    normalizeCommentEntry(
                      comment,
                      index
                    )
                )
                .filter(
                  (
                    comment
                  ): comment is TicketComment =>
                    Boolean(comment)
                );

            setComments(
              normalized
            );

            return;
          }

          setComments([]);
        } catch (error) {
          console.error(
            "Error loading comments:",
            error
          );

          setComments([]);
        } finally {
          setCommentsLoading(
            false
          );
        }
      },
      [auth]
    );

  /* =======================================================
     INITIAL DATA
     ======================================================= */

  useEffect(() => {
    if (ticketId) {
      loadTicket();
      loadComments(ticketId);
    }
  }, [
    ticketId,
    loadTicket,
    loadComments,
  ]);

  /* =======================================================
     UPDATE TICKET
     ======================================================= */

  const updateTicket =
    useCallback(
      async (
        payload: Record<
          string,
          any
        >
      ) => {
        if (!ticket) {
          return false;
        }

        setSaving(true);

        try {
          const response =
            await auth.authFetch(
              `${API_URL}/api/employee-tickets/${ticket.id}/`,
              {
                method: "PATCH",
                headers: {
                  "Content-Type":
                    "application/json",
                },
                body: JSON.stringify(
                  payload
                ),
              }
            );

          const data =
            await response
              .json()
              .catch(
                () => null
              );

          if (!response.ok) {
            alert(
              data?.detail ||
                data?.error ||
                "Failed to update ticket."
            );

            return false;
          }

          const updated =
            data?.ticket &&
            typeof data.ticket ===
              "object"
              ? {
                  ...data,
                  ...data.ticket,
                }
              : data;

          const normalized = {
            ...updated,

            id: Number(
              updated?.id ??
                ticket.id
            ),

            status:
              normalizeStatus(
                updated?.status
              ),

            priority:
              normalizePriority(
                updated?.priority
              ),
          };

          setTicket((previous) => ({
            ...previous,
            ...normalized,
          }));

          return true;
        } catch (error) {
          console.error(
            "Error updating ticket:",
            error
          );

          alert(
            "Network error while updating ticket."
          );

          return false;
        } finally {
          setSaving(false);
        }
      },
      [ticket, auth]
    );

  /* =======================================================
     CHANGE STATUS
     ======================================================= */

  const changeStatus =
    useCallback(
      async (
        status: TicketStatus
      ) => {
        await updateTicket({
          status,
        });
      },
      [updateTicket]
    );

  /* =======================================================
     CHANGE PRIORITY
     ======================================================= */

  const changePriority =
    useCallback(
      async (
        priority: TicketPriority
      ) => {
        await updateTicket({
          priority,
        });
      },
      [updateTicket]
    );

  /* =======================================================
     COMMENT AUTHOR
     IMPORTANT:
     Never use currentUserDisplayName as fallback.
     ======================================================= */

  const getCommentAuthorLabel = (
  comment: TicketComment
) => {
  // Backend's author_name is the logged-in user's name.
  if (comment?.author_name?.trim()) {
    return comment.author_name.trim();
  }

  // Fallback to the author object if available.
  const authorObj = comment?.author;

  if (
    authorObj &&
    typeof authorObj === "object"
  ) {
    const name =
      (authorObj as any)?.name ||
      (authorObj as any)?.username ||
      (authorObj as any)?.full_name ||
      "";

    if (String(name).trim()) {
      return String(name).trim();
    }
  }

  // Legacy fallback.
  if (comment?.employee_name?.trim()) {
    return comment.employee_name.trim();
  }

  return "Unknown";
};

  /* =======================================================
     COPY COMMENT LINK
     ======================================================= */

  const copyCommentLink =
    (
      commentId:
        | number
        | undefined
    ) => {
      if (
        !commentId ||
        !ticket
      ) {
        return;
      }

      const url = `${
        typeof window !==
        "undefined"
          ? window.location.origin
          : ""
      }${
        typeof window !==
        "undefined"
          ? window.location.pathname
          : ""
      }#comment-${commentId}`;

      navigator.clipboard.writeText(
        url
      );

      setOpenMenuId(null);
    };

  /* =======================================================
     COPY COMMENT MARKDOWN
     ======================================================= */

  const copyCommentMarkdown =
    (
      comment: TicketComment
    ) => {
      const author =
        getCommentAuthorLabel(
          comment
        );

      const text = `> ${
        comment.text
          ?.split("\n")
          .join("\n> ") ||
        ""
      }`;

      const markdown =
        `**${author}** commented:\n${text}`;

      navigator.clipboard.writeText(
        markdown
      );

      setOpenMenuId(null);
    };

  /* =======================================================
     QUOTE REPLY
     ======================================================= */

  const quoteReply = (
    comment: TicketComment
  ) => {
    const author =
      getCommentAuthorLabel(
        comment
      );

    const quoted =
      `> **${author}** wrote:\n> ${
        comment.text
          ?.split("\n")
          .join("\n> ") ||
        ""
      }`;

    setCommentDraft(
      (previous) =>
        previous
          ? `${previous}\n\n${quoted}`
          : quoted
    );

    setCommentTab("write");

    setOpenMenuId(null);

    setTimeout(() => {
      if (commentTextareaRef.current) {
        commentTextareaRef.current.focus();
        commentTextareaRef.current.scrollIntoView({
          behavior: "smooth",
        });
      } else {
        document
          .querySelector(
            'textarea[placeholder="Write a comment..."]'
          )
          ?.scrollIntoView({
            behavior:
              "smooth",
          });
      }
    }, 100);
  };

  /* =======================================================
     UPDATE COMMENT
     ======================================================= */

 const updateComment = useCallback(
  async (
    commentId: number | undefined,
    nextText: string
  ) => {
    if (!commentId || !ticket) {
      return false;
    }

    const trimmedText = nextText.trim();

    if (!trimmedText) {
      alert("Comment text cannot be empty.");
      return false;
    }

    setCommentUpdateSaving(true);

    try {
      const response = await auth.authFetch(
        `${API_URL}/api/employee-ticket-comments/${commentId}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: trimmedText,
          }),
        }
      );

      const rawResponse = await response.text();

      let data: any = null;

      try {
        data = rawResponse
          ? JSON.parse(rawResponse)
          : null;
      } catch {
        data = null;
      }

      if (!response.ok) {
        console.error(
          "Comment update failed:",
          response.status,
          rawResponse
        );

        alert(
          data?.detail ||
            data?.error ||
            data?.message ||
            rawResponse ||
            `Failed to update comment (${response.status}).`
        );

        return false;
      }

      const updatedText =
        typeof data?.text === "string" &&
        data.text.trim()
          ? data.text.trim()
          : trimmedText;

      setComments((prev) =>
        prev.map((item) =>
          item.id === commentId
            ? {
                ...item,
                text: updatedText,
              }
            : item
        )
      );

      setEditingCommentId(null);
      setEditingCommentText("");
      setOpenMenuId(null);

      return true;
    } catch (error) {
      console.error(
        "Error updating comment:",
        error
      );

      alert(
        "Network error while updating comment."
      );

      return false;
    } finally {
      setCommentUpdateSaving(false);
    }
  },
  [ticket, auth]
);

  /* =======================================================
     DELETE COMMENT
     ======================================================= */

  const deleteComment =
    useCallback(
      async (
        commentId:
          | number
          | undefined
      ) => {
        if (
          !commentId ||
          !ticket ||
          !window.confirm(
            "Are you sure you want to delete this comment?"
          )
        ) {
          return;
        }

        try {
          const response =
            await auth.authFetch(
              `${API_URL}/api/employee-ticket-comments/${commentId}/`,
              {
                method: "DELETE",
              }
            );

          if (response.ok) {
            setComments(
              (previous) =>
                previous.filter(
                  (comment) =>
                    comment.id !==
                    commentId
                )
            );

            setOpenMenuId(
              null
            );
          } else {
            alert(
              "Failed to delete comment"
            );
          }
        } catch (error) {
          console.error(
            "Error deleting comment:",
            error
          );

          alert(
            "Error deleting comment"
          );
        }
      },
      [ticket, auth]
    );

  /* =======================================================
     FORMATTING HELPER FOR GITHUB-STYLE COMMENT TOOLBAR
     ======================================================= */

  const applyMarkdown = (action: string) => {
    const textarea = commentTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const val = commentDraft;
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
    setCommentDraft(updated);

    requestAnimationFrame(() => {
      if (commentTextareaRef.current) {
        commentTextareaRef.current.focus();
        commentTextareaRef.current.setSelectionRange(selectStart, selectEnd);
      }
    });
  };

  /* =======================================================
     ADD COMMENT
     ======================================================= */

  const addComment =
    useCallback(async () => {
      if (!ticket) {
        return;
      }

      const text =
        commentDraft.trim();

      if (
        !text &&
        attachedFiles.length ===
          0
      ) {
        return;
      }

      setCommentSaving(
        true
      );

      try {
        const formData =
          new FormData();

        formData.append(
          "ticket",
          String(ticket.id)
        );

        if (text) {
          formData.append(
            "text",
            text
          );
        }

        attachedFiles.forEach(
          (file) => {
            formData.append(
              "files",
              file
            );
          }
        );

        const response =
          await auth.authFetch(
            `${API_URL}/api/employee-tickets/${ticket.id}/comments/`,
            {
              method: "POST",
              body: formData,
            }
          );

        if (response.ok) {
          setCommentDraft(
            ""
          );

          setCommentTab(
            "write"
          );

          setAttachedFiles(
            []
          );

          await loadComments(
            ticket.id
          );

          return;
        }

        const errorData =
          await response
            .json()
            .catch(
              () => null
            );

        const errorMessage =
          errorData?.detail ||
          errorData?.error ||
          (typeof errorData ===
          "object"
            ? Object.values(
                errorData || {}
              )
                .flat()
                .join(" ")
            : "") ||
          `Request failed (${response.status}).`;

        alert(
          `Failed to add comment: ${errorMessage}`
        );
      } catch (error) {
        console.error(
          "Error adding comment:",
          error
        );

        alert(
          "Network error while adding comment."
        );
      } finally {
        setCommentSaving(
          false
        );
      }
    }, [
      ticket,
      commentDraft,
      attachedFiles,
      auth,
      loadComments,
    ]);

  /* =======================================================
     LOADING
     ======================================================= */

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />

          <p className="text-sm text-gray-500">
            Loading ticket...
          </p>
        </div>
      </div>
    );
  }

  /* =======================================================
     TICKET NOT FOUND
     ======================================================= */

  if (!ticket) {
    return (
      <div className="min-h-screen bg-white text-slate-800">
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 pb-12 pt-24 md:pt-28 lg:px-6">
          <Link
            href={backHref}
            id="ticket-not-found-back-button"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />

            <span>
              {isFromProject ? "Back to Private Project" : "Back to Tickets"}
            </span>
          </Link>

          <Card className="border-red-200 bg-red-50 p-6">
            <p className="text-center text-red-700">
              Ticket not found.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  /* =======================================================
     NORMALIZED VALUES
     ======================================================= */

  const normalizedStatus =
    normalizeStatus(
      ticket.status
    );

  const normalizedPriority =
    normalizePriority(
      ticket.priority
    );

  /* =======================================================
     MAIN UI
     ======================================================= */

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <div className="mx-auto max-w-[1280px] px-4 pb-12 pt-24 md:pt-28 lg:px-6">

        {/* =================================================
            TOP NAVIGATION
            ================================================= */}

        <div className="mb-6 flex items-center justify-between gap-4">

          {/* BACK BUTTON */}

          <Link
            href={backHref}
            id="ticket-back-button"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-2 w-4 shrink-0" />

            <span>
              {isFromProject ? "Back to Private Project" : "Back to Tickets"}
            </span>
          </Link>

          {/* TICKET ACTIONS */}

          <div className="flex items-center gap-1">

            <div className="flex items-center gap-2">

              <Badge
                variant="outline"
                className={`${statusClass(
                  normalizedStatus
                )} px-3 py-1 text-[11px] font-semibold uppercase tracking-wide`}
              >
                {statusLabel(
                  normalizedStatus
                )}
              </Badge>

              <Badge
                variant="outline"
                className={`${priorityClass(
                  normalizedPriority
                )} px-2 py-1 text-[11px] font-semibold uppercase tracking-wide`}
              >
                {normalizedPriority}
              </Badge>

              {ticket.project?.name ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                  <Briefcase className="h-3 w-3" />
                  {ticket.project.name}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  No Project
                </span>
              )}

            </div>
          </div>
        </div>

        {/* =================================================
            TICKET CONTENT
            ================================================= */}

        <div className="rounded-2xl bg-white shadow-none">

          {/* STATUS HEADER */}

          <div className="border-b border-slate-200 bg-white px-5 py-4">
            <div className="flex items-center gap-2 text-sm">

              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-emerald-200 bg-emerald-100 text-[10px] font-bold text-emerald-700">
                {normalizedStatus ===
                "closed"
                  ? "C"
                  : normalizedStatus ===
                      "resolved"
                    ? "R"
                    : "O"}
              </span>

              <span className="text-slate-700">
                {statusLabel(
                  normalizedStatus
                )}
              </span>

            </div>
          </div>

          <div className="grid gap-6 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_300px]">

            {/* =================================================
                MAIN CONTENT
                ================================================= */}

            <div className="min-w-0">

             
              {/* =================================================
                  TICKET NUMBER
                  ================================================= */}

              <div className="mb-5 flex items-center gap-3 text-[12px] uppercase tracking-[0.12em] text-slate-500">

                <span className="font-semibold text-slate-600">
                  {ticket.ticket_number ||
                    `#${ticket.id}`}
                </span>

              </div>

              {/* =================================================
                  TITLE
                  ================================================= */}

              <h1 className="mb-3 text-3xl font-black tracking-tight text-slate-900">
                {ticket.title}
              </h1>

              {ticket.category && (
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                    {ticket.category}
                  </span>
                </div>
              )}

              {/* =================================================
                  ORIGINAL ISSUE DESCRIPTION
                  This is NOT a comment.
                  ================================================= */}

              <div className="xl border border-slate-200 bg-slate-50">

                <div className="border-b border-slate-200 px-5 py-4">

                  <div className="flex items-center justify-between gap-2">

                    <div className="flex items-center gap-2 text-[15px] text-slate-700">

                      <div className="flex h-8 w-8 items-center justify-center full bg-slate-200 text-xs font-semibold text-slate-700">
                        {(
                          getTicketCreatorLabel(
                            ticket
                          ).charAt(0) ||
                          "U"
                        ).toUpperCase()}
                      </div>

                      <span className="font-bold text-slate-900">
                        {getTicketCreatorLabel(
                          ticket
                        )}
                      </span>

                      <span className="text-slate-600">
                        Created the Ticket
                      </span>

                      <span className="text-slate-500">
                        {formatDate(
                          ticket.created_at
                        )}
                      </span>

                    </div>

                    <div className="flex items-center gap-2 text-slate-500">

                      <span className="full border border-slate-300 bg-white px-2 py-0.5 text-[10px] uppercase tracking-wide">
                        Issue
                      </span>

                    </div>
                  </div>
                </div>

                <div className="px-5 py-5">

                  <div className="whitespace-pre-wrap text-[15px] font-medium leading-7 text-slate-800">
                    {ticket.description || "No description provided."}
                  </div>

                </div>
              </div>

              {/* =================================================
                  COMMENTS
                  ================================================= */}

              <div className="mt-6 space-y-4">

                {commentsLoading ? (
                  <div className="xl border border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">

                    <RefreshCw className="mx-auto mb-2 h-4 w-4 animate-spin" />

                    Loading comments...

                  </div>
                ) : comments.length ===
                  0 ? (
                  <div className="xl border border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
                    No comments yet.
                  </div>
                ) : (
                  comments.map(
                    (
                      comment,
                      index
                    ) => {

                      const authorLabel =
                        getCommentAuthorLabel(
                          comment
                        );

                      return (
                        <div
                          key={
                            comment.id ??
                            index
                          }
                          className="relative overflow-visible xl border border-slate-200 bg-slate-50"
                          id={`comment-${comment.id}`}
                        >

                          {/* COMMENT HEADER */}

                          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 text-sm text-slate-700">

                            <div className="flex items-center gap-2">

                              {/* AUTHOR AVATAR */}

                              <div className="flex h-7 w-7 items-center justify-center full bg-slate-200 text-[10px] font-semibold text-slate-700">
                                {(
                                  authorLabel
                                    .charAt(
                                      0
                                    ) ||
                                  "U"
                                ).toUpperCase()}
                              </div>

                              {/* AUTHOR */}

                              <span className="font-semibold text-slate-900">
                                {
                                  authorLabel
                                }
                              </span>

                              <span className="text-slate-500">
                                commented
                              </span>

                            </div>

                            {/* COMMENT ACTIONS */}

                            <div className="flex items-center gap-2">

                              <span className="text-slate-500">
                                {formatDate(
                                  comment.created_at ||
                                    comment.createdAt
                                )}
                              </span>

                              <div className="relative">

                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenMenuId(
                                      openMenuId ===
                                        comment.id
                                        ? null
                                        : comment.id ??
                                            null
                                    )
                                  }
                                  className="p-1 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900"
                                  title="More actions"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </button>

                                {openMenuId ===
                                  comment.id && (
                                  <div className="absolute right-0 top-full z-50 mt-2 min-w-48 rounded-lg border border-slate-200 bg-white shadow-xl">

                                    {/* COPY LINK */}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        copyCommentLink(
                                          comment.id
                                        )
                                      }
                                      className="flex w-full items-center gap-2 border-b border-slate-100 px-4 py-2 text-left text-sm text-slate-900 hover:bg-slate-100"
                                    >
                                      Copy link
                                    </button>

                                    {/* COPY MARKDOWN */}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        copyCommentMarkdown(
                                          comment
                                        )
                                      }
                                      className="flex w-full items-center gap-2 border-b border-slate-100 px-4 py-2 text-left text-sm text-slate-900 hover:bg-slate-100"
                                    >
                                      Copy Markdown
                                    </button>

                                    {/* QUOTE */}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        quoteReply(
                                          comment
                                        )
                                      }
                                      className="flex w-full items-center gap-2 border-b border-slate-100 px-4 py-2 text-left text-sm text-slate-900 hover:bg-slate-100"
                                    >
                                      Quote reply
                                    </button>

                                    {/* ADMIN EDIT */}

                                    {isAdminUser && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingCommentId(
                                            comment.id ??
                                              null
                                          );

                                          setEditingCommentText(
                                            comment.text ||
                                              ""
                                          );

                                          setOpenMenuId(
                                            null
                                          );
                                        }}
                                        className="flex w-full items-center gap-2 border-b border-slate-100 px-4 py-2 text-left text-sm text-slate-900 hover:bg-slate-100"
                                      >
                                        <Pencil className="h-4 w-4 text-slate-500" />

                                        Edit
                                      </button>
                                    )}

                                    {/* ADMIN DELETE */}

                                    {isAdminUser && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(
                                            null
                                          );

                                          deleteComment(
                                            comment.id
                                          );
                                        }}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                      >
                                        <Trash2 className="h-4 w-4 text-red-500" />

                                        Delete
                                      </button>
                                    )}


                                  </div>
                                )}

                              </div>
                            </div>
                          </div>

                          {/* =================================================
                              COMMENT EDIT
                              ================================================= */}

                          {editingCommentId ===
                          comment.id ? (
                            <div className="space-y-3 px-5 py-5">

                              <Textarea
                                value={
                                  editingCommentText
                                }
                                onChange={(
                                  event
                                ) =>
                                  setEditingCommentText(
                                    event
                                      .target
                                      .value
                                  )
                                }
                                disabled={
                                  commentUpdateSaving
                                }
                                placeholder="Edit comment..."
                                className="min-h-[110px] border border-slate-300 bg-white text-[15px] font-medium text-slate-900 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-blue-500"
                              />

                              <div className="flex items-center justify-end gap-2">

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={
                                    commentUpdateSaving
                                  }
                                  onClick={() => {
                                    setEditingCommentId(
                                      null
                                    );

                                    setEditingCommentText(
                                      ""
                                    );
                                  }}
                                  className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                >
                                  Cancel
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={
                                    commentUpdateSaving ||
                                    !editingCommentText.trim()
                                  }
                                  onClick={async () => {
                                    await updateComment(
                                      comment.id,
                                      editingCommentText
                                    );
                                  }}
                                  className="bg-blue-600 text-white hover:bg-blue-700"
                                >
                                  {commentUpdateSaving ? (
                                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    <Save className="mr-2 h-4 w-4" />
                                  )}

                                  Save
                                </Button>

                              </div>
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap px-5 py-5 text-[15px] leading-7 text-slate-700">
                              {typeof comment.text ===
                              "string"
                                ? comment.text
                                : JSON.stringify(
                                    comment.text ??
                                      ""
                                  )}
                            </div>
                          )}

                          {/* =================================================
                              COMMENT ATTACHMENTS
                              ================================================= */}

                          {comment.attachments &&
                            comment.attachments.length >
                              0 && (
                              <div className="border-t border-slate-200 px-5 py-4">

                                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                  Attachments
                                </div>

                                <div className="flex flex-wrap gap-3">

                                  {comment.attachments.map(
                                    (
                                      attachment,
                                      attachmentIndex
                                    ) => {
                                      const fileUrl = resolveMediaUrl(
                                        attachment.file_url,
                                        ""
                                      );

                                      const fileName =
                                        attachment.file_name ||
                                        `Attachment ${
                                          attachmentIndex +
                                          1
                                        }`;

                                      const isImage =
                                        /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(
                                          fileName
                                        ) ||
                                        /image\//i.test(
                                          fileUrl
                                        );

                                      return (
                                        <div
                                          key={`${attachment.id ?? attachmentIndex}-${fileName}`}
                                          className="overflow-hidden  border border-slate-300 bg-white"
                                        >
                                          {isImage &&
                                          fileUrl ? (
                                            <a
                                              href={
                                                fileUrl
                                              }
                                              target="_blank"
                                              rel="noreferrer"
                                              className="block"
                                            >
                                              <img
                                                src={
                                                  fileUrl
                                                }
                                                alt={
                                                  fileName
                                                }
                                                className="h-28 w-28 object-cover"
                                              />
                                            </a>
                                          ) : (
                                            <a
                                              href={
                                                fileUrl ||
                                                "#"
                                              }
                                              target={
                                                fileUrl
                                                  ? "_blank"
                                                  : undefined
                                              }
                                              rel="noreferrer"
                                              className="inline-flex max-w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:text-blue-700"
                                            >
                                              <Paperclip className="h-3.5 w-3.5" />

                                              <span className="truncate">
                                                {
                                                  fileName
                                                }
                                              </span>
                                            </a>
                                          )}
                                        </div>
                                      );
                                    }
                                  )}

                                </div>
                              </div>
                            )}

                        </div>
                      );
                    }
                  )
                )}

              </div>

              {/* =================================================
                  ADD COMMENT
                  ================================================= */}

              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-xs">

                {/* GitHub-style Comment Box */}
                <div className="mb-3 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-2xs transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500">
                  {/* Header Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-1.5">
                    {/* Mode Tabs */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setCommentTab("write")}
                        className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                          commentTab === "write"
                            ? "border border-slate-200/80 bg-white text-slate-900 shadow-2xs"
                            : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                        }`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setCommentTab("preview")}
                        className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                          commentTab === "preview"
                            ? "border border-slate-200/80 bg-white text-slate-900 shadow-2xs"
                            : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-900"
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                    </div>

                    {/* Formatting Actions (Visible in Write mode) */}
                    {commentTab === "write" && (
                      <div className="flex flex-wrap items-center gap-0.5">
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("heading")}
                          title="Add heading (###)"
                          aria-label="Add heading"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <Heading className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("bold")}
                          title="Add bold text (**bold**)"
                          aria-label="Add bold text"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <Bold className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("italic")}
                          title="Add italic text (*italic*)"
                          aria-label="Add italic text"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <Italic className="h-3.5 w-3.5" />
                        </button>

                        <div className="mx-1 h-3.5 w-px bg-slate-300" />

                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("quote")}
                          title="Insert quote (> quote)"
                          aria-label="Insert quote"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <Quote className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("code")}
                          title="Insert inline code (`code`)"
                          aria-label="Insert inline code"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <Code className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("codeblock")}
                          title="Insert code block (```)"
                          aria-label="Insert code block"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <Code2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("link")}
                          title="Insert link ([text](url))"
                          aria-label="Insert link"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                        </button>

                        <div className="mx-1 h-3.5 w-px bg-slate-300" />

                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("ul")}
                          title="Add bulleted list (- item)"
                          aria-label="Add bulleted list"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <List className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("ol")}
                          title="Add numbered list (1. item)"
                          aria-label="Add numbered list"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
                        >
                          <ListOrdered className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyMarkdown("task")}
                          title="Add task checklist (- [ ] task)"
                          aria-label="Add task checklist"
                          className="rounded p-1.5 text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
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
                      value={commentDraft}
                      onChange={(event) => setCommentDraft(event.target.value)}
                      placeholder="Write a comment..."
                      rows={4}
                      className="min-h-[120px] w-full resize-y rounded-none border-0 bg-white p-3.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-500 focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                  ) : (
                    <div className="max-h-[350px] min-h-[120px] overflow-y-auto bg-white p-4 text-sm text-slate-800">
                      {commentDraft.trim() ? (
                        <div className="text-sm leading-relaxed text-slate-800">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              p: ({ node, ...props }) => (
                                <p className="mb-2 whitespace-pre-wrap leading-relaxed last:mb-0" {...props} />
                              ),
                              h1: ({ node, ...props }) => (
                                <h1 className="mb-1.5 mt-2.5 text-base font-bold text-slate-900" {...props} />
                              ),
                              h2: ({ node, ...props }) => (
                                <h2 className="mb-1 mt-2 text-sm font-bold text-slate-900" {...props} />
                              ),
                              h3: ({ node, ...props }) => (
                                <h3 className="mb-1 mt-1.5 text-xs font-bold text-slate-900" {...props} />
                              ),
                              ul: ({ node, ...props }) => (
                                <ul className="my-1.5 list-disc space-y-0.5 pl-5 text-slate-700" {...props} />
                              ),
                              ol: ({ node, ...props }) => (
                                <ol className="my-1.5 list-decimal space-y-0.5 pl-5 text-slate-700" {...props} />
                              ),
                              li: ({ node, ...props }) => (
                                <li className="leading-relaxed" {...props} />
                              ),
                              blockquote: ({ node, ...props }) => (
                                <blockquote className="my-2 rounded-r border-l-4 border-slate-300 bg-slate-50 py-1 pl-3 italic text-slate-600" {...props} />
                              ),
                              code: ({ node, inline, ...props }: { node?: any; inline?: boolean; [key: string]: any }) =>
                                inline ? (
                                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-slate-800" {...props} />
                                ) : (
                                  <code className="my-2 block overflow-x-auto rounded bg-slate-100 p-2.5 font-mono text-xs text-slate-800" {...props} />
                                ),
                              a: ({ node, ...props }) => (
                                <a className="text-blue-600 underline hover:text-blue-800" target="_blank" rel="noreferrer" {...props} />
                              ),
                            }}
                          >
                            {commentDraft}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p className="py-6 text-center text-xs italic text-slate-400">Nothing to preview</p>
                      )}
                    </div>
                  )}
                </div>

                {/* ATTACHED FILES */}

                {attachedFiles.length >
                  0 && (
                  <div className="mt-3 flex flex-wrap gap-2">

                    {attachedFiles.map(
                      (
                        file,
                        index
                      ) => (
                        <div
                          key={`${file.name}-${index}`}
                          className="inline-flex items-center gap-2 full border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700"
                        >
                          <span className="max-w-[180px] truncate">
                            {
                              file.name
                            }
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              setAttachedFiles(
                                (
                                  previous
                                ) =>
                                  previous.filter(
                                    (
                                      _,
                                      fileIndex
                                    ) =>
                                      fileIndex !==
                                      index
                                  )
                              )
                            }
                            className="text-slate-500 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )
                    )}

                  </div>
                )}

                {/* COMMENT ACTIONS */}

                <div className="mt-4 flex items-center justify-between gap-3">

                  {/* ATTACH FILE */}

                  <label className="inline-flex cursor-pointer items-center gap-2  border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">

                    <Paperclip className="h-4 w-4" />

                    Attach files

                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        const files =
                          Array.from(
                            event
                              .target
                              .files ||
                              []
                          );

                        setAttachedFiles(
                          (
                            previous
                          ) => [
                            ...previous,
                            ...files,
                          ]
                        );

                        event.target.value =
                          "";
                      }}
                    />

                  </label>

                  {/* ADD COMMENT */}

                  <Button
                    type="button"
                    size="sm"
                    onClick={
                      addComment
                    }
                    disabled={
                      commentSaving ||
                      (!commentDraft.trim() &&
                        attachedFiles.length ===
                          0)
                    }
                    className="bg-green-600 text-white hover:bg-green-700"
                  >
                    {commentSaving ? (
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <MessageSquare className="mr-2 h-4 w-4" />
                    )}

                    Add Comment
                  </Button>

                </div>
              </div>
            </div>

            {/* =================================================
                SIDEBAR
                ================================================= */}

            <aside className="space-y-6 border-l border-slate-200 pl-5">

              {/* =================================================
                  PROJECT / MODE
                  ================================================= */}

              <div>
                <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-blue-800">
                  Project / Mode
                </div>

                <div className=" border border-slate-200 bg-white p-3">
                  {ticket.project?.name ? (
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-sm text-indigo-700">
                        <Briefcase className="h-4 w-4 shrink-0 text-indigo-600" />
                        <span>{ticket.project.name}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Project Ticket (Linked to project)
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-1.5 font-medium text-sm text-slate-700">
                        <span>No Project</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Direct Employee Ticket
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* =================================================
                  ASSIGNEES
                  ================================================= */}

              <div>

                <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-blue-800">
                  Assignees
                </div>

                <div className="border border-slate-200 bg-white p-3">

                  {/* CURRENT ASSIGNEES */}

                  {assigneeEntries.length >
                  0 ? (
                    <div className="flex flex-wrap gap-2">

                      {assigneeEntries.map(
                        (
                          assignee
                        ) => (
                          <span
                            key={`${assignee.id ?? "unassigned"}-${assignee.name}`}
                            className="inline-flex items-center gap-2 full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                          >

                            <span className="flex h-5 w-5 items-center justify-center full bg-blue-600 text-[10px] font-bold text-white">
                              {assignee.name
                                .charAt(
                                  0
                                )
                                .toUpperCase()}
                            </span>

                            {assignee.name}

                            {assignee.id && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  if (assignee.id) {
                                    removeAssignee(assignee.id);
                                  }
                                }}
                                className="full p-0.5 text-blue-500 hover:bg-blue-100 hover:text-blue-800"
                                title={`Remove ${assignee.name}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}

                          </span>
                        )
                      )}

                    </div>
                  ) : (
                    <div className="py-1 text-sm text-slate-500">
                      No one assigned
                    </div>
                  )}

                  {/* ADD ASSIGNEES */}

                  <div className="relative mt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const currentIds = [...selectedAssigneeIds];
                        pickerAssigneeIdsRef.current = currentIds;
                        setPickerAssigneeIds(currentIds);
                        setAssigneePickerOpen(true);
                      }}
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      Add assignee
                    </Button>

                    {assigneePickerOpen && (
                      <div className="absolute left-0 top-full z-50 mt-2 w-full min-w-[260px] border border-slate-200 bg-white p-2 shadow-xl">

                        <div className="mb-2 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Select assignees
                        </div>

                        <div className="max-h-64 overflow-y-auto">

                          {employees.map(
                            (
                              employee
                            ) => {
                              const employeeId =
                                Number(
                                  employee.id
                                );

                              const selected =
                                pickerAssigneeIds.includes(employeeId);

                              return (
                                <button
                                  key={
                                    employee.id
                                  }
                                  type="button"
                                  onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    toggleAssignee(employeeId);
                                  }}
                                  className="flex w-full items-center gap-3  px-3 py-2 text-left text-sm hover:bg-slate-50"
                                >

                                  {/* CHECKBOX */}

                                  <span
                                    className={`flex h-5 w-5 items-center justify-center rounded border ${
                                      selected
                                        ? "border-blue-600 bg-blue-600 text-white"
                                        : "border-slate-300 bg-white"
                                    }`}
                                  >
                                    {selected && (
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                    )}
                                  </span>

                                  {/* AVATAR */}

                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                                    {getEmployeeName(
                                      employee
                                    )
                                      .charAt(
                                        0
                                      )
                                      .toUpperCase()}
                                  </span>

                                  {/* EMPLOYEE */}

                                  <span className="min-w-0 flex-1">

                                    <span className="block truncate font-medium text-slate-900">
                                      {getEmployeeName(
                                        employee
                                      )}
                                    </span>

                                    {employee.employee_id && (
                                      <span className="block text-xs text-slate-500">
                                        {
                                          employee.employee_id
                                        }
                                      </span>
                                    )}

                                  </span>

                                </button>
                              );
                            }
                          )}

                        </div>
                        <div className="mt-2 flex justify-end border-t border-slate-100 pt-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setAssigneePickerOpen(false)}
                          >
                            Done
                          </Button>
                        </div>
                      </div>
                    )}

                  </div>

                </div>
              </div>

              {/* =================================================
                  STATUS
                  ================================================= */}

              <div className="border-t border-blue-200 pt-4">

                <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-blue-800">
                  Status
                </div>

                <select
                  value={
                    normalizedStatus
                  }
                  onChange={(event) =>
                    changeStatus(
                      event.target
                        .value as TicketStatus
                    )
                  }
                  className="h-11 w-full  border border-blue-800 bg-white px-3 text-[15px] font-medium text-slate-900 outline-none focus:border-blue-900"
                  disabled={
                    saving
                  }
                >
                  <option value="open">
                    Open
                  </option>

                  <option value="in_progress">
                    In Progress
                  </option>

                  <option value="resolved">
                    Resolved
                  </option>

                  <option value="closed">
                    Closed
                  </option>
                </select>

              </div>

              {/* =================================================
                  PRIORITY
                  ================================================= */}

              <div className="border-t border-blue-200 pt-4">

                <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-blue-800">
                  Priority
                </div>

                <select
                  value={
                    normalizedPriority
                  }
                  onChange={(event) =>
                    changePriority(
                      event.target
                        .value as TicketPriority
                    )
                  }
                  className="h-11 w-full  border border-blue-800 bg-white px-3 text-[15px] font-medium text-slate-900 outline-none focus:border-blue-900"
                  disabled={
                    saving
                  }
                >
                  <option value="low">
                    Low
                  </option>

                  <option value="medium">
                    Medium
                  </option>

                  <option value="high">
                    High
                  </option>

                  <option value="urgent">
                    Urgent
                  </option>
                </select>

              </div>

              {/* =================================================
                  ASSIGNMENT REASON
                  ================================================= */}

              <div className="border-t border-slate-200 pt-4">

                <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Assignment Reason
                </div>

                <Input
                  value={
                    assignmentReason
                  }
                  onChange={(event) =>
                    setAssignmentReason(
                      event.target
                        .value
                    )
                  }
                  placeholder="Assignment reason (optional)"
                  className="border border-blue-800 bg-white text-[15px] font-medium text-slate-900 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-blue-500"
                />

              </div>

              {/* =================================================
                  ASSIGNED AT
                  ================================================= */}

              {ticket.assigned_at && (
                <div className="border-t border-slate-200 pt-4">

                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Assigned At
                  </div>

                  <div className="text-sm text-slate-700">
                    {formatDate(
                      ticket.assigned_at
                    )}
                  </div>

                </div>
              )}


               {/* =================================================
                  QUICK ACTIONS
                  ================================================= */}

              <div className="border-t border-slate-200 pt-4">

                <div className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Quick Actions
                </div>

                <div className="grid grid-cols-2 gap-2">

                  {/* START */}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      changeStatus(
                        "in_progress"
                      )
                    }
                    disabled={
                      saving
                    }
                    className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <Clock className="mr-1.5 h-3.5 w-3.5" />

                    Start
                  </Button>

                  {/* RESOLVE */}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      changeStatus(
                        "resolved"
                      )
                    }
                    disabled={
                      saving
                    }
                    className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />

                    Resolve
                  </Button>

                  {/* CLOSE */}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      changeStatus(
                        "closed"
                      )
                    }
                    disabled={
                      saving
                    }
                    className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />

                    Close
                  </Button>

                  {/* REOPEN */}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      changeStatus(
                        "open"
                      )
                    }
                    disabled={
                      saving
                    }
                    className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    <AlertCircle className="mr-1.5 h-3.5 w-3.5" />

                    Reopen
                  </Button>

                </div>
              </div>


              {/* =================================================
                  ASSIGNMENT HISTORY
                  ================================================= */}

              <div className=" md border-t border-slate-200 pt-4">

                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Assignment History
                </div>

                {ticket.assignment_history
                  ?.length ? (
                  <div className="space-y-2">

                    {ticket.assignment_history.map(
                      (
                        history,
                        index
                      ) => (
                        <div
                          key={
                            history.id ??
                            index
                          }
                          className="border border-slate-200 bg-white p-3 text-xs text-slate-700"
                        >

                          <div className="flex items-center gap-2">

                            <UserPlus className="h-3.5 w-3.5 text-slate-500" />

                            <span className="font-medium text-slate-900">
                              {history.to_employee
                                ? getEmployeeLabel(
                                    Number(
                                      history.to_employee
                                    )
                                  )
                                : "Unassigned"}
                            </span>

                          </div>

                          {history.reason && (
                            <p className="mt-1 text-slate-600">
                              {
                                history.reason
                              }
                            </p>
                          )}

                          {history.at && (
                            <p className="mt-1 text-slate-500">
                              {formatDate(
                                history.at
                              )}
                            </p>
                          )}

                        </div>
                      )
                    )}

                  </div>
                ) : (
                  <div className="border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
                    No assignment history.
                  </div>
                )}

              </div>

             
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TicketDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-slate-500">
          <p className="text-sm font-medium">Loading ticket details...</p>
        </div>
      }
    >
      <TicketDetailPageContent />
    </Suspense>
  );
}