"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Menu, X, Moon, Sun, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import useAuth from "@/hooks/useAuth";
import { NavLink } from "@/components/NavLink";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { getCachedConfig, fetchSiteConfig } from "@/lib/site-config";


type ExploreSubsection = {
  slug: string;
  title: string;
};

type ExploreSection = {
  title: string;
  subsections: ExploreSubsection[];
};

type Service = {
  id: string;
  slug?: string;
  title: string;
  description: string;
  image: string;
  status: string;
  sort_order: number;
  category?: string; // 'general' or 'gis'
  explore?: ExploreSection;
};

// Module-level caches for header dropdown data
let cachedServices: Service[] | null = null;
let cachedItSolutions: Service[] | null = null;
let cachedGisServices: Service[] | null = null;

function HeaderInner() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileProjectsMenuOpen, setMobileProjectsMenuOpen] = useState(false);
  const [mobileAboutMenuOpen, setMobileAboutMenuOpen] = useState(false);
  const [mobileItMenuOpen, setMobileItMenuOpen] = useState(false);
  const [mobileGisMenuOpen, setMobileGisMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [companyName, setCompanyName] = useState("DiracAI");

  useEffect(() => {
  setCompanyName(getCachedConfig().company_name);

  // The employee dashboard doesn't need to refetch website configuration.
  const isEmployeeDashboard = window.location.pathname.startsWith("/employee/");

  if (!isEmployeeDashboard) {
    fetchSiteConfig()
      .then((c) => setCompanyName(c.company_name))
      .catch(() => {});
  }

  const onUpdate = () => {
    if (isEmployeeDashboard) {
      setCompanyName(getCachedConfig().company_name);
      return;
    }

    fetchSiteConfig()
      .then((c) => setCompanyName(c.company_name))
      .catch(() => {});
  };

  window.addEventListener("site-config-updated", onUpdate);
  return () => window.removeEventListener("site-config-updated", onUpdate);
}, []);

  // ---------- ACTIVE DROPDOWN STATE ----------
  const [activeDropdown, setActiveDropdown] = useState<
    "services" | "projects" | "about" | "gis" | null
  >(null);
  const dropdownTimeout = useRef<NodeJS.Timeout>();

  // ---------- HOVERED SERVICE ID (for sub-menus) ----------
  const [hoveredServiceId, setHoveredServiceId] = useState<string | null>(null);
  const [hoveredServiceSlug, setHoveredServiceSlug] = useState<string | null>(null);
  // openLeft flag tells the arrow indicator which direction to point
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0, openLeft: false });

  // ---------- GIS LIDAR FLYOUT STATE ----------
  const [hoveredGisLidar, setHoveredGisLidar] = useState(false);
  const [hoveredGisLidarSlug, setHoveredGisLidarSlug] = useState<string | null>(null);
  // openLeft flag stored for GIS flyout arrow direction
  const [gisFlyoutPos, setGisFlyoutPos] = useState({ top: 0, left: 0, openLeft: false });

  // ---------- DROPDOWN REFS ----------
  const servicesButtonRef = useRef<HTMLAnchorElement>(null);
  const servicesMenuRef = useRef<HTMLDivElement>(null);
  const servicesFlyoutRef = useRef<HTMLDivElement>(null);
  const projectsButtonRef = useRef<HTMLButtonElement>(null);
  const projectsMenuRef = useRef<HTMLDivElement>(null);
  const aboutButtonRef = useRef<HTMLButtonElement>(null);
  const aboutMenuRef = useRef<HTMLDivElement>(null);
  const gisButtonRef = useRef<HTMLAnchorElement>(null);
  const gisMenuRef = useRef<HTMLDivElement>(null);
  const gisFlyoutRef = useRef<HTMLDivElement>(null);
  // *** FIX 1: Separate timeout refs so IT and GIS flyouts don't cancel each other ***
  const itHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const gisHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // Keep a single ref alias for legacy code paths that only deal with one menu at a time
  const hoverTimeoutRef = itHoverTimeoutRef;
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // ---------- THEME, PATH, AUTH ----------
  const { theme, setTheme } = useTheme();
  const [pathname, setPathname] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname : ""
  );
  const { user, loading, logout } = useAuth();
  const mounted = true;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updatePathname = () => setPathname(window.location.pathname);
    updatePathname();

    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = (...args) => {
      originalPushState.apply(window.history, args as any);
      updatePathname();
    };

    window.history.replaceState = (...args) => {
      originalReplaceState.apply(window.history, args as any);
      updatePathname();
    };

    window.addEventListener("popstate", updatePathname);

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener("popstate", updatePathname);
    };
  }, []);

  // ---------- SERVICES STATE ----------
  const [services, setServices] = useState<Service[]>([]); // general services
  const [servicesLoading, setServicesLoading] = useState(true);
  const [itExploreCache, setItExploreCache] = useState<Record<string, ExploreSection | null>>({});
  const [itExploreLoading, setItExploreLoading] = useState<Record<string, boolean>>({});

  // ---------- IT SOLUTIONS STATE ----------
  const [itSolutions, setItSolutions] = useState<Service[]>([]);
  const [itSolutionsLoading, setItSolutionsLoading] = useState(true);
  const [solutionExploreCache, setSolutionExploreCache] = useState<Record<string, ExploreSection | null>>({});
  const [solutionExploreLoading, setSolutionExploreLoading] = useState<Record<string, boolean>>({});

  // ---------- GIS SERVICES STATE ----------
  const [gisServices, setGisServices] = useState<Service[]>([]);
  const [gisServicesLoading, setGisServicesLoading] = useState(true);
  const [gisExploreCache, setGisExploreCache] = useState<Record<string, ExploreSection | null>>({});
  const [gisExploreLoading, setGisExploreLoading] = useState<Record<string, boolean>>({});

  // ---------- HELPER: SLUG FROM SERVICE ----------
  const generateServiceSlug = (id: string, title: string) => {
    const titleSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const isNumericId = /^\d+$/.test(id);
    return isNumericId ? `${id}-${titleSlug}` : id;
  };

  const getImageUrl = (imagePath?: string | null, fallback = "/placeholder.svg") =>
    resolveMediaUrl(imagePath, fallback);

  const parseExplore = (raw: any): ExploreSection | null => {
    if (!raw || typeof raw !== "object") return null;
    const title = typeof raw.title === "string" ? raw.title : "";
    const subsections = Array.isArray(raw.subsections)
      ? raw.subsections
        .map((sub: any) => ({
          slug: String(sub?.slug ?? ""),
          title: String(sub?.title ?? ""),
        }))
        .filter((sub: ExploreSubsection) => sub.slug && sub.title)
      : [];
    if (!title && subsections.length === 0) return null;
    return { title, subsections };
  };

  const ensureItExplore = async (cacheKey: string, candidates: string[]) => {
    if (!cacheKey) return;
    if (itExploreCache[cacheKey] !== undefined) return;
    if (itExploreLoading[cacheKey]) return;

    setItExploreLoading((prev) => ({ ...prev, [cacheKey]: true }));
    try {
      for (const candidate of candidates) {
        if (!candidate) continue;
        const res = await fetch(
          `${API_URL}/api/services/${encodeURIComponent(candidate)}/`,
          { cache: "no-store" }
        );
        if (!res.ok) continue;
        const data = await res.json();
        const explore = parseExplore(data?.explore);
        setItExploreCache((prev) => ({ ...prev, [cacheKey]: explore }));
        return;
      }
      setItExploreCache((prev) => ({ ...prev, [cacheKey]: null }));
    } catch {
      setItExploreCache((prev) => ({ ...prev, [cacheKey]: null }));
    } finally {
      setItExploreLoading((prev) => ({ ...prev, [cacheKey]: false }));
    }
  };

  const ensureGisExplore = async (cacheKey: string, candidates: string[]) => {
    if (!cacheKey) return;
    if (gisExploreCache[cacheKey] !== undefined) return;
    if (gisExploreLoading[cacheKey]) return;

    setGisExploreLoading((prev) => ({ ...prev, [cacheKey]: true }));
    try {
      for (const candidate of candidates) {
        if (!candidate) continue;
        const res = await fetch(
          `${API_URL}/api/gis-services/${encodeURIComponent(candidate)}/`,
          { cache: "no-store" }
        );
        if (!res.ok) continue;
        const data = await res.json();
        const explore = parseExplore(data?.explore);
        setGisExploreCache((prev) => ({ ...prev, [cacheKey]: explore }));
        return;
      }
      setGisExploreCache((prev) => ({ ...prev, [cacheKey]: null }));
    } catch {
      setGisExploreCache((prev) => ({ ...prev, [cacheKey]: null }));
    } finally {
      setGisExploreLoading((prev) => ({ ...prev, [cacheKey]: false }));
    }
  };

  const ensureSolutionExplore = async (cacheKey: string, candidates: string[]) => {
    if (!cacheKey) return;
    if (solutionExploreCache[cacheKey] !== undefined) return;
    if (solutionExploreLoading[cacheKey]) return;

    setSolutionExploreLoading((prev) => ({ ...prev, [cacheKey]: true }));
    try {
      for (const candidate of candidates) {
        if (!candidate) continue;
        const res = await fetch(
          `${API_URL}/api/it-solutions/${encodeURIComponent(candidate)}/`,
          { cache: "no-store" }
        );
        if (!res.ok) continue;
        const data = await res.json();
        const explore = parseExplore(data?.explore);
        setSolutionExploreCache((prev) => ({ ...prev, [cacheKey]: explore }));
        return;
      }
      setSolutionExploreCache((prev) => ({ ...prev, [cacheKey]: null }));
    } catch {
      setSolutionExploreCache((prev) => ({ ...prev, [cacheKey]: null }));
    } finally {
      setSolutionExploreLoading((prev) => ({ ...prev, [cacheKey]: false }));
    }
  };

  // ---------- FETCH IT SERVICES (ONLY /api/services/) ----------
  useEffect(() => {
    if (window.location.pathname.startsWith("/employee/")) {
    setServicesLoading(false);
    return;
  }

  if (cachedServices) {
    setServices(cachedServices);
    setServicesLoading(false);
    return;
  }
    if (cachedServices) {
      setServices(cachedServices);
      setServicesLoading(false);
      return;
    }
    const fetchItServices = async () => {
      try {
        setServicesLoading(true);
        const res = await fetch(`${API_URL}/api/services/`);
        if (!res.ok) {
          setServices([]);
          return;
        }

        const raw = await res.json();
        const arr = Array.isArray(raw) ? raw : raw.results || [];

        const mapped: Service[] = (arr as any[]).map((s: any, idx: number) => {
          const explore = parseExplore(s?.explore) ?? undefined;
          const id = String(s?.id ?? idx);
          const slug = typeof s?.slug === "string" && s.slug ? s.slug : undefined;
          return {
            id,
            slug,
            title: String(s?.title ?? ""),
            description: String(s?.description ?? ""),
            image: String(s?.image ?? ""),
            status: typeof s?.status === "string" ? s.status : "active",
            sort_order: typeof s?.sort_order === "number" ? s.sort_order : idx,
            explore,
          };
        });

        const active = mapped.filter((s) => s.status === "active");
        cachedServices = active.sort((a, b) => a.sort_order - b.sort_order);
        setServices(cachedServices);
      } catch (error) {
        console.error("Error fetching IT services:", error);
        setServices([]);
      } finally {
        setServicesLoading(false);
      }
    };

    fetchItServices();
  }, []);

  // ---------- FETCH IT SOLUTIONS ----------
  useEffect(() => {
  if (window.location.pathname.startsWith("/employee/")) {
    setItSolutionsLoading(false);
    return;
  }

  if (cachedItSolutions) {
    setItSolutions(cachedItSolutions);
    setItSolutionsLoading(false);
    return;
  }
    if (cachedItSolutions) {
      setItSolutions(cachedItSolutions);
      setItSolutionsLoading(false);
      return;
    }
    const fetchItSolutions = async () => {
      try {
        setItSolutionsLoading(true);
        const res = await fetch(`${API_URL}/api/it-solutions/`);
        if (!res.ok) {
          setItSolutions([]);
          return;
        }

        const raw = await res.json();
        const arr = Array.isArray(raw) ? raw : raw.results || [];

        const mapped: Service[] = (arr as any[]).map((s: any, idx: number) => {
          const explore = parseExplore(s?.explore) ?? undefined;
          const id = String(s?.id ?? idx);
          const slug = typeof s?.slug === "string" && s.slug ? s.slug : undefined;
          return {
            id,
            slug,
            title: String(s?.title ?? ""),
            description: String(s?.description ?? ""),
            image: String(s?.image ?? ""),
            status: typeof s?.status === "string" ? s.status : "active",
            sort_order: typeof s?.sort_order === "number" ? s.sort_order : idx,
            explore,
          };
        });

        const active = mapped.filter((s) => s.status === "active");
        cachedItSolutions = active.sort((a, b) => a.sort_order - b.sort_order);
        setItSolutions(cachedItSolutions);
      } catch (error) {
        console.error("Error fetching IT solutions:", error);
        setItSolutions([]);
      } finally {
        setItSolutionsLoading(false);
      }
    };

    fetchItSolutions();
  }, []);

  // ---------- FETCH GIS SERVICES ----------
  useEffect(() => {
  if (window.location.pathname.startsWith("/employee/")) {
    setGisServicesLoading(false);
    return;
  }

  if (cachedGisServices) {
    setGisServices(cachedGisServices);
    setGisServicesLoading(false);
    return;
  }
    if (cachedGisServices) {
      setGisServices(cachedGisServices);
      setGisServicesLoading(false);
      return;
    }
    const fetchGisServices = async () => {
      try {
        setGisServicesLoading(true);
        const res = await fetch(`${API_URL}/api/gis-services/`);
        if (!res.ok) {
          setGisServices([]);
          return;
        }

        const raw = await res.json();
        const arr = Array.isArray(raw) ? raw : raw.results || [];

        const mapped: Service[] = arr.map((s: any, idx: number) => {
          const exploreRaw = s?.explore;
          const explore: ExploreSection | undefined =
            exploreRaw && typeof exploreRaw === "object"
              ? {
                title: typeof exploreRaw.title === "string" ? exploreRaw.title : "",
                subsections: Array.isArray(exploreRaw.subsections)
                  ? exploreRaw.subsections
                    .map((sub: any) => ({
                      slug: String(sub?.slug ?? ""),
                      title: String(sub?.title ?? ""),
                    }))
                    .filter((sub: ExploreSubsection) => sub.slug && sub.title)
                  : [],
              }
              : undefined;

          return {
            id: String(s.id ?? idx),
            slug: typeof s.slug === "string" && s.slug ? s.slug : undefined,
            title: String(s.title ?? ""),
            description: String(s.description ?? ""),
            image: String(s.image ?? ""),
            status: "active",
            sort_order: typeof s.sort_order === "number" ? s.sort_order : idx,
            category: "gis",
            explore,
          };
        });

        cachedGisServices = mapped.sort((a, b) => a.sort_order - b.sort_order);
        setGisServices(cachedGisServices);
      } catch (error) {
        console.error("Error fetching GIS services:", error);
        setGisServices([]);
      } finally {
        setGisServicesLoading(false);
      }
    };

    fetchGisServices();
  }, []);

  // ---------- SCROLL DETECTION ----------
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ---------- CLICK OUTSIDE ----------
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        servicesMenuRef.current &&
        !servicesMenuRef.current.contains(target) &&
        servicesButtonRef.current &&
        !servicesButtonRef.current.contains(target) &&
        (!servicesFlyoutRef.current || !servicesFlyoutRef.current.contains(target))
      ) {
        setActiveDropdown((prev) => (prev === "services" ? null : prev));
      }
      if (
        projectsMenuRef.current &&
        !projectsMenuRef.current.contains(target) &&
        projectsButtonRef.current &&
        !projectsButtonRef.current.contains(target)
      ) {
        setActiveDropdown((prev) => (prev === "projects" ? null : prev));
      }
      if (
        aboutMenuRef.current &&
        !aboutMenuRef.current.contains(target) &&
        aboutButtonRef.current &&
        !aboutButtonRef.current.contains(target)
      ) {
        setActiveDropdown((prev) => (prev === "about" ? null : prev));
      }
      if (
        gisMenuRef.current &&
        !gisMenuRef.current.contains(target) &&
        gisButtonRef.current &&
        !gisButtonRef.current.contains(target) &&
        (!gisFlyoutRef.current || !gisFlyoutRef.current.contains(target))
      ) {
        setActiveDropdown((prev) => (prev === "gis" ? null : prev));
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ---------- PROFILE MENU AUTO-CLOSE ----------
  useEffect(() => {
    const closeProfile = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", closeProfile);
    return () => document.removeEventListener("mousedown", closeProfile);
  }, []);

  // ---------- DROPDOWN ENTER / LEAVE (with increased delay) ----------
  const handleDropdownEnter = (menu: "services" | "projects" | "about" | "gis") => {
    if (dropdownTimeout.current) clearTimeout(dropdownTimeout.current);
    setActiveDropdown(menu);
  };

  const handleDropdownLeave = () => {
    dropdownTimeout.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 300); // Increased from 150ms to 300ms for better tolerance
  };

  const isGisDropdownHovered = () =>
    [gisButtonRef.current, gisMenuRef.current, gisFlyoutRef.current].some(
      (element) => !!element && element.matches(":hover")
    );

  const scheduleGisDropdownClose = (delay = 450) => {
    if (gisHoverTimeoutRef.current) clearTimeout(gisHoverTimeoutRef.current);
    gisHoverTimeoutRef.current = setTimeout(() => {
      if (isGisDropdownHovered()) return;
      setActiveDropdown((prev) => (prev === "gis" ? null : prev));
      setHoveredGisLidar(false);
      setHoveredGisLidarSlug(null);
    }, delay);
  };

  // ---------- THEME TOGGLE ----------
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  // ---------- STATIC DATA ----------
  const projectsItems = [
    { href: "/projects", label: "All Projects" },
    { href: "/Research", label: "R&D" },
  ];

  const aboutItems = [
    { href: "/about", label: "Overview" },
    { href: "/gallery", label: "Our Gallery" },
    { href: "/leadership", label: "Our Leadership" },
    { href: "/blog", label: "Our Blogs" },
  ];

  const LIDAR_SUBSECTIONS = [
    "Advanced DSM Classification",
    "Powerline Feature Extraction",
    "UAV Point Classification",
    "Corridor Classification",
    "MLS Point Classification",
    "MLS Vectorization",
    "DTM Classification",
    "Bathymetry Mapping",
    "Telecom Engineering Services",
  ];

  // ---------- HOME PAGE STYLING HELPER ----------
  const isHomePage = pathname === "/" || pathname === "/about" || pathname === "/leadership" || pathname === "/gallery" || pathname === "/it-services" || pathname.startsWith("/it-services/") || pathname === "/it-solution" || pathname.startsWith("/it-solution/") || pathname === "/projects" || pathname.startsWith("/projects/") || pathname === "/products" || pathname.startsWith("/products/") || pathname === "/Research" || pathname === "/research" || pathname === "/team" || pathname === "/blog" || pathname === "/blogs" || pathname.startsWith("/blog/") || pathname.startsWith("/blogs/") || pathname === "/contact" || pathname === "/holidays";
  const headerBg =
    isScrolled || !isHomePage
      ? "bg-background/80 backdrop-blur-xl shadow-lg border-b border-border/30"
      : "bg-transparent";
  const textStyle =
    !isScrolled && isHomePage
      ? "text-white/90 hover:text-white hover:bg-white/10"
      : "text-muted-foreground hover:text-foreground hover:bg-muted/50";
  // Opaque backgrounds – no transparency ever, works over hero images and any section.
  // shadcn/next-themes stores --background as raw HSL channels, so we MUST wrap with hsl().
  const dropdownBg = !isScrolled && isHomePage
    ? "rgb(10, 10, 20)"          // near-black, 100% opaque – over hero
    : "hsl(var(--background))";  // always-opaque theme colour in light/dark
  const dropdownBorder = !isScrolled && isHomePage
    ? "rgba(255, 255, 255, 0.15)"
    : "hsl(var(--border))";
  // Flyout panels – same rule, just given a name for clarity
  const flyoutBg = dropdownBg;

  // ---------- AVATAR LETTER ----------
  const getAvatarLetter = (usr: any) => {
    if (!usr) return "";
    const isEmployee = Boolean(
      usr?.employee_id || usr?.is_employee || usr?.role === "employee"
    );
    return isEmployee ? "E" : "A";
  };

  // Sort GIS services so LiDAR (id 6) appears first
  const sortedGisServices = [...gisServices].sort((a, b) => {
    if (a.id === "6") return -1;
    if (b.id === "6") return 1;
    return 0;
  });

  const isAdminPage = pathname.startsWith("/admin1");

  return (
    <header
      className={`fixed top-0 z-40 w-full transition-all duration-300 ease-out ${headerBg} ${isAdminPage ? "lg:pl-64" : ""}`}
    >
      <div className="container flex h-16 md:h-20 items-center justify-between px-4 md:px-6 lg:px-8">
        {/* ---------- LOGO ---------- */}
        {!isAdminPage && (
          <motion.div
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 400, damping: 10 }}
          >
            <Link href="/" className="flex items-center gap-2 p-1 md:p-2">
              <div className="relative w-10 h-10">
                <Image
                  src="/diracai_logo.png"
                  alt="DiracAI Logo"
                  fill
                  className="object-contain rounded-l transition-all duration-300 p-1"
                />
              </div>
              <span
                className={`text-xl md:text-2xl font-bold transition-all duration-300 ${!isScrolled && isHomePage
                  ? "text-white drop-shadow-lg group-hover:drop-shadow-xl"
                  : "text-foreground group-hover:text-primary"
                  }`}
              >
                {companyName}
              </span>
            </Link>
          </motion.div>
        )}

        {/* ---------- DESKTOP NAVIGATION (ordered, now with whitespace-nowrap) ---------- */}
        <nav className="hidden md:flex items-center gap-0.5 lg:gap-1">
          {/* 1. Home */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.0 }}
          >
            <Link
              href="/"
              className={`relative px-2 lg:px-3 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-300 group flex items-center h-10 whitespace-nowrap ${textStyle} ${pathname === "/" ? "text-primary" : ""
                }`}
            >
              <span className="relative z-10">Home</span>
              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </motion.div>

          {/* 2. About Dropdown */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onMouseEnter={() => handleDropdownEnter("about")}
            onMouseLeave={handleDropdownLeave}
          >
            <button
              ref={aboutButtonRef}
              className={`relative px-2 lg:px-3 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-300 group flex items-center gap-1 h-10 whitespace-nowrap ${textStyle} ${["/about", "/gallery"].includes(pathname) ? "text-primary" : ""
                }`}
            >
              <span className="relative z-10">About Us</span>
              <ChevronDown
                className={`size-4 transition-transform duration-300 ${activeDropdown === "about" ? "rotate-180" : ""
                  }`}
              />
              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
            <AnimatePresence>
              {activeDropdown === "about" && (
                <motion.div
                  ref={aboutMenuRef}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="fixed left-0 right-0 top-16 md:top-20 w-full shadow-2xl z-40 border-b overflow-hidden"
                  style={{ background: dropdownBg, borderColor: dropdownBorder }}
                >
                  <div className="container mx-auto flex flex-col lg:flex-row">
                    {/* Left Column: Links */}
                    <div className="flex-1 py-8 px-4 md:px-6 lg:px-8">
                      <div className="flex justify-between items-end mb-6 border-b border-border/30 pb-2">
                        <h3 className={`text-xs font-bold tracking-[0.2em] uppercase ${!isScrolled && isHomePage ? "text-white/50" : "text-muted-foreground/70"}`}>
                          Discover DiracAI
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                        {aboutItems.map((item) => (
                          <div key={item.href} className="relative group">
                            <Link
                              href={item.href}
                              className={`block py-2.5 px-3 rounded-lg text-sm transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                                ? "text-white/80 hover:text-white hover:bg-white/10"
                                : "text-foreground/80 hover:text-foreground hover:bg-muted/50"} 
                                  ${pathname === item.href ? (!isScrolled && isHomePage ? "bg-white/10 text-white" : "bg-muted/50 text-foreground") : ""}`}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <span className="font-medium">{item.label}</span>
                              <ChevronRight className="size-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300" />
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right Column: Featured Section */}
                    <div className={`w-full lg:w-[400px] xl:w-[450px] flex-shrink-0 p-8 lg:p-10 ${!isScrolled && isHomePage ? "bg-white/5" : "bg-muted/30"}`}>
                      <h3 className={`text-xs font-bold tracking-[0.2em] uppercase mb-8 ${!isScrolled && isHomePage ? "text-white/50" : "text-foreground"}`}>
                        Featured
                      </h3>
                      <div className="mb-8">
                        <Link
                          href="/leadership"
                          className="group/btn block"
                          onClick={() => setActiveDropdown(null)}
                        >
                          <h4 className={`text-lg font-bold mb-3 flex items-center gap-2 ${!isScrolled && isHomePage ? "text-white group-hover/btn:text-blue-300" : "text-foreground group-hover/btn:text-primary"} transition-colors`}>
                            Meet Our Visionaries <ChevronRight className="size-4 opacity-0 group-hover/btn:opacity-100 group-hover/btn:translate-x-1 transition-all" />
                          </h4>
                          <p className={`text-sm leading-relaxed ${!isScrolled && isHomePage ? "text-white/70" : "text-foreground/80"}`}>
                            Our team is comprised of seasoned professionals with deep domain expertise, committed to guiding DiracAI's strategic vision and delivering unparalleled value.
                          </p>
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* 3. IT Services Dropdown */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            onMouseEnter={() => handleDropdownEnter("services")}
            onMouseLeave={handleDropdownLeave}
          >
            <Link
              href=""
              ref={servicesButtonRef}
              className={`relative px-2 lg:px-3 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-300 group flex items-center gap-1 h-10 whitespace-nowrap ${textStyle} ${pathname === "/it-services" || pathname.startsWith("/it-services/")
                ? "text-primary"
                : ""
                }`}
            >
              <span className="relative z-10">IT Services & Solutions </span>
              <ChevronDown
                className={`size-4 transition-transform duration-300 ${activeDropdown === "services" ? "rotate-180" : ""
                  }`}
              />
              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <AnimatePresence>
              {activeDropdown === "services" && services.length > 0 && (
                <motion.div
                  ref={servicesMenuRef}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="fixed left-0 right-0 top-16 md:top-20 w-full shadow-2xl z-40 border-b"
                  style={{ background: dropdownBg, borderColor: dropdownBorder }}
                >
                  <div className="container mx-auto flex flex-col lg:flex-row">
                    {/* Left Column: Services List */}
                    <div className="flex-1 py-8 px-4 md:px-6 lg:px-8">
                      <div className="flex justify-between items-end mb-6 border-b border-border/30 pb-2">
                        <h3 className={`text-xs font-bold tracking-[0.2em] uppercase ${!isScrolled && isHomePage ? "text-white/50" : "text-muted-foreground/70"}`}>
                          Explore our Services
                        </h3>
                        <Link
                          href="/it-services"
                          className={`text-sm font-medium flex items-center gap-1 group ${!isScrolled && isHomePage ? "text-blue-400 hover:text-blue-300" : "text-primary hover:text-primary/80"}`}
                          onClick={() => setActiveDropdown(null)}
                        >
                          View All <ChevronRight className="size-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-1">
                        {services.map((service, index) => {
                          const baseSlug = service.slug || generateServiceSlug(service.id, service.title);
                          const cacheKey = baseSlug;
                          const resolvedExplore = itExploreCache[cacheKey] !== undefined ? itExploreCache[cacheKey] ?? undefined : service.explore;
                          const hasSecondDropdown = (resolvedExplore?.subsections?.length ?? 0) > 0 || String(service.id) === "14";

                          const colIndex = index % 3;
                          const arrowPointsLeft = hoveredServiceId === service.id ? flyoutPos.openLeft : colIndex === 2;

                          return (
                            <div
                              key={service.id}
                              className="relative group"
                              onMouseEnter={(e) => {
                                if (itHoverTimeoutRef.current) clearTimeout(itHoverTimeoutRef.current);
                                const el = e.currentTarget as HTMLElement;
                                const rect = el.getBoundingClientRect();
                                const flyoutWidth = 280;
                                const canOpenRight = window.innerWidth - rect.right >= flyoutWidth + 12;
                                const openLeft = !canOpenRight;
                                const desiredLeft = openLeft ? rect.left - flyoutWidth - 10 : rect.right + 10;
                                const left = Math.min(Math.max(12, desiredLeft), window.innerWidth - flyoutWidth - 12);

                                setFlyoutPos({ top: rect.top, left, openLeft });
                                setHoveredServiceId(null);
                                requestAnimationFrame(() => {
                                  setHoveredServiceId(service.id);
                                  setHoveredServiceSlug(baseSlug);
                                  if (!resolvedExplore?.subsections?.length) {
                                    const numericPrefix = baseSlug.match(/^(\d+)-/)?.[1] || "";
                                    const candidates = Array.from(new Set([service.slug || "", service.id || "", baseSlug, numericPrefix])).filter(Boolean);
                                    void ensureItExplore(cacheKey, candidates);
                                  }
                                });
                              }}
                              onMouseLeave={() => {
                                itHoverTimeoutRef.current = setTimeout(() => {
                                  setHoveredServiceId(null);
                                  setHoveredServiceSlug(null);
                                }, 500);
                              }}
                            >
                              <Link
                                href={`/it-services/${baseSlug}`}
                                className={`block py-2.5 px-3 rounded-lg text-sm transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                                  ? "text-white/80 hover:text-white hover:bg-white/10"
                                  : "text-foreground/80 hover:text-foreground hover:bg-muted/50"} 
                                    ${hoveredServiceId === service.id ? (!isScrolled && isHomePage ? "bg-white/10 text-white" : "bg-muted/50 text-foreground") : ""}`}
                                onClick={() => { setActiveDropdown(null); setHoveredServiceId(null); setHoveredServiceSlug(null); }}
                              >
                                <span className="truncate pr-2 font-medium">{service.title}</span>
                                {hasSecondDropdown && (
                                  <ChevronRight className={`size-4 opacity-50 group-hover:opacity-100 transition-transform duration-300 ${arrowPointsLeft ? "rotate-180 group-hover:-translate-x-1" : "group-hover:translate-x-1"}`} />
                                )}
                              </Link>
                            </div>
                          );
                        })}
                      </div>

                      {itSolutions.length > 0 && (
                        <>
                          <div className="mt-8 flex justify-between items-end mb-6 border-b border-border/30 pb-2">
                            <h3 className={`text-xs font-bold tracking-[0.2em] uppercase ${!isScrolled && isHomePage ? "text-white/50" : "text-muted-foreground/70"}`}>
                              Explore our Solutions
                            </h3>
                            <Link
                              href="/it-solution"
                              className={`text-sm font-medium flex items-center gap-1 group ${!isScrolled && isHomePage ? "text-blue-400 hover:text-blue-300" : "text-primary hover:text-primary/80"}`}
                              onClick={() => setActiveDropdown(null)}
                            >
                              View All <ChevronRight className="size-4 group-hover:translate-x-1 transition-transform" />
                            </Link>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-1">
                            {itSolutions.map((solution, index) => {
                              const baseSlug = solution.slug || generateServiceSlug(solution.id, solution.title);
                              const cacheKey = baseSlug;
                              const resolvedExplore = solutionExploreCache[cacheKey] !== undefined ? solutionExploreCache[cacheKey] ?? undefined : solution.explore;
                              const hasSecondDropdown = (resolvedExplore?.subsections?.length ?? 0) > 0;

                              const colIndex = index % 3;
                              const arrowPointsLeft = hoveredServiceId === solution.id ? flyoutPos.openLeft : colIndex === 2;

                              return (
                                <div
                                  key={solution.id}
                                  className="relative group"
                                  onMouseEnter={(e) => {
                                    if (itHoverTimeoutRef.current) clearTimeout(itHoverTimeoutRef.current);
                                    const el = e.currentTarget as HTMLElement;
                                    const rect = el.getBoundingClientRect();
                                    const flyoutWidth = 280;
                                    const canOpenRight = window.innerWidth - rect.right >= flyoutWidth + 12;
                                    const openLeft = !canOpenRight;
                                    const desiredLeft = openLeft ? rect.left - flyoutWidth - 10 : rect.right + 10;
                                    const left = Math.min(Math.max(12, desiredLeft), window.innerWidth - flyoutWidth - 12);

                                    setFlyoutPos({ top: rect.top, left, openLeft });
                                    setHoveredServiceId(null);
                                    requestAnimationFrame(() => {
                                      setHoveredServiceId(solution.id);
                                      setHoveredServiceSlug(baseSlug);
                                      if (!resolvedExplore?.subsections?.length) {
                                        const numericPrefix = baseSlug.match(/^(\d+)-/)?.[1] || "";
                                        const candidates = Array.from(new Set([solution.slug || "", solution.id || "", baseSlug, numericPrefix])).filter(Boolean);
                                        void ensureSolutionExplore(cacheKey, candidates);
                                      }
                                    });
                                  }}
                                  onMouseLeave={() => {
                                    itHoverTimeoutRef.current = setTimeout(() => {
                                      setHoveredServiceId(null);
                                      setHoveredServiceSlug(null);
                                    }, 500);
                                  }}
                                >
                                  <Link
                                    href={`/it-solution/${baseSlug}`}
                                    className={`block py-2.5 px-3 rounded-lg text-sm transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                                      ? "text-white/80 hover:text-white hover:bg-white/10"
                                      : "text-foreground/80 hover:text-foreground hover:bg-muted/50"} 
                                        ${hoveredServiceId === solution.id ? (!isScrolled && isHomePage ? "bg-white/10 text-white" : "bg-muted/50 text-foreground") : ""}`}
                                    onClick={() => { setActiveDropdown(null); setHoveredServiceId(null); setHoveredServiceSlug(null); }}
                                  >
                                    <span className="truncate pr-2 font-medium">{solution.title}</span>
                                    {hasSecondDropdown && (
                                      <ChevronRight className={`size-4 opacity-50 group-hover:opacity-100 transition-transform duration-300 ${arrowPointsLeft ? "rotate-180 group-hover:-translate-x-1" : "group-hover:translate-x-1"}`} />
                                    )}
                                  </Link>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Right Column: Featured Section */}
                    <div className={`w-full lg:w-[400px] xl:w-[450px] flex-shrink-0 p-8 lg:p-10 ${!isScrolled && isHomePage ? "bg-white/5" : "bg-muted/30"}`}>
                      <h3 className={`text-xs font-bold tracking-[0.2em] uppercase mb-8 ${!isScrolled && isHomePage ? "text-white/50" : "text-foreground"}`}>
                        Featured
                      </h3>
                      <div className="mb-8">
                        <Link
                          href="/about"
                          className="group/btn block"
                          onClick={() => setActiveDropdown(null)}
                        >
                          <h4 className={`text-lg font-bold mb-3 flex items-center gap-2 ${!isScrolled && isHomePage ? "text-white group-hover/btn:text-blue-300" : "text-foreground group-hover/btn:text-primary"} transition-colors`}>
                            DiracAI Innovates: The Future of Enterprise AI <ChevronRight className="size-4 opacity-0 group-hover/btn:opacity-100 group-hover/btn:translate-x-1 transition-all" />
                          </h4>
                          <p className={`text-sm leading-relaxed ${!isScrolled && isHomePage ? "text-white/70" : "text-foreground/80"}`}>
                            Discover how our cutting-edge AI-driven software development is transforming industries globally. We empower businesses with scalable, intelligent solutions tailored for the digital age.
                          </p>
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* 4. GIS Services Dropdown */}
          {/* *** FIX 2: add missing onMouseLeave so GIS dropdown auto-closes *** */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            onMouseEnter={() => {
              if (gisHoverTimeoutRef.current) clearTimeout(gisHoverTimeoutRef.current);
              handleDropdownEnter("gis");
            }}
            onMouseLeave={() => {
              scheduleGisDropdownClose(500);
            }}
          >
            {/* <Link
              href="/gis-services"
              ref={gisButtonRef}
              className={`relative px-2 lg:px-3 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-300 group flex items-center gap-1 h-10 whitespace-nowrap ${textStyle} ${pathname.startsWith("/gis-services") ? "text-primary" : ""
                }`}
            >
              <span className="relative z-10">GIS Services</span>
              <ChevronDown
                className={`size-4 transition-transform duration-300 ${activeDropdown === "gis" ? "rotate-180" : ""
                  }`}
              />
              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link> */}
            {/* Invisible bridge to smooth mouse movement */}
            {activeDropdown === "gis" && (
              <div className="absolute top-full left-0 w-full h-4 bg-transparent" />
            )}
            <AnimatePresence>
              {activeDropdown === "gis" && (
                <motion.div
                  ref={gisMenuRef}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="absolute top-full left-0 mt-2 w-72 min-w-fit rounded-xl shadow-2xl z-40 border overflow-hidden"
                  style={{ background: dropdownBg, borderColor: dropdownBorder }}
                  onMouseEnter={() => {
                    if (gisHoverTimeoutRef.current) clearTimeout(gisHoverTimeoutRef.current);
                    handleDropdownEnter("gis");
                  }}
                >
                  <div className="p-2 max-h-96 overflow-y-auto">
                    {gisServicesLoading ? (
                      <div className="px-3 py-2 text-sm text-center">Loading...</div>
                    ) : gisServices.length === 0 ? (
                      <div className="px-3 py-2 text-sm text-center">No GIS services</div>
                    ) : (
                      sortedGisServices.map((service) => {
                        const isLidar = String(service.id) === "6";
                        const baseSlug = service.slug || service.id;
                        const cacheKey = baseSlug;
                        const resolvedExplore =
                          gisExploreCache[cacheKey] !== undefined
                            ? gisExploreCache[cacheKey] ?? undefined
                            : service.explore;
                        const hasSecondDropdown =
                          (resolvedExplore?.subsections?.length ?? 0) > 0 || isLidar;
                        return (
                          <div
                            key={service.id}
                            className="relative"
                            onMouseEnter={(e) => {
                              if (hasSecondDropdown) {
                                if (gisHoverTimeoutRef.current) clearTimeout(gisHoverTimeoutRef.current);
                                const el = e.currentTarget as HTMLElement;
                                const rect = el.getBoundingClientRect();
                                const flyoutWidth = 280;
                                const rightAvail = window.innerWidth - rect.right;
                                const leftAvail = rect.left;
                                const openLeft =
                                  rightAvail < flyoutWidth + 12 && leftAvail >= flyoutWidth + 12;
                                const desiredLeft = openLeft
                                  ? rect.left - flyoutWidth - 10
                                  : rect.right + 10;
                                const left = Math.min(Math.max(12, desiredLeft), window.innerWidth - flyoutWidth - 12);
                                setGisFlyoutPos({ top: rect.top, left, openLeft });
                                setHoveredGisLidar(false);
                                requestAnimationFrame(() => {
                                  setHoveredGisLidar(true);
                                  setHoveredGisLidarSlug(baseSlug);
                                  if (!resolvedExplore?.subsections?.length) {
                                    const candidates = Array.from(
                                      new Set([service.slug || "", service.id || "", baseSlug])
                                    ).filter(Boolean);
                                    void ensureGisExplore(cacheKey, candidates);
                                  }
                                });
                              }
                            }}
                            onMouseLeave={() => {
                              if (hasSecondDropdown) {
                                scheduleGisDropdownClose(550);
                              }
                            }}
                          >
                            <Link
                              href={`/gis-services/${baseSlug}`}
                              className={`block px-3 py-2 rounded-lg text-sm transition-all duration-200 ${!isScrolled && isHomePage
                                ? "text-white hover:bg-white/10 hover:text-white"
                                : "text-foreground/80 hover:bg-muted/80 hover:text-primary"
                                }`}
                              onClick={() => {
                                setActiveDropdown(null);
                                setHoveredGisLidar(false);
                                setHoveredGisLidarSlug(null);
                              }}
                            >
                              <div className="flex items-center justify-between">
                                {hasSecondDropdown && gisFlyoutPos.openLeft && (
                                  <ChevronRight className="size-3 opacity-50 flex-shrink-0 mr-2 rotate-180" />
                                )}
                                <span className="truncate flex-1">{service.title}</span>
                                {hasSecondDropdown && !gisFlyoutPos.openLeft && (
                                  <ChevronRight className="size-3 opacity-50 flex-shrink-0 ml-2" />
                                )}
                              </div>
                            </Link>
                          </div>
                        );
                      })
                    )}
                    {!gisServicesLoading && gisServices.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-border/30">
                        <Link
                          href="/gis-services"
                          className={`block text-center py-1.5 rounded-lg text-xs font-medium transition-all duration-300 ${!isScrolled && isHomePage
                            ? "text-white/70 hover:bg-white/10"
                            : "text-muted-foreground hover:bg-muted/50"
                            }`}
                          onClick={() => setActiveDropdown(null)}
                        >
                          View All GIS Services →
                        </Link>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* 5. Projects Dropdown */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            onMouseEnter={() => handleDropdownEnter("projects")}
            onMouseLeave={handleDropdownLeave}
          >
            <button
              ref={projectsButtonRef}
              className={`relative px-2 lg:px-3 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-300 group flex items-center gap-1 h-10 whitespace-nowrap ${textStyle} ${["/projects", "/products", "/research-development"].includes(pathname)
                ? "text-primary"
                : ""
                }`}
            >
              <span className="relative z-10">Projects</span>
              <ChevronDown
                className={`size-4 transition-transform duration-300 ${activeDropdown === "projects" ? "rotate-180" : ""
                  }`}
              />
              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
            <AnimatePresence>
              {activeDropdown === "projects" && (
                <motion.div
                  ref={projectsMenuRef}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="fixed left-0 right-0 top-16 md:top-20 w-full shadow-2xl z-40 border-b overflow-hidden"
                  style={{ background: dropdownBg, borderColor: dropdownBorder }}
                >
                  <div className="container mx-auto flex flex-col lg:flex-row">
                    {/* Left Column: Links */}
                    <div className="flex-1 py-8 px-4 md:px-6 lg:px-8">
                      <div className="flex justify-between items-end mb-6 border-b border-border/30 pb-2">
                        <h3 className={`text-xs font-bold tracking-[0.2em] uppercase ${!isScrolled && isHomePage ? "text-white/50" : "text-muted-foreground/70"}`}>
                          Our Work
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                        {projectsItems.map((item) => (
                          <div key={item.href} className="relative group">
                            <Link
                              href={item.href}
                              className={`block py-2.5 px-3 rounded-lg text-sm transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                                ? "text-white/80 hover:text-white hover:bg-white/10"
                                : "text-foreground/80 hover:text-foreground hover:bg-muted/50"} 
                                  ${pathname === item.href ? (!isScrolled && isHomePage ? "bg-white/10 text-white" : "bg-muted/50 text-foreground") : ""}`}
                              onClick={() => setActiveDropdown(null)}
                            >
                              <span className="font-medium">{item.label}</span>
                              <ChevronRight className="size-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300" />
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right Column: Featured Section */}
                    <div className={`w-full lg:w-[400px] xl:w-[450px] flex-shrink-0 p-8 lg:p-10 ${!isScrolled && isHomePage ? "bg-white/5" : "bg-muted/30"}`}>
                      <h3 className={`text-xs font-bold tracking-[0.2em] uppercase mb-8 ${!isScrolled && isHomePage ? "text-white/50" : "text-foreground"}`}>
                        Featured
                      </h3>
                      <div className="mb-8">
                        <Link
                          href="/Research"
                          className="group/btn block"
                          onClick={() => setActiveDropdown(null)}
                        >
                          <h4 className={`text-lg font-bold mb-3 flex items-center gap-2 ${!isScrolled && isHomePage ? "text-white group-hover/btn:text-blue-300" : "text-foreground group-hover/btn:text-primary"} transition-colors`}>
                            Pioneering Future Technologies <ChevronRight className="size-4 opacity-0 group-hover/btn:opacity-100 group-hover/btn:translate-x-1 transition-all" />
                          </h4>
                          <p className={`text-sm leading-relaxed ${!isScrolled && isHomePage ? "text-white/70" : "text-foreground/80"}`}>
                            Explore our latest Research & Development projects pushing the boundaries of AI, GIS, and enterprise solutions.
                          </p>
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          {/* 6. Products */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Link
              href="/products"
              className={`relative px-2 lg:px-3 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-300 group flex items-center h-10 whitespace-nowrap ${textStyle
                } ${pathname === "/products" || pathname.startsWith("/products/")
                  ? "text-primary"
                  : ""
                }`}
            >
              <span className="relative z-10">Products</span>
              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </motion.div>

          {/* 6. Team */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Link
              href="/team"
              className={`relative px-2 lg:px-3 py-2 text-xs lg:text-sm font-medium rounded-lg transition-all duration-300 group flex items-center h-10 whitespace-nowrap ${textStyle} ${pathname === "/team" ? "text-primary" : ""
                }`}
            >
              <span className="relative z-10">Team</span>
              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </motion.div>



          {/* 8. Contact */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <NavLink
              href="/contact"
              className={`${textStyle} ${pathname === "/contact" ? "text-primary" : ""
                }`}
            >
              Contact Us
            </NavLink>
          </motion.div>
        </nav>

        {/* ---------- DESKTOP ACTION BUTTONS (unchanged) ---------- */}
        <div className="hidden md:flex gap-3 items-center">

          <Link href="/contact">
            <Button
              className={`relative rounded-full px-4 lg:px-6 py-2.5 font-medium transition-all duration-300 group overflow-hidden ${!isScrolled && isHomePage
                ? "bg-white/95 text-[#245091] hover:bg-white hover:shadow-2xl hover:shadow-white/25"
                : "bg-[#245091] text-white hover:bg-[#245091]/90 hover:shadow-lg hover:shadow-[#245091]/25"
                }`}
            >
              <span className="relative z-10 flex items-center gap-2 text-sm lg:text-base whitespace-nowrap">
                Schedule Consultation
                <ChevronRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </Button>
          </Link>

          {/* Auth */}
          {loading ? (
            <div className="w-10 h-10 rounded-full bg-muted/40 animate-pulse" />
          ) : user ? (
            <div className="relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((s) => !s)}
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ring-1 ring-border/20 transition-shadow ${!isScrolled && isHomePage
                  ? "bg-white text-[#245091]"
                  : "bg-[#245091] text-white"
                  }`}
                aria-expanded={profileMenuOpen}
                aria-label="Open profile menu"
              >
                {getAvatarLetter(user)}
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl shadow-lg z-40 overflow-hidden bg-popover border border-border/30">
                  <button
                    className="w-full text-left px-4 py-3 hover:bg-muted/10"
                    onClick={() => {
                      // Route employees to their own dashboard, admins to admin dashboard
                      const isEmployee = !!(user as any)?.employee_id;
                      window.location.href = isEmployee ? "/employee/dashboard" : "/admin1/dashboard";
                    }}
                  >
                    Dashboard
                  </button>
                  <button
                    className="w-full text-left px-4 py-3 border-t hover:bg-muted/10"
                    onClick={async () => {
                      await logout();
                      setProfileMenuOpen(false);
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login">
              <Button
                className={`relative rounded-full px-4 lg:px-6 py-2.5 font-medium transition-all duration-300 group overflow-hidden ${!isScrolled && isHomePage
                  ? "bg-transparent text-white hover:bg-white/10 hover:text-white"
                  : "bg-[#245091] text-white hover:bg-[#245091]/90 hover:shadow-lg hover:shadow-[#245091]/25"
                  }`}
              >
                <span className="relative z-10 flex items-center gap-2 text-sm lg:text-base whitespace-nowrap">
                  Login
                  <ChevronRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Button>
            </Link>
          )}
        </div>

        {/* ---------- MOBILE MENU BUTTON ---------- */}
        <div className="flex items-center gap-3 md:hidden">

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`rounded-full transition-all duration-300 ${!isScrolled && isHomePage
              ? "text-white hover:bg-white/20 backdrop-blur-sm"
              : "text-foreground hover:bg-muted"
              }`}
          >
            <div className="relative">
              {mobileMenuOpen ? (
                <X className="size-6 transition-transform duration-300 rotate-90" />
              ) : (
                <Menu className="size-6 transition-transform duration-300" />
              )}
            </div>
            <span className="sr-only">Toggle menu</span>
          </Button>
        </div>
      </div>

      {/* ---------- MOBILE MENU (unchanged order) ---------- */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className={`md:hidden absolute top-20 inset-x-4 max-h-[calc(100vh-100px)] overflow-y-auto rounded-2xl backdrop-blur-xl border shadow-2xl ${!isScrolled && isHomePage
              ? "bg-black/80 border-white/20 shadow-black/50"
              : "bg-background/95 border-border/30 shadow-black/10"
              }`}
          >
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                {/* 1. Home */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.0 }}
                >
                  <Link
                    href="/"
                    className={`block px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 ${!isScrolled && isHomePage
                      ? "text-white hover:bg-white/10 hover:text-white"
                      : "text-foreground hover:bg-muted/50"
                      }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Home
                  </Link>
                </motion.div>

                {/* 2. About dropdown */}
                <div className="space-y-1">
                  <button
                    onClick={() => setMobileAboutMenuOpen(!mobileAboutMenuOpen)}
                    className={`w-full text-left px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                      ? "text-white hover:bg-white/10 hover:text-white"
                      : "text-foreground hover:bg-muted/50"
                      }`}
                  >
                    <span>About</span>
                    <ChevronDown
                      className={`size-4 transition-transform duration-300 ${mobileAboutMenuOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <AnimatePresence>
                    {mobileAboutMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="pl-4 space-y-1 overflow-hidden"
                      >
                        {aboutItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                              ? "text-white/80 hover:text-white hover:bg-white/10"
                              : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                              }`}
                            onClick={() => {
                              setMobileMenuOpen(false);
                              setMobileAboutMenuOpen(false);
                            }}
                          >
                            {item.label}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 3. IT Services dropdown */}
                <div className="space-y-1">
                  <button
                    onClick={() => setMobileItMenuOpen(!mobileItMenuOpen)}
                    className={`w-full text-left px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                      ? "text-white hover:bg-white/10 hover:text-white"
                      : "text-foreground hover:bg-muted/50"
                      } ${pathname === "/it-services" || pathname.startsWith("/it-services/")
                        ? "text-primary"
                        : ""
                      }`}
                  >
                    <span>IT Services & Solutions</span>
                    <ChevronDown
                      className={`size-4 transition-transform duration-300 ${mobileItMenuOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <AnimatePresence>
                    {mobileItMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="pl-4 space-y-1 overflow-hidden"
                      >
                        {services.map((service) => {
                          const baseSlug =
                            service.slug || generateServiceSlug(service.id, service.title);
                          const subsections = Array.isArray(service.explore?.subsections)
                            ? service.explore!.subsections
                            : [];
                          const fallbackSubs =
                            String(service.id) === "14" && subsections.length === 0
                              ? LIDAR_SUBSECTIONS.map((t) => ({
                                title: t,
                                slug: t
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, "-")
                                  .replace(/(^-|-$)/g, ""),
                              }))
                              : [];

                          const effectiveSubs =
                            subsections.length > 0 ? subsections : fallbackSubs;

                          return (
                            <div key={service.id} className="space-y-1">
                              <Link
                                href={`/it-services/${baseSlug}`}
                                className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                                  ? "text-white/80 hover:text-white hover:bg-white/10"
                                  : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                                  }`}
                                onClick={() => {
                                  setMobileMenuOpen(false);
                                  setMobileItMenuOpen(false);
                                }}
                              >
                                {service.title}
                              </Link>

                              {effectiveSubs.length > 0 && (
                                <div className="pl-4 space-y-1">
                                  {effectiveSubs.map((sub, idx) => (
                                    <Link
                                      key={`${sub.slug}-${idx}`}
                                      href={`/it-services/${baseSlug}/${sub.slug}`}
                                      className={`block px-4 py-2 text-xs font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                                        ? "text-white/70 hover:text-white hover:bg-white/10"
                                        : "text-foreground/70 hover:text-foreground hover:bg-muted/50"
                                        }`}
                                      onClick={() => {
                                        setMobileMenuOpen(false);
                                        setMobileItMenuOpen(false);
                                      }}
                                    >
                                      {sub.title}
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        <Link
                          href="/it-services"
                          className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                            ? "text-white/80 hover:text-white hover:bg-white/10"
                            : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                            }`}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setMobileItMenuOpen(false);
                          }}
                        >
                          View All IT Services →
                        </Link>

                        {itSolutions.length > 0 && (
                          <div className="pt-4 mt-4 border-t border-border/30">
                            <div className={`px-4 pb-2 text-xs font-bold tracking-[0.2em] uppercase ${!isScrolled && isHomePage ? "text-white/50" : "text-muted-foreground/70"}`}>
                              Explore our Solutions
                            </div>
                            {itSolutions.map((solution) => {
                              const baseSlug = solution.slug || generateServiceSlug(solution.id, solution.title);
                              const subsections = Array.isArray(solution.explore?.subsections)
                                ? solution.explore!.subsections
                                : [];

                              return (
                                <div key={solution.id} className="space-y-1">
                                  <Link
                                    href={`/it-solution/${baseSlug}`}
                                    className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                                      ? "text-white/80 hover:text-white hover:bg-white/10"
                                      : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                                      }`}
                                    onClick={() => {
                                      setMobileMenuOpen(false);
                                      setMobileItMenuOpen(false);
                                    }}
                                  >
                                    {solution.title}
                                  </Link>

                                  {subsections.length > 0 && (
                                    <div className="pl-4 space-y-1">
                                      {subsections.map((sub, idx) => (
                                        <Link
                                          key={`${sub.slug}-${idx}`}
                                          href={`/it-solution/${baseSlug}/${sub.slug}`}
                                          className={`block px-4 py-2 text-xs font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                                            ? "text-white/70 hover:text-white hover:bg-white/10"
                                            : "text-foreground/70 hover:text-foreground hover:bg-muted/50"
                                            }`}
                                          onClick={() => {
                                            setMobileMenuOpen(false);
                                            setMobileItMenuOpen(false);
                                          }}
                                        >
                                          {sub.title}
                                        </Link>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                            <Link
                              href="/it-solution"
                              className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                                ? "text-white/80 hover:text-white hover:bg-white/10"
                                : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                                }`}
                              onClick={() => {
                                setMobileMenuOpen(false);
                                setMobileItMenuOpen(false);
                              }}
                            >
                              View All IT Solutions →
                            </Link>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 4. GIS Services dropdown */}
                {/* <div className="space-y-1">
                  <button
                    onClick={() => setMobileGisMenuOpen(!mobileGisMenuOpen)}
                    className={`w-full text-left px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                      ? "text-white hover:bg-white/10 hover:text-white"
                      : "text-foreground hover:bg-muted/50"
                      }`}
                  >
                    <span>GIS Services</span>
                    <ChevronDown
                      className={`size-4 transition-transform duration-300 ${mobileGisMenuOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <AnimatePresence>
                    {mobileGisMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="pl-4 space-y-1 overflow-hidden"
                      >
                        {sortedGisServices.map((service) => {
                          const baseSlug = service.slug || service.id;
                          const subsections = Array.isArray(service.explore?.subsections)
                            ? service.explore!.subsections
                            : [];
                          const fallbackSubs =
                            String(service.id) === "6" && subsections.length === 0
                              ? LIDAR_SUBSECTIONS.map((t) => ({
                                title: t,
                                slug: t
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, "-")
                                  .replace(/(^-|-$)/g, ""),
                              }))
                              : [];
                          const effectiveSubs =
                            subsections.length > 0 ? subsections : fallbackSubs;

                          return (
                            <div key={service.id} className="space-y-1">
                              <Link
                                href={`/gis-services/${baseSlug}`}
                                className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                                  ? "text-white/80 hover:text-white hover:bg-white/10"
                                  : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                                  }`}
                                onClick={() => {
                                  setMobileMenuOpen(false);
                                  setMobileGisMenuOpen(false);
                                }}
                              >
                                {service.title}
                              </Link>
                              {effectiveSubs.length > 0 && (
                                <div className="pl-4 space-y-1">
                                  {effectiveSubs.map((sub, idx) => (
                                    <Link
                                      key={`${sub.slug}-${idx}`}
                                      href={`/gis-services/${baseSlug}/${sub.slug}`}
                                      className={`block px-4 py-2 text-xs font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                                        ? "text-white/70 hover:text-white hover:bg-white/10"
                                        : "text-foreground/70 hover:text-foreground hover:bg-muted/50"
                                        }`}
                                      onClick={() => {
                                        setMobileMenuOpen(false);
                                        setMobileGisMenuOpen(false);
                                      }}
                                    >
                                      {sub.title}
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        <Link
                          href="/gis-services"
                          className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                            ? "text-white/80 hover:text-white hover:bg-white/10"
                            : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                            }`}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setMobileGisMenuOpen(false);
                          }}
                        >
                          View All GIS Services →
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div> */}

                {/* 5. Projects dropdown */}
                <div className="space-y-1">
                  <button
                    onClick={() => setMobileProjectsMenuOpen(!mobileProjectsMenuOpen)}
                    className={`w-full text-left px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 flex items-center justify-between ${!isScrolled && isHomePage
                      ? "text-white hover:bg-white/10 hover:text-white"
                      : "text-foreground hover:bg-muted/50"
                      }`}
                  >
                    <span>Projects</span>
                    <ChevronDown
                      className={`size-4 transition-transform duration-300 ${mobileProjectsMenuOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  <AnimatePresence>
                    {mobileProjectsMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="pl-4 space-y-1 overflow-hidden"
                      >
                        {projectsItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`block px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 ${!isScrolled && isHomePage
                              ? "text-white/80 hover:text-white hover:bg-white/10"
                              : "text-foreground/80 hover:text-foreground hover:bg-muted/50"
                              }`}
                            onClick={() => {
                              setMobileMenuOpen(false);
                              setMobileProjectsMenuOpen(false);
                            }}
                          >
                            {item.label}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 6. Team */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Link
                    href="/team"
                    className={`block px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 ${!isScrolled && isHomePage
                      ? "text-white hover:bg-white/10 hover:text-white"
                      : "text-foreground hover:bg-muted/50"
                      }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Team
                  </Link>
                </motion.div>



                {/* 8. Contact */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <Link
                    href="/contact"
                    className={`block px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 ${!isScrolled && isHomePage
                      ? "text-white hover:bg-white/10 hover:text-white"
                      : "text-foreground hover:bg-muted/50"
                      }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Contact Us
                  </Link>
                </motion.div>
              </div>

              {/* Mobile action buttons (unchanged) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="pt-4 border-t border-white/10"
              >
                <div className="flex flex-col gap-3">
                  <Link href="/contact" onClick={() => setMobileMenuOpen(false)}>
                    <Button
                      className={`w-full rounded-xl py-3 font-medium transition-all duration-300 ${!isScrolled && isHomePage
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-primary text-primary-foreground hover:bg-primary/90"
                        }`}
                    >
                      Schedule Consultation
                      <ChevronRight className="ml-2 size-4" />
                    </Button>
                  </Link>

                  {user ? (
                    <>
                      <Link
                        href={(user as any)?.employee_id ? "/employee/dashboard" : "/admin1/dashboard"}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Button
                          className={`w-full rounded-xl py-3 font-medium transition-all duration-300 ${!isScrolled && isHomePage
                            ? "bg-white text-blue-600 hover:bg-white/90"
                            : "bg-primary text-primary-foreground hover:bg-primary/90"
                            }`}
                        >
                          Dashboard
                          <ChevronRight className="ml-2 size-4" />
                        </Button>
                      </Link>
                      <Button
                        className={`w-full rounded-xl py-3 font-medium transition-all duration-300 ${!isScrolled && isHomePage
                          ? "bg-transparent text-white hover:bg-white/10"
                          : "bg-muted text-foreground hover:bg-muted/70"
                          }`}
                        onClick={async () => {
                          await logout();
                          setMobileMenuOpen(false);
                        }}
                      >
                        Logout
                      </Button>
                    </>
                  ) : (
                    <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button
                        className={`w-full rounded-xl py-3 font-medium transition-all duration-300 ${!isScrolled && isHomePage
                          ? "bg-transparent text-white hover:bg-white/10"
                          : "bg-muted text-foreground hover:bg-muted/70"
                          }`}
                      >
                        Login
                        <ChevronRight className="ml-2 size-4" />
                      </Button>
                    </Link>
                  )}
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom scrollbar styles */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: hsl(var(--primary) / 0.3);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: hsl(var(--primary) / 0.5);
        }
      `}</style>

      {/* GIS Second Dropdown Flyout */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {activeDropdown === "gis" && hoveredGisLidar && (() => {
              const hovered = gisServices.find(
                (s) => (s.slug || s.id) === (hoveredGisLidarSlug || "")
              );
              const apiSlug = hoveredGisLidarSlug || (hovered?.slug || hovered?.id || "");
              const resolvedExplore =
                apiSlug && gisExploreCache[apiSlug] !== undefined
                  ? gisExploreCache[apiSlug] ?? undefined
                  : hovered?.explore;
              const dynamicSubs = resolvedExplore?.subsections ?? [];
              const isLoading = apiSlug ? !!gisExploreLoading[apiSlug] : false;
              const isLidar = String(hovered?.id ?? "") === "6";
              const fallbackSubs = isLidar
                ? LIDAR_SUBSECTIONS.map((t) => ({
                  title: t,
                  slug: t
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/(^-|-$)/g, ""),
                }))
                : [];
              const subsections = dynamicSubs.length > 0 ? dynamicSubs : fallbackSubs;

              const exploreTitle =
                typeof resolvedExplore?.title === "string" && resolvedExplore.title.trim()
                  ? resolvedExplore.title.trim()
                  : hovered
                    ? `Explore ${hovered.title}`
                    : "Explore";

              const serviceSlug = apiSlug;
              if (!serviceSlug) return null;
              if (subsections.length === 0 && !isLoading) return null;

              return (
                <motion.div
                  key={`gis-flyout-${serviceSlug}`}
                  ref={gisFlyoutRef}
                  initial={{ opacity: 0, x: -10, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -10, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="fixed w-[280px] rounded-xl shadow-2xl z-50 overflow-hidden border pointer-events-auto"
                  style={{
                    top: gisFlyoutPos.top,
                    left: gisFlyoutPos.left,
                    background: flyoutBg,
                    borderColor: dropdownBorder,
                  }}
                  onMouseEnter={() => {
                    if (gisHoverTimeoutRef.current) clearTimeout(gisHoverTimeoutRef.current);
                    handleDropdownEnter("gis");
                    setHoveredGisLidar(true);
                  }}
                  onMouseLeave={() => {
                    scheduleGisDropdownClose(500);
                  }}
                >
                  <div className="px-3 py-2 border-b border-border/30">
                    <div className={`text-xs font-semibold truncate ${!isScrolled && isHomePage ? "text-white" : "text-foreground"}`}>{exploreTitle}</div>
                  </div>
                  <div className="p-2 max-h-80 overflow-y-auto custom-scrollbar">
                    <div className="space-y-1">
                      {subsections.length === 0 && isLoading ? (
                        <div
                          className={`px-2 py-2 text-xs font-medium ${!isScrolled && isHomePage ? "text-white/80" : "text-muted-foreground"
                            }`}
                        >
                          Loading...
                        </div>
                      ) : (
                        subsections.map((sub, idx) => (
                          <Link
                            key={`${sub.slug}-${idx}`}
                            href={`/gis-services/${serviceSlug}/${sub.slug}`}
                            className={`block px-2 py-2 rounded-lg text-xs font-medium transition-all duration-200 ${!isScrolled && isHomePage
                              ? "text-white hover:bg-white/10 hover:text-white"
                              : "text-foreground/80 hover:bg-muted/80 hover:text-primary"
                              }`}
                            onClick={() => {
                              setActiveDropdown(null);
                              setHoveredGisLidar(false);
                              setHoveredGisLidarSlug(null);
                            }}
                          >
                            {sub.title}
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}

      {/* IT Second Dropdown Flyout */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {activeDropdown === "services" && hoveredServiceId && (() => {
              const hovered = services.find((s) => s.id === hoveredServiceId) || null;
              const cacheKey = hoveredServiceSlug || hovered?.slug || hovered?.id || "";
              const resolvedExplore =
                cacheKey && itExploreCache[cacheKey] !== undefined
                  ? itExploreCache[cacheKey] ?? undefined
                  : hovered?.explore;
              const dynamicSubs = resolvedExplore?.subsections ?? [];
              const isLoading = cacheKey ? !!itExploreLoading[cacheKey] : false;
              const fallbackSubs =
                hoveredServiceId === "14"
                  ? LIDAR_SUBSECTIONS.map((t) => ({
                    title: t,
                    slug: t
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, ""),
                  }))
                  : [];
              const subsections = dynamicSubs.length > 0 ? dynamicSubs : fallbackSubs;

              const exploreTitle =
                typeof resolvedExplore?.title === "string" && resolvedExplore.title.trim()
                  ? resolvedExplore.title.trim()
                  : hovered
                    ? `Explore ${hovered.title}`
                    : "Explore";

              const baseSlug = cacheKey;
              if (!baseSlug) return null;
              if (subsections.length === 0 && !isLoading) return null;

              return (
                <motion.div
                  key={`it-flyout-${hoveredServiceId}`}
                  ref={servicesFlyoutRef}
                  initial={{ opacity: 0, x: -10, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -10, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="fixed w-[280px] rounded-xl shadow-2xl z-50 overflow-hidden border pointer-events-auto"
                  style={{
                    top: flyoutPos.top,
                    left: flyoutPos.left,
                    background: flyoutBg,
                    borderColor: dropdownBorder,
                  }}
                  onMouseEnter={() => {
                    if (itHoverTimeoutRef.current) clearTimeout(itHoverTimeoutRef.current);
                    handleDropdownEnter("services");
                    setHoveredServiceId(hoveredServiceId);
                    setHoveredServiceSlug(baseSlug);
                  }}
                  onMouseLeave={() => {
                    if (itHoverTimeoutRef.current) clearTimeout(itHoverTimeoutRef.current);
                    itHoverTimeoutRef.current = setTimeout(() => {
                      setHoveredServiceId(null);
                      setHoveredServiceSlug(null);
                      handleDropdownLeave();
                    }, 350);
                  }}
                >
                  <div className="px-3 py-2 border-b border-border/30">
                    <div className={`text-xs font-semibold truncate ${!isScrolled && isHomePage ? "text-white" : "text-foreground"}`}>{exploreTitle}</div>
                  </div>
                  <div className="p-2 max-h-80 overflow-y-auto custom-scrollbar">
                    <div className="space-y-1">
                      {subsections.length === 0 && isLoading ? (
                        <div
                          className={`px-2 py-2 text-xs font-medium ${!isScrolled && isHomePage ? "text-white/70" : "text-muted-foreground"
                            }`}
                        >
                          Loading...
                        </div>
                      ) : (
                        subsections.map((sub, idx) => (
                          <Link
                            key={`${sub.slug}-${idx}`}
                            href={`/it-services/${baseSlug}/${sub.slug}`}
                            className={`block px-2 py-2 rounded-lg text-xs font-medium transition-all duration-200 ${!isScrolled && isHomePage
                              ? "text-white hover:bg-white/10 hover:text-white"
                              : "text-foreground/80 hover:bg-muted/80 hover:text-primary"
                              }`}
                            onClick={() => {
                              setActiveDropdown(null);
                              setHoveredServiceId(null);
                              setHoveredServiceSlug(null);
                            }}
                          >
                            {sub.title}
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}
    </header>
  );
}

export function Header() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return <HeaderInner />;
}




