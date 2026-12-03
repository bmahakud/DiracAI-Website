"use client";

import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import useAuth from "@/hooks/useAuth";
import AdminSidebar from "@/components/admin/AdminSidebar";
import {
  Search,
  Users,
  UserCheck,
  BriefcaseBusiness,
  Building2,
  MapPin,
  UserRound,
  RefreshCw,
  CircleCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useMemo, useState, Suspense } from "react";

type Employee = {
  id: string | number;
  employee_id?: string | number;
  employeeId?: string | number;

  name?: string;
  full_name?: string;
  employee_name?: string;

  designation?: string;
  department?: string;
  department_name?: string;

  profile_image?: string;
  profile_photo?: string;
  photo?: string;
  image?: string;
  avatar?: string;

  employment_type?: string;
  employee_type?: string;

  location?: string;

  private_project?: any;
  private_project_id?: any;

  project?: any;
  project_id?: any;
};

const cleanText = (value: unknown) => {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number") {
    return String(value);
  }

  return "";
};

const resolveProjectId = (employee: Employee) => {
  const direct =
    employee?.private_project_id ??
    employee?.project_id;

  if (
    direct !== undefined &&
    direct !== null &&
    String(direct).trim() !== ""
  ) {
    if (typeof direct === "object") {
      return cleanText(
        direct?.id ??
          direct?.pk ??
          direct?.project_id
      );
    }

    return String(direct);
  }

  const project =
    employee?.private_project ??
    employee?.project;

  if (project) {
    if (typeof project === "object") {
      return cleanText(
        project?.id ??
          project?.pk ??
          project?.project_id
      );
    }

    return String(project);
  }

  return "";
};

const getEmployeeName = (employee: Employee) =>
  cleanText(
    employee.name ??
      employee.full_name ??
      employee.employee_name
  ) || "Unnamed Employee";

const getEmployeeId = (employee: Employee) =>
  cleanText(
    employee.employee_id ??
      employee.employeeId
  ) || String(employee.id);

const getDesignation = (employee: Employee) =>
  cleanText(employee.designation) ||
  "Not specified";

const getDepartment = (employee: Employee) =>
  cleanText(
    employee.department ??
      employee.department_name
  ) || "Department not specified";

const getPhoto = (employee: Employee) =>
  resolveMediaUrl(
    cleanText(
      employee.profile_image ??
        employee.profile_photo ??
        employee.photo ??
        employee.image ??
        employee.avatar
    ),
    ""
  );

function BenchContent() {
  const auth = useAuth();

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [currentPage, setCurrentPage] =
    useState<number>(1);
  const [pageSize] =
    useState<number>(10);

  const [search, setSearch] =
    useState("");

  const [departmentFilter, setDepartmentFilter] =
    useState("all");

  const [designationFilter, setDesignationFilter] =
    useState("all");

  const loadEmployees = useCallback(async () => {
    setLoading(true);

    try {
      const response = await auth.authFetch(
        `${API_URL}/api/employees/?nopaginate=true`,
        {
          method: "GET",
        }
      );

      if (!response.ok) {
        setEmployees([]);
        return;
      }

      const raw = await response
        .json()
        .catch(() => null);

      const list = Array.isArray(raw)
        ? raw
        : raw?.results ||
          raw?.data ||
          [];

      setEmployees(
        Array.isArray(list)
          ? list
          : []
      );
      setCurrentPage(1);
    } catch (error) {
      console.error(
        "Failed to load employees:",
        error
      );

      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  /*
   * Bench = employees who don't currently
   * have a project assigned.
   */
  const benchEmployees = useMemo(() => {
    return employees.filter(
      (employee) =>
        !resolveProjectId(employee)
    );
  }, [employees]);

  const departments = useMemo(() => {
    return Array.from(
      new Set(
        benchEmployees
          .map(getDepartment)
          .filter(
            (value) =>
              value !==
              "Department not specified"
          )
      )
    ).sort();
  }, [benchEmployees]);

  const designations = useMemo(() => {
    return Array.from(
      new Set(
        benchEmployees
          .map(getDesignation)
          .filter(
            (value) =>
              value !== "Not specified"
          )
      )
    ).sort();
  }, [benchEmployees]);

  const filteredEmployees = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return benchEmployees.filter(
      (employee) => {
        const name =
          getEmployeeName(
            employee
          ).toLowerCase();

        const employeeId =
          getEmployeeId(
            employee
          ).toLowerCase();

        const designation =
          getDesignation(
            employee
          ).toLowerCase();

        const department =
          getDepartment(
            employee
          ).toLowerCase();

        const matchesSearch =
          !query ||
          name.includes(query) ||
          employeeId.includes(query) ||
          designation.includes(query) ||
          department.includes(query);

        const matchesDepartment =
          departmentFilter === "all" ||
          getDepartment(employee) ===
            departmentFilter;

        const matchesDesignation =
          designationFilter === "all" ||
          getDesignation(employee) ===
            designationFilter;

        return (
          matchesSearch &&
          matchesDepartment &&
          matchesDesignation
        );
      }
    );
  }, [
    benchEmployees,
    search,
    departmentFilter,
    designationFilter,
  ]);

  const username =
    typeof window !== "undefined"
      ? localStorage.getItem(
          "username"
        ) || "Admin"
      : "Admin";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Sidebar */}
      <AdminSidebar
        username={username}
      />

      {/* Main Content */}
      <main className="lg:pl-64">
        <div className="min-h-screen px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-900 p-7 text-white shadow-xl">
              <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />

              <div className="absolute -left-16 -bottom-24 h-56 w-56 rounded-full bg-purple-500/20 blur-3xl" />

              <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 text-blue-300 text-xs font-bold uppercase tracking-[0.18em]">
                    <UserCheck className="w-4 h-4" />
                    Workforce Management
                  </div>

                  <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
                    Bench Management
                  </h1>

                  <p className="mt-2 text-sm text-blue-100/80 max-w-2xl">
                    View employees who are currently
                    not assigned to any project and are
                    available for new project allocation.
                  </p>
                </div>

                <button
                  onClick={() =>
                    void loadEmployees()
                  }
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 border border-white/20 px-4 py-2.5 text-sm font-semibold hover:bg-white/20 transition disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${
                      loading
                        ? "animate-spin"
                        : ""
                    }`}
                  />
                  Refresh
                </button>
              </div>
            </section>

            {/* Summary Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white border border-blue-100 shadow-sm p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Bench Employees
                    </p>

                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                      {benchEmployees.length}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Currently without a project
                    </p>
                  </div>

                  <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-emerald-100 shadow-sm p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Available
                    </p>

                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                      {benchEmployees.length}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Ready for assignment
                    </p>
                  </div>

                  <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <CircleCheck className="w-5 h-5 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-purple-100 shadow-sm p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Departments
                    </p>

                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                      {departments.length}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Represented on bench
                    </p>
                  </div>

                  <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-purple-600" />
                  </div>
                </div>
              </div>
            </section>

            {/* Employee List */}
            <section className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
              {/* Section Header */}
              <div className="px-6 py-5 border-b border-slate-100">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Available Employees
                    </h2>

                    <p className="text-sm text-slate-500 mt-1">
                      Employees currently not connected
                      to a project.
                    </p>
                  </div>

                  <div className="rounded-full bg-blue-50 border border-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {filteredEmployees.length} Employees
                  </div>
                </div>

                {/* Filters */}
                <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />

                    <input
                      value={search}
                      onChange={(e) => {
                        setSearch(
                          e.target.value
                        );
                        setCurrentPage(1);
                      }}
                      placeholder="Search employee, ID, designation..."
                      className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                    />
                  </div>

                  <select
                    value={departmentFilter}
                    onChange={(e) => {
                      setDepartmentFilter(
                        e.target.value
                      );
                      setCurrentPage(1);
                    }}
                    className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all">
                      All Departments
                    </option>

                    {departments.map(
                      (department) => (
                        <option
                          key={department}
                          value={department}
                        >
                          {department}
                        </option>
                      )
                    )}
                  </select>

                  <select
                    value={designationFilter}
                    onChange={(e) => {
                      setDesignationFilter(
                        e.target.value
                      );
                      setCurrentPage(1);
                    }}
                    className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all">
                      All Designations
                    </option>

                    {designations.map(
                      (designation) => (
                        <option
                          key={designation}
                          value={designation}
                        >
                          {designation}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {/* Loading */}
              {loading ? (
                <div className="py-16 flex flex-col items-center justify-center text-slate-500">
                  <RefreshCw className="w-7 h-7 animate-spin text-blue-600 mb-3" />

                  <p className="text-sm font-medium">
                    Loading employees...
                  </p>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="py-16 px-6 text-center">
                  <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center">
                    <UserCheck className="w-8 h-8 text-emerald-500" />
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    No bench employees found
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {benchEmployees.length === 0
                      ? "All employees are currently assigned to projects."
                      : "Try changing your search or filters."}
                  </p>
                </div>
              ) : (() => {
                const totalEmployeesCount = filteredEmployees.length;
                const totalPages = Math.max(1, Math.ceil(totalEmployeesCount / pageSize));
                const page = Math.min(Math.max(1, currentPage), totalPages);
                const paginatedEmployees = filteredEmployees.slice(
                  (page - 1) * pageSize,
                  page * pageSize
                );

                return (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[950px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Employee
                            </th>

                            <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Employee ID
                            </th>

                            <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Designation
                            </th>

                            <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Department
                            </th>

                            <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Location
                            </th>

                            <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Status
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {paginatedEmployees.map(
                        (employee) => {
                          const photo =
                            getPhoto(
                              employee
                            );

                          const name =
                            getEmployeeName(
                              employee
                            );

                          const employeeId =
                            getEmployeeId(
                              employee
                            );

                          const designation =
                            getDesignation(
                              employee
                            );

                          const department =
                            getDepartment(
                              employee
                            );

                          const location =
                            cleanText(
                              employee.location
                            ) ||
                            "Not specified";

                          return (
                            <tr
                              key={String(
                                employee.id
                              )}
                              className="group hover:bg-blue-50/40 transition-colors"
                            >
                              {/* Employee */}
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  {photo ? (
                                    <img
                                      src={photo}
                                      alt={name}
                                      className="w-11 h-11 rounded-xl object-cover border border-slate-200 shadow-sm"
                                      onError={(
                                        e
                                      ) => {
                                        e.currentTarget.style.display =
                                          "none";
                                      }}
                                    />
                                  ) : (
                                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-sm">
                                      {name
                                        .charAt(
                                          0
                                        )
                                        .toUpperCase()}
                                    </div>
                                  )}

                                  <div className="min-w-0">
                                    <p className="font-bold text-sm text-slate-900 truncate">
                                      {name}
                                    </p>

                                    <p className="text-xs text-slate-500 mt-0.5">
                                      Available for project
                                    </p>
                                  </div>
                                </div>
                              </td>

                              {/* ID */}
                              <td className="px-4 py-4">
                                <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
                                  {employeeId}
                                </span>
                              </td>

                              {/* Designation */}
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <BriefcaseBusiness className="w-4 h-4 text-blue-500" />

                                  <span className="text-sm text-slate-700">
                                    {designation}
                                  </span>
                                </div>
                              </td>

                              {/* Department */}
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <Building2 className="w-4 h-4 text-purple-500" />

                                  <span className="text-sm text-slate-700">
                                    {department}
                                  </span>
                                </div>
                              </td>

                              {/* Location */}
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <MapPin className="w-4 h-4 text-slate-400" />

                                  <span className="text-sm text-slate-600">
                                    {location}
                                  </span>
                                </div>
                              </td>

                              {/* Status */}
                              <td className="px-4 py-4">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Available
                                </span>
                              </td>
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-slate-200 bg-slate-50/50">
                  <p className="text-xs text-slate-500">
                    Showing{" "}
                    <span className="font-semibold text-slate-700">
                      {totalEmployeesCount === 0 ? 0 : (page - 1) * pageSize + 1}
                    </span>{" "}
                    to{" "}
                    <span className="font-semibold text-slate-700">
                      {Math.min(page * pageSize, totalEmployeesCount)}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-slate-700">
                      {totalEmployeesCount}
                    </span>{" "}
                    employees
                  </p>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="h-8 px-3 text-xs border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-50"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                      Previous
                    </Button>

                    <div className="flex items-center px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md">
                      <span>
                        Page {page} of {totalPages}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="h-8 px-3 text-xs border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-50"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              </>
            );
          })()}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function BenchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">
          Loading bench employees...
        </div>
      }
    >
      <BenchContent />
    </Suspense>
  );
}
