"use client";

import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState, Suspense } from "react";
import { useAuthContext } from "@/context/AuthContext";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Briefcase,
  Globe,
  Package,
  MessageSquare,
  Image as ImageIcon,
  PenLine,
  Calendar,
  Clock,
  FileText,
  Ticket,
  ChevronRight,
  ChevronLeft,
  LogOut,
  Settings,
  Activity,
  X,
  Menu,
  ChevronDown,
  Award,
  Building2,
  FolderKanban,
  UserRoundCheck,
} from "lucide-react";

const companyItems = [
  {
    tab: "employees",
    icon: UserPlus,
    label: "Employees",
  },
  {
    tab: "current-projects",
    icon: Activity,
    label: "Project Management",
  },
  {
    special: "bench",
    icon: UserRoundCheck,
    label: "Bench",
    href: "/admin1/bench",
  },
  {
    tab: "employee-certificates",
    icon: Award,
    label: "Employee Certificates",
  },
  {
    tab: "leave-requests",
    icon: Calendar,
    label: "Leave",
  },
  {
    href: "/admin1/dashboard/attendance",
    icon: Clock,
    label: "Attendance",
  },
  {
    tab: "overtime-requests",
    icon: Clock,
    label: "Overtime",
  },
  {
    tab: "employee-docs",
    icon: FileText,
    label: "Documents",
  },
  {
    tab: "tickets",
    icon: Ticket,
    label: "Tickets",
  },
];

const projectItems = [
  {
    tab: "team",
    icon: Users,
    label: "Team",
  },
  {
    tab: "projects",
    icon: Briefcase,
    label: "Projects",
  },
  {
    tab: "services",
    icon: Settings,
    label: "IT Services",
  },
  {
    tab: "gis-services",
    icon: Globe,
    label: "GIS Services",
  },
  {
    tab: "products",
    icon: Package,
    label: "Products",
  },
  {
    tab: "certificates",
    icon: Award,
    label: "Certificates",
  },
  {
    tab: "testimonials",
    icon: MessageSquare,
    label: "Testimonials",
  },
  {
    tab: "gallery",
    icon: ImageIcon,
    label: "Gallery",
  },
  {
    tab: "blog",
    icon: PenLine,
    label: "Blog",
  },
  {
    tab: "inquiries",
    icon: MessageSquare,
    label: "Inquiries",
  },
  {
    tab: "homepage",
    icon: LayoutDashboard,
    label: "Home Page",
  },
];

interface AdminSidebarProps {
  username?: string;
}

function AdminSidebarContent({
  username = "Admin",
}: AdminSidebarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentTab = searchParams?.get("tab") ?? "employees";

  const isBenchPage = pathname === "/admin1/bench";

  const isProjectTabActive = projectItems.some(
    (item) => item.tab === currentTab
  );

  const auth = useAuthContext();
  const [projectOpen, setProjectOpen] = useState(isProjectTabActive);

  const handleLogout = async () => {
    try {
      await auth.adminLogout();
    } catch (err) {
      console.error("Admin logout error:", err);
    }
  };

  const isActive = (
    tab?: string,
    href?: string,
    special?: string
  ) => {
    if (special === "bench") {
      return isBenchPage;
    }

    if (href && href !== "/admin1/dashboard") {
      return pathname === href || pathname.startsWith(`${href}/`);
    }

    if (
      href &&
      href === "/admin1/dashboard" &&
      !searchParams?.get("tab")
    ) {
      return pathname === "/admin1/dashboard";
    }

    if (tab) {
      if (tab === "tickets") {
        return (
          (pathname === "/admin1/dashboard" && currentTab === "tickets") ||
          pathname.startsWith("/admin1/dashboard/tickets")
        );
      }

      return pathname === "/admin1/dashboard" && currentTab === tab;
    }

    return false;
  };

  const getHref = (
    tab?: string,
    href?: string
  ) => {
    if (href) return href;

    if (tab === "tickets") {
      return "/admin1/dashboard/tickets";
    }

    return `/admin1/dashboard?tab=${tab}`;
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      {/* Brand Header */}
      <div
        className={`flex items-center gap-3 px-4 h-16 md:h-20 border-b border-slate-800/80 shrink-0 ${
          collapsed ? "justify-center px-2" : ""
        }`}
      >
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
          <Building2 className="w-5 h-5 text-white" />
        </div>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden min-w-0"
            >
              <p className="text-white font-extrabold text-sm tracking-wide whitespace-nowrap">
                DiracAI Admin
              </p>

              <p className="text-blue-400 text-[10px] font-medium whitespace-nowrap flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Control Center
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto hidden lg:flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-all shrink-0"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* User Card */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-3 mt-3 mb-2 flex items-center gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl px-3 py-2.5 shadow-inner"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-md">
              {username[0]?.toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-white text-xs font-bold truncate">
                {username}
              </p>
              <p className="text-slate-400 text-[10px]">
                Administrator
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
        {/* Company Management */}
        <div>
          {!collapsed && (
            <div className="px-3 mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-blue-400">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-400" />
                Company Management
              </span>

              <span className="text-[10px] bg-blue-950/80 text-blue-300 border border-blue-800/60 px-1.5 py-0.2 rounded-full font-mono">
                11
              </span>
            </div>
          )}

          <div className="space-y-1">
            {companyItems.map((item) => {
              const active = isActive(
                item.tab,
                item.href,
                item.special
              );

              const href = getHref(item.tab, item.href);

              return (
                <Link
                  key={item.special || item.tab}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                >
                  <motion.div
                    whileHover={{
                      x: collapsed ? 0 : 3,
                    }}
                    className={`
                      flex items-center gap-3 rounded-xl px-3 py-2.5
                      transition-all duration-200 cursor-pointer group
                      ${
                        active
                          ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white font-semibold shadow-lg shadow-blue-950/80 border-l-4 border-white"
                          : "text-slate-300 hover:text-white hover:bg-slate-900/80"
                      }
                      ${
                        collapsed
                          ? "justify-center px-2.5"
                          : ""
                      }
                    `}
                    title={
                      collapsed
                        ? item.label
                        : undefined
                    }
                  >
                    <item.icon
                      className={`
                        shrink-0
                        ${
                          active
                            ? "text-white"
                            : "text-slate-400 group-hover:text-white"
                        }
                        ${
                          collapsed
                            ? "w-5 h-5"
                            : "w-4 h-4"
                        }
                        transition-colors
                      `}
                    />

                    {!collapsed && (
                      <span className="text-xs font-semibold whitespace-nowrap overflow-hidden">
                        {item.label}
                      </span>
                    )}

                    {active && !collapsed && (
                      <div className="ml-auto w-2 h-2 rounded-full bg-white shadow-sm shrink-0" />
                    )}
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Website Management */}
        <div className="pt-2 border-t border-slate-900">
          <button
            type="button"
            onClick={() => setProjectOpen(!projectOpen)}
            className={`
              w-full flex items-center justify-between px-3 py-2.5
              rounded-xl text-[11px] font-bold uppercase tracking-wider
              transition-all border
              ${
                isProjectTabActive
                  ? "text-purple-300 bg-purple-950/60 border-purple-800/80 shadow-md"
                  : "text-purple-400 hover:bg-slate-900 border-transparent"
              }
              ${collapsed ? "justify-center px-2" : ""}
            `}
          >
            <span className="flex items-center gap-1.5 truncate">
              <FolderKanban className="w-3.5 h-3.5 text-purple-400 shrink-0" />

              {!collapsed && "Website Management"}
            </span>

            {!collapsed && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] bg-purple-900/60 text-purple-200 px-1.5 py-0.2 rounded-full font-mono">
                  11
                </span>

                <ChevronDown
                  className={`
                    w-4 h-4 text-purple-300
                    transition-transform duration-200
                    ${
                      projectOpen
                        ? "rotate-180"
                        : ""
                    }
                  `}
                />
              </div>
            )}
          </button>

          {(projectOpen || collapsed) && (
            <motion.div
              initial={{
                opacity: 0,
                height: 0,
              }}
              animate={{
                opacity: 1,
                height: "auto",
              }}
              exit={{
                opacity: 0,
                height: 0,
              }}
              className="mt-1.5 space-y-1"
            >
              {projectItems.map((item) => {
                const active = isActive(item.tab);
                const href = getHref(item.tab);

                return (
                  <Link
                    key={item.tab}
                    href={href}
                    onClick={() =>
                      setMobileOpen(false)
                    }
                  >
                    <motion.div
                      whileHover={{
                        x: collapsed ? 0 : 3,
                      }}
                      className={`
                        flex items-center gap-3 rounded-xl px-3 py-2
                        transition-all duration-200 cursor-pointer group
                        ${
                          active
                            ? "bg-gradient-to-r from-purple-600 via-pink-600 to-purple-700 text-white font-semibold shadow-lg shadow-purple-950/80 border-l-4 border-white"
                            : "text-slate-300 hover:text-white hover:bg-slate-900/80"
                        }
                        ${
                          collapsed
                            ? "justify-center px-2.5"
                            : "pl-4"
                        }
                      `}
                      title={
                        collapsed
                          ? item.label
                          : undefined
                      }
                    >
                      <item.icon
                        className={`
                          shrink-0
                          ${
                            active
                              ? "text-white"
                              : "text-slate-400 group-hover:text-white"
                          }
                          ${
                            collapsed
                              ? "w-5 h-5"
                              : "w-4 h-4"
                          }
                          transition-colors
                        `}
                      />

                      {!collapsed && (
                        <span className="text-xs font-semibold whitespace-nowrap overflow-hidden">
                          {item.label}
                        </span>
                      )}

                      {active && !collapsed && (
                        <div className="ml-auto w-2 h-2 rounded-full bg-white shadow-sm shrink-0" />
                      )}
                    </motion.div>
                  </Link>
                );
              })}
            </motion.div>
          )}
        </div>
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-slate-900 bg-slate-950">
        <button
          onClick={handleLogout}
          className={`
            w-full flex items-center gap-3 rounded-xl px-3 py-2.5
            text-red-400 hover:text-white hover:bg-red-950/50
            border border-transparent hover:border-red-900/40
            transition-all duration-200 group
            ${collapsed ? "justify-center px-2.5" : ""}
          `}
          title={collapsed ? "Logout" : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0 text-red-400 group-hover:text-white transition-colors" />

          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{
                  opacity: 0,
                  width: 0,
                }}
                animate={{
                  opacity: 1,
                  width: "auto",
                }}
                exit={{
                  opacity: 0,
                  width: 0,
                }}
                className="text-xs font-bold whitespace-nowrap overflow-hidden"
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{
          width: collapsed ? 70 : 256,
        }}
        transition={{
          duration: 0.25,
          ease: "easeInOut",
        }}
        className="hidden lg:flex flex-col fixed left-0 top-0 h-screen bg-slate-950 border-r border-slate-800/80 z-50 shadow-2xl overflow-hidden"
      >
        {SidebarContent}
      </motion.aside>

      {/* Mobile Hamburger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-20 left-4 z-40 px-3 py-2 bg-slate-950 text-white rounded-xl flex items-center gap-2 shadow-xl border border-slate-800"
      >
        <Menu className="w-4 h-4 text-blue-400" />
        <span className="text-xs font-bold">
          Admin Menu
        </span>
      </button>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() =>
                setMobileOpen(false)
              }
              className="lg:hidden fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50"
            />

            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{
                type: "spring",
                damping: 25,
                stiffness: 300,
              }}
              className="lg:hidden fixed left-0 top-0 h-screen w-[260px] bg-slate-950 border-r border-slate-800 z-50 shadow-2xl overflow-hidden flex flex-col"
            >
              <button
                onClick={() =>
                  setMobileOpen(false)
                }
                className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all z-10"
              >
                <X className="w-4 h-4" />
              </button>

              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default function AdminSidebar(props: AdminSidebarProps) {
  return (
    <Suspense
      fallback={
        <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-64 bg-slate-950 border-r border-slate-800 z-50 flex-col" />
      }
    >
      <AdminSidebarContent {...props} />
    </Suspense>
  );
}
