"use client";

import { API_URL } from "@/lib/config";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import useAuth from "@/hooks/useAuth";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  Briefcase,
  LogIn,
} from "lucide-react";
import { setAdminTokens, setEmployeeTokens } from "@/lib/auth-tokens";

type LoginMode = "admin" | "employee";

// Props for the InputWithIcon component
interface InputWithIconProps {
  icon: React.ElementType;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  required?: boolean;
  showToggle?: boolean;
  onToggle?: () => void;
  showPassword?: boolean;
}

// Move InputWithIcon outside the main component
const InputWithIcon = ({
  icon: Icon,
  type,
  value,
  onChange,
  placeholder,
  required = false,
  showToggle,
  onToggle,
  showPassword,
}: InputWithIconProps) => (
  <div className="relative">
    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
      <Icon className="w-5 h-5" />
    </span>

    <input
      type={showToggle ? (showPassword ? "text" : "password") : type}
      value={value}
      onChange={onChange}
      className="w-full pl-10 pr-10 py-3 rounded-xl border border-input bg-background text-card-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary transition shadow-sm"
      placeholder={placeholder}
      required={required}
    />

    {showToggle && onToggle && (
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
      >
        {showPassword ? (
          <EyeOff className="w-5 h-5" />
        ) : (
          <Eye className="w-5 h-5" />
        )}
      </button>
    )}
  </div>
);

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();

  const [mode, setMode] = useState<LoginMode>(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const m = (sp.get("mode") || sp.get("tab") || sp.get("role") || "").toLowerCase();
      if (m === "employee") return "employee";
    }
    return "admin";
  });

  // Admin state
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Employee login state
  const [empLoginId, setEmpLoginId] = useState("");
  const [empPassword, setEmpPassword] = useState("");
  const [showEmpPassword, setShowEmpPassword] = useState(false);

  // Common
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const m = (sp.get("mode") || sp.get("tab") || sp.get("role") || "").toLowerCase();
      if (m === "employee") {
        setMode("employee");
      } else if (m === "admin") {
        setMode("admin");
      }
    }
  }, []);

  // ---------------------------------------------------------
  // Admin Login
  // ---------------------------------------------------------
const handleAdminSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  setError("");
  setSuccessMsg("");
  setLoading(true);

  try {
    const res = await fetch(`${API_URL}/api/token/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: identifier.trim(),
        password,
      }),
    });

    const data = await res.json();

    if (res.ok) {
      setAdminTokens(data.access, data.refresh);

      if (auth.adminLogin) {
        await auth.adminLogin(data.access, data.refresh);
      } else {
        await auth.login(data.access, { role: "admin", refresh: data.refresh });
      }

      router.push("/admin1/dashboard");
    } else {
      setError(
        data.detail ||
          data.message ||
          Object.values(data).flat().join(", ") ||
          "Invalid credentials"
      );
    }
  } catch (error) {
    console.error("Admin login error:", error);
    setError("Something went wrong!");
  } finally {
    setLoading(false);
  }
};

  // ---------------------------------------------------------
  // Employee Direct Login
  // ---------------------------------------------------------
  const handleEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/employee/login/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          login_id: empLoginId.trim(),
          password: empPassword,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        const access = data?.access;
        const refresh = data?.refresh;
        if (!access) {
          setError("Login succeeded but token is missing");
          return;
        }

        setEmployeeTokens(access, refresh);

        if (auth.employeeLogin) {
          await auth.employeeLogin(access, refresh);
        } else {
          await auth.login(access, { role: "employee", refresh });
        }

        router.push("/employee/dashboard");
      } else {
        const msg =
          data?.detail ||
          data?.message ||
          (data && typeof data === "object"
            ? Object.values(data).flat().join(", ")
            : "") ||
          "Invalid credentials";
        setError(msg);
      }
    } catch (err) {
      console.error("Employee login error:", err);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary/20 p-4">
      <div className="bg-card border-0 rounded-3xl shadow-[0_12px_36px_rgba(15,23,42,0.14)] px-6 py-8 md:px-8 md:py-12 w-full max-w-md flex flex-col items-center space-y-6">

        {/* Logo */}
        <div className="flex flex-col items-center gap-2">
          <Image
            src="/logo.png"
            width={60}
            height={60}
            alt="Logo"
            className="rounded-xl shadow"
          />

          <p className="text-2xl font-bold text-primary">
            DiracAI
          </p>
        </div>

        {/* Main Tabs: Admin / Employee */}
        <div className="flex w-full bg-muted/50 p-1 rounded-xl">
          <button
            onClick={() => {
              setMode("admin");
              setError("");
              setSuccessMsg("");
            }}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition flex items-center justify-center gap-2 ${
              mode === "admin"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Admin
          </button>

          <button
            onClick={() => {
              setMode("employee");
              setError("");
              setSuccessMsg("");
            }}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition flex items-center justify-center gap-2 ${
              mode === "employee"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="w-4 h-4" />
            Employee
          </button>

        </div>

        {/* Error Message */}
        {error && (
          <div className="w-full flex items-center gap-2 text-red-500 bg-red-100/50 border border-destructive/30 rounded-xl py-2 px-4 text-sm">
            <span className="w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center text-xs">
              !
            </span>

            {error}
          </div>
        )}

        {/* Success Message */}
        {successMsg && (
          <div className="w-full flex items-center gap-2 text-green-600 bg-green-100/50 border border-green-300 rounded-xl py-2 px-4 text-sm">
            <span className="w-5 h-5 rounded-full bg-green-500 text-white flex items-center justify-center text-xs">
              ✓
            </span>

            {successMsg}
          </div>
        )}

        {/* ------------------------------------------------ */}
        {/* Admin Form */}
        {/* ------------------------------------------------ */}
        {mode === "admin" && (
          <form
            onSubmit={handleAdminSubmit}
            className="w-full space-y-4"
          >
            <InputWithIcon
              icon={User}
              type="text"
              value={identifier}
              onChange={(e) =>
                setIdentifier(e.target.value)
              }
              placeholder="Username or Email"
              required
            />

            <InputWithIcon
              icon={Lock}
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              placeholder="Password"
              required
              showToggle
              showPassword={showAdminPassword}
              onToggle={() =>
                setShowAdminPassword(
                  !showAdminPassword
                )
              }
            />

            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 ${
                loading
                  ? "opacity-70 cursor-not-allowed"
                  : ""
              }`}
            >
              {loading ? (
                <span className="animate-spin border-2 border-current border-t-transparent rounded-full w-5 h-5" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Login as Admin
                </>
              )}
            </button>
          </form>
        )}

        {/* ------------------------------------------------ */}
        {/* Employee Area */}
        {/* ------------------------------------------------ */}
        {mode === "employee" && (
          <div className="w-full">
            <form
              onSubmit={handleEmployeeSubmit}
              className="space-y-4"
            >
              <InputWithIcon
                icon={User}
                type="text"
                value={empLoginId}
                onChange={(e) =>
                  setEmpLoginId(e.target.value)
                }
                placeholder="Email, Username, Phone or Employee ID"
                required
              />

              <InputWithIcon
                icon={Lock}
                type="password"
                value={empPassword}
                onChange={(e) =>
                  setEmpPassword(e.target.value)
                }
                placeholder="Password"
                required
                showToggle
                showPassword={showEmpPassword}
                onToggle={() =>
                  setShowEmpPassword(
                    !showEmpPassword
                  )
                }
              />

              <button
                type="submit"
                disabled={loading}
                className={`w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 ${
                  loading
                    ? "opacity-70 cursor-not-allowed"
                    : ""
                }`}
              >
                {loading ? (
                  <span className="animate-spin border-2 border-current border-t-transparent rounded-full w-5 h-5" />
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    Login as Employee
                  </>
                )}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
