"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  UserRound,
  Edit3,
  Eye,
  Save,
} from "lucide-react";

import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import useAuth from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import AttendancePanel from "@/components/employee/AttendancePanel";

import {
  EmployeeDetailsModal,
  EmployeeModal,
} from "../../EmployeeModals";

function EmployeeDetailsContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const auth = useAuth("admin");

  const employeeId = String(params?.id || "");
  const isEditMode = searchParams.get("mode") === "edit";

  const [employee, setEmployee] = useState<any | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [overtimeRequests, setOvertimeRequests] = useState<any[]>([]);
  const [employeeDocuments, setEmployeeDocuments] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  /* =====================================================
     Navigation
  ===================================================== */

  const goBack = useCallback(() => {
    router.push("/admin1/dashboard");
  }, [router]);

  const goToViewMode = useCallback(() => {
    router.push(`/admin1/dashboard/employees/${employeeId}`);
  }, [router, employeeId]);

  /* =====================================================
     Fetch Project
  ===================================================== */

  const fetchProjectById = useCallback(
    async (projectId: string) => {
      try {
        const res = await auth.authFetch(
          `${API_URL}/api/private-projects/${projectId}/`,
          {
            method: "GET",
          }
        );

        if (!res.ok) {
          return null;
        }

        return await res.json();
      } catch (error) {
        console.error("Failed to fetch project:", error);
        return null;
      }
    },
    [auth]
  );

  /* =====================================================
     Reset Employee Password
  ===================================================== */

  const resetEmployeePassword = useCallback(
    async (id: string, newPassword: string) => {
      if (!newPassword?.trim()) {
        return;
      }

      const formData = new FormData();
      formData.append("password", newPassword.trim());

      const res = await auth.authFetch(
        `${API_URL}/api/employees/${id}/`,
        {
          method: "PATCH",
          body: formData,
        }
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);

        throw new Error(
          errorData?.detail ||
            errorData?.message ||
            "Failed to update password"
        );
      }
    },
    [auth]
  );

  /* =====================================================
     Update Employee
     
     This keeps the same API behavior as the existing
     EmployeeModal edit functionality.
  ===================================================== */

  const updateEmployee = useCallback(
    async (updatedData: any) => {
      if (!employee?.id) {
        return;
      }

      try {
        setSaving(true);

        const formatFieldError = (err: any): string => {
          if (!err) return "";

          if (typeof err === "string") {
            return err;
          }

          if (Array.isArray(err)) {
            return err.join(", ");
          }

          if (typeof err === "object") {
            const parts: string[] = [];

            Object.entries(err).forEach(([key, value]) => {
              const fieldName = key
                .replace(/_/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase());

              const valueString = Array.isArray(value)
                ? value.join(", ")
                : typeof value === "object"
                ? JSON.stringify(value)
                : String(value);

              parts.push(`${fieldName}: ${valueString}`);
            });

            return parts.join(" | ");
          }

          return String(err);
        };

        const formData = new FormData();

        Object.entries(updatedData || {}).forEach(
          ([key, value]) => {
            if (value === undefined || value === null) {
              return;
            }

            if (
              key === "joining_documents" ||
              key === "documents_submitted_to_admin" ||
              key === "created_at" ||
              key === "updated_at" ||
              key === "id"
            ) {
              return;
            }

            if (
              key === "profile_pic" ||
              key === "documents"
            ) {
              if (value instanceof File) {
                formData.append(key, value);
              }

              return;
            }

            if (key === "password") {
              if (value) {
                formData.append(
                  "password",
                  String(value).trim()
                );
              }

              return;
            }

            if (key === "private_project") {
              if (typeof value === "object" && value !== null) {
                const pId = (value as any).id;
                if (pId !== undefined && pId !== null && pId !== "") {
                  formData.append("private_project", String(pId));
                }
              } else if (value !== "") {
                formData.append("private_project", String(value));
              }
              return;
            }

            formData.append(
              key,
              String(value).trim()
            );
          }
        );

        const res = await auth.authFetch(
          `${API_URL}/api/employees/${employee.id}/`,
          {
            method: "PATCH",
            body: formData,
          },
          "admin"
        );

        const data = await res
          .json()
          .catch(() => null);

        if (res.ok && data?.id) {
          setEmployee(data);

          alert("Employee updated successfully!");

          /*
           * Stay on the same employee section but switch
           * back to View mode after successful update.
           */
          router.push(
            `/admin1/dashboard/employees/${employee.id}`
          );
        } else {
          console.error(
            "Failed to update employee:",
            data
          );

          const message =
            formatFieldError(data) ||
            "Failed to update employee.";

          alert(`Failed to update employee: ${message}`);
        }
      } catch (error) {
        console.error(
          "Error updating employee:",
          error
        );

        alert(
          "Error updating employee. Please try again."
        );
      } finally {
        setSaving(false);
      }
    },
    [auth, employee, router]
  );

  /* =====================================================
     Load Employee Data
  ===================================================== */

  useEffect(() => {
    if (!employeeId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadEmployeeData = async () => {
      setLoading(true);

      try {
        const [
          employeeRes,
          leaveRes,
          overtimeRes,
          docsRes,
          projectsRes,
        ] = await Promise.all([
          auth.authFetch(
            `${API_URL}/api/employees/${employeeId}/`,
            {
              method: "GET",
            }
          ),

          auth.authFetch(
            `${API_URL}/api/leave-requests/`,
            {
              method: "GET",
            }
          ),

          auth.authFetch(
            `${API_URL}/api/overtime-requests/`,
            {
              method: "GET",
            }
          ),

          auth.authFetch(
            `${API_URL}/api/employee-documents/`,
            {
              method: "GET",
            }
          ),

          auth.authFetch(
            `${API_URL}/api/private-projects/`,
            {
              method: "GET",
            }
          ),
        ]);

        if (cancelled) {
          return;
        }

        if (employeeRes.ok) {
          const employeeData =
            await employeeRes.json();

          setEmployee(
            employeeData || null
          );
        } else {
          console.error(
            "Failed to fetch employee:",
            employeeRes.status
          );

          setEmployee(null);
        }

        if (leaveRes.ok) {
          const data =
            await leaveRes.json();

          setLeaveRequests(
            Array.isArray(data)
              ? data
              : Array.isArray(data?.results)
              ? data.results
              : []
          );
        }

        if (overtimeRes.ok) {
          const data =
            await overtimeRes.json();

          setOvertimeRequests(
            Array.isArray(data)
              ? data
              : Array.isArray(data?.results)
              ? data.results
              : []
          );
        }

        if (docsRes.ok) {
          const data =
            await docsRes.json();

          setEmployeeDocuments(
            Array.isArray(data)
              ? data
              : Array.isArray(data?.results)
              ? data.results
              : []
          );
        }

        if (projectsRes.ok) {
          const data =
            await projectsRes.json();

          setProjects(
            Array.isArray(data)
              ? data
              : Array.isArray(data?.results)
              ? data.results
              : []
          );
        }
      } catch (error) {
        console.error(
          "Failed to load employee details:",
          error
        );

        if (!cancelled) {
          setEmployee(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadEmployeeData();

    return () => {
      cancelled = true;
    };
  }, [employeeId, auth]);

  /* =====================================================
     Loading
  ===================================================== */

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-24">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">

          <Button
            variant="outline"
            onClick={goBack}
            className="mb-6 gap-2 rounded-lg bg-white shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Employees
          </Button>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

            <div className="flex items-center gap-4">

              <div className="h-14 w-14 animate-pulse rounded-full bg-slate-200" />

              <div className="space-y-2">
                <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-64 animate-pulse rounded bg-slate-100" />
              </div>

            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">

              <div className="h-64 animate-pulse rounded-xl bg-slate-100" />

              <div className="h-64 animate-pulse rounded-xl bg-slate-100" />

            </div>

          </div>
        </div>
      </div>
    );
  }

  /* =====================================================
     Employee Not Found
  ===================================================== */

  if (!employee) {
    return (
      <div className="min-h-screen bg-slate-50 pt-24">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">

          <Button
            variant="outline"
            onClick={goBack}
            className="mb-6 gap-2 rounded-lg bg-white shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Employees
          </Button>

          <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="text-center">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                <UserRound className="h-8 w-8 text-slate-400" />
              </div>

              <h2 className="text-xl font-semibold text-slate-900">
                Employee not found
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                We couldn't load the requested employee details.
              </p>

              <Button
                onClick={goBack}
                className="mt-6 gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to Employees
              </Button>

            </div>
          </div>

        </div>
      </div>
    );
  }

  /* =====================================================
     Safe Employee Values
  ===================================================== */

  const employeeName =
    employee?.name ||
    employee?.full_name ||
    "Employee";

  const employeeDesignation =
    employee?.designation ||
    "Employee";

  const employeeStatus =
    employee?.status ||
    "Unknown";

  const employeeLocation =
    employee?.location ||
    "";

  const employeeCode =
    employee?.employee_id ||
    employee?.employeeId ||
    "-";

  const profilePic = resolveMediaUrl(
    employee?.profile_pic ||
      employee?.profile_picture ||
      employee?.profile_image ||
      null,
    ""
  );

  /* =====================================================
     EDIT MODE
  ===================================================== */

  if (isEditMode) {
    return (
      <div className="min-h-screen bg-slate-50 pt-24">

        <div className="mx-auto w-full max-w-[1600px] px-4 pb-10 sm:px-6 lg:px-8">

          {/* Back + Breadcrumb */}

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-2 text-sm">

              <button
                type="button"
                onClick={goBack}
                className="text-slate-500 transition-colors hover:text-slate-900"
              >
                Employees
              </button>

              <ChevronRight className="h-4 w-4 text-slate-400" />

              <span className="font-medium text-slate-700">
                Employee Profile
              </span>

              <ChevronRight className="h-4 w-4 text-slate-400" />

              <span className="font-medium text-blue-600">
                Edit
              </span>

            </div>

          </div>

          {/* Back Button */}

          <div className="mb-5">

            <Button
              variant="outline"
              onClick={goBack}
              className="
                h-10
                gap-2
                rounded-lg
                border-slate-200
                bg-white
                px-4
                text-sm
                font-medium
                text-slate-700
                shadow-sm
                transition-all
                hover:bg-slate-50
                hover:text-slate-900
                hover:shadow
              "
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Employees
            </Button>

          </div>

          {/* Employee Edit Header */}

          <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="relative px-5 py-5 sm:px-7">

              <div className="pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-full bg-blue-50/70 blur-3xl" />

              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex min-w-0 items-center gap-4">

                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 shadow-sm">

                    {profilePic ? (
                      <img
                        src={profilePic}
                        alt={employeeName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound className="h-7 w-7 text-slate-400" />
                    )}

                  </div>

                  <div className="min-w-0">

                    <div className="flex flex-wrap items-center gap-2">

                      <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                        Edit {employeeName}
                      </h1>

                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
                        Editing
                      </span>

                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-500">

                      <span>
                        {employeeDesignation}
                      </span>

                      <span className="text-slate-300">
                        •
                      </span>

                      <span className="font-mono text-xs">
                        {employeeCode}
                      </span>

                      {employeeLocation && (
                        <>
                          <span className="text-slate-300">
                            •
                          </span>

                          <span>
                            {employeeLocation}
                          </span>
                        </>
                      )}

                    </div>

                  </div>
                </div>

                <div className="hidden items-center gap-2 sm:flex">

                  <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5">

                    <div className="flex items-center gap-2">

                      <Edit3 className="h-4 w-4 text-blue-600" />

                      <span className="text-sm font-semibold text-blue-700">
                        Edit Employee
                      </span>

                    </div>

                  </div>

                </div>

              </div>
            </div>
          </div>

          {/* Existing Employee Edit Form */}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <EmployeeModal
              isOpen={true}
              fullPage={true}
              isEdit={true}
              employee={employee}
              onClose={goBack}
              onSave={updateEmployee}
            />

          </div>

          {/* Bottom Actions */}

          <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-2 text-xs text-slate-500">

              <Edit3 className="h-4 w-4" />

              <span>
                Update the employee information and save your changes.
              </span>

            </div>

            <div className="flex gap-2">

              <Button
                variant="outline"
                onClick={goBack}
                disabled={saving}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Cancel
              </Button>

            </div>

          </div>

        </div>
      </div>
    );
  }

  /* =====================================================
     VIEW MODE
  ===================================================== */

  return (
    <div className="min-h-screen bg-slate-50 pt-24">

      <div className="mx-auto w-full max-w-[1600px] px-4 pb-10 sm:px-6 lg:px-8">

        {/* Breadcrumb */}

        <div className="mb-4 flex items-center gap-2 text-sm">

          <button
            type="button"
            onClick={goBack}
            className="text-slate-500 transition-colors hover:text-slate-900"
          >
            Employees
          </button>

          <ChevronRight className="h-4 w-4 text-slate-400" />

          <span className="font-medium text-slate-700">
            Employee Profile
          </span>

        </div>

        {/* Back Button */}

        <div className="mb-5">

          <Button
            variant="outline"
            onClick={goBack}
            className="
              h-10
              gap-2
              rounded-lg
              border-slate-200
              bg-white
              px-4
              text-sm
              font-medium
              text-slate-700
              shadow-sm
              transition-all
              hover:bg-slate-50
              hover:text-slate-900
              hover:shadow
            "
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Employees
          </Button>

        </div>

        {/* Employee Summary */}

        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="relative px-5 py-5 sm:px-7">

            <div className="pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-full bg-blue-50/70 blur-3xl" />

            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

              <div className="flex min-w-0 items-center gap-4">

                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 shadow-sm">

                  {profilePic ? (
                    <img
                      src={profilePic}
                      alt={employeeName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound className="h-7 w-7 text-slate-400" />
                  )}

                </div>

                <div className="min-w-0">

                  <div className="flex flex-wrap items-center gap-2">

                    <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                      {employeeName}
                    </h1>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        employeeStatus.toLowerCase() === "active"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      {employeeStatus}
                    </span>

                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-500">

                    <span>
                      {employeeDesignation}
                    </span>

                    <span className="text-slate-300">
                      •
                    </span>

                    <span className="font-mono text-xs">
                      {employeeCode}
                    </span>

                    {employeeLocation && (
                      <>
                        <span className="text-slate-300">
                          •
                        </span>

                        <span>
                          {employeeLocation}
                        </span>
                      </>
                    )}

                  </div>

                </div>

              </div>

              <div className="hidden rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-right sm:block">

                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Employee ID
                </p>

                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-800">
                  {employeeCode}
                </p>

              </div>

            </div>

          </div>

        </div>

        {/* View/Edit mode switch */}

        <div className="mb-5 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">

          <div className="flex items-center gap-2">

            <Eye className="h-4 w-4 text-slate-500" />

            <span className="text-sm font-medium text-slate-700">
              Employee Profile
            </span>

          </div>

          <Button
            variant="outline"
            onClick={() =>
              router.push(
                `/admin1/dashboard/employees/${employeeId}?mode=edit`
              )
            }
            className="gap-2"
          >
            <Edit3 className="h-4 w-4" />
            Edit Employee
          </Button>

        </div>

        {/* Employee Details */}

        <div className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <EmployeeDetailsModal
            isOpen={true}
            fullPage={true}
            onClose={goBack}
            employee={employee}
            leaveRequests={leaveRequests}
            overtimeRequests={overtimeRequests}
            employeeDocuments={employeeDocuments}
            projects={projects}
            onFetchProjectById={fetchProjectById}
            onResetPassword={resetEmployeePassword}
          />

        </div>

        <div className="mt-6">
          <AttendancePanel fetcher={auth.authFetch} adminEmployeeId={employeeId} />
        </div>

        {/* Bottom Navigation */}

        <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">

          <span className="text-xs text-slate-400">
            Employee Management
          </span>

          <Button
            variant="ghost"
            onClick={goBack}
            className="gap-2 text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Employees
          </Button>

        </div>

      </div>
    </div>
  );
}

export default function EmployeeDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">
          Loading employee details...
        </div>
      }
    >
      <EmployeeDetailsContent />
    </Suspense>
  );
}
