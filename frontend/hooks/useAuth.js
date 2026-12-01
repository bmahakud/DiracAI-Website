"use client";

import { useCallback, useMemo } from "react";
import { useAuthContext } from "../context/AuthContext";
import { API_URL } from "@/lib/config";
import {
  getAdminAccessToken,
  getAdminRefreshToken,
  getEmployeeAccessToken,
  getEmployeeRefreshToken,
  setAdminTokens,
  setEmployeeTokens,
  clearAdminTokens,
  clearEmployeeTokens,
  getPanelScope,
  cleanLegacyAuthData,
} from "@/lib/auth-tokens";

// Rotating refresh tokens are single-use. Share the exchange across requests in the same panel.
const refreshRequests = new Map();

export default function useAuth(roleScope) {
  const ctx = useAuthContext();

  // Resolve scope: explicit roleScope argument > current URL scope
  const resolveScope = useCallback(
    (overrideScope) => {
      if (overrideScope === "admin" || overrideScope === "employee") {
        return overrideScope;
      }
      if (roleScope === "admin" || roleScope === "employee") {
        return roleScope;
      }
      return getPanelScope();
    },
    [roleScope]
  );

  const getAdminToken = useCallback(() => {
    return getAdminAccessToken();
  }, []);

  const getEmployeeToken = useCallback(() => {
    return getEmployeeAccessToken();
  }, []);

  const getToken = useCallback(
    (explicitScope) => {
      cleanLegacyAuthData();
      const scope = resolveScope(explicitScope);
      if (scope === "admin") {
        return getAdminAccessToken();
      }
      if (scope === "employee") {
        return getEmployeeAccessToken();
      }
      // If on an unknown route, return whichever token is available, favoring admin if path has admin
      return getAdminAccessToken() || getEmployeeAccessToken() || null;
    },
    [resolveScope]
  );

  // --------------------------------------------------------------------------
  // Token Refresh for specific scope
  // --------------------------------------------------------------------------
  const refreshAuthToken = useCallback(
    (scope, expiredAccess) => {
      const getRefresh = scope === "admin" ? getAdminRefreshToken : getEmployeeRefreshToken;
      const getAccess = scope === "admin" ? getAdminAccessToken : getEmployeeAccessToken;
      const refreshToken = getRefresh();
      if (!refreshToken) return null;

      const existing = refreshRequests.get(scope);
      if (existing?.refreshToken === refreshToken && existing.expiredAccess === expiredAccess) {
        return existing.request;
      }
      if (getAccess() !== expiredAccess) {
        return existing?.expiredAccess === expiredAccess && existing.access === getAccess()
          ? existing.access
          : null;
      }

      const rotation = { refreshToken, expiredAccess, access: null, request: null };
      refreshRequests.set(scope, rotation);
      rotation.request = (async () => {
        try {
          const res = await fetch(`${API_URL}/api/token/refresh/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh: refreshToken }),
          });
          const data = res.ok ? await res.json() : null;
          if (getRefresh() !== refreshToken || getAccess() !== expiredAccess) return null;

          if (data?.access) {
            rotation.access = data.access;
            const setTokens = scope === "admin" ? setAdminTokens : setEmployeeTokens;
            setTokens(data.access, data.refresh || refreshToken);
            window.dispatchEvent(new Event("authChanged"));
            return data.access;
          }

          if (res.status === 400 || res.status === 401 || res.status === 403) {
            const clearTokens = scope === "admin" ? clearAdminTokens : clearEmployeeTokens;
            clearTokens();
            window.dispatchEvent(new Event("authChanged"));
          }
        } catch (err) {
          console.error("Token refresh network error:", err);
        } finally {
          if (!rotation.access && refreshRequests.get(scope) === rotation) refreshRequests.delete(scope);
        }
        return null;
      })();
      return rotation.request;
    },
    []
  );

  // --------------------------------------------------------------------------
  // authFetch with strict scope isolation & auto-refresh
  // --------------------------------------------------------------------------
  const authFetch = useCallback(
    async (url, options = {}, fetchScopeOverride) => {
      let scope = fetchScopeOverride;
      if (!scope) {
        const resolved = resolveScope();
        if (resolved === "admin" || resolved === "employee") {
          scope = resolved;
        } else {
          const urlStr = String(url || "");
          if (
            urlStr.includes("/api/admin/") ||
            urlStr.includes("/api/admin") ||
            (urlStr.includes("/api/employees/") && !urlStr.includes("/api/employees/me"))
          ) {
            scope = "admin";
          } else if (
            urlStr.includes("/api/employee/") ||
            urlStr.includes("/api/employees/me")
          ) {
            scope = "employee";
          } else {
            scope = getAdminAccessToken() ? "admin" : "employee";
          }
        }
      }

      let token =
        scope === "admin"
          ? getAdminAccessToken()
          : scope === "employee"
          ? getEmployeeAccessToken()
          : getToken();

      const executeRequest = async (activeToken, authScheme = "Bearer") => {
        const headers = {
          ...(options.headers || {}),
        };

        if (activeToken) {
          headers.Authorization = `${authScheme} ${activeToken}`;
        }

        return fetch(url, {
          ...options,
          headers,
          credentials: "include",
        });
      };

      if (!token) {
        return await executeRequest(null);
      }

      // 1. Try Bearer authentication
      let res = await executeRequest(token, "Bearer");

      const invalidToken = res.status === 401 || (res.status === 403
        && (await res.clone().json().catch(() => null))?.code === "token_not_valid");
      if (invalidToken && !options.signal?.aborted) {
        const refreshedToken = await refreshAuthToken(scope, token);
        if (refreshedToken) {
          res = await executeRequest(refreshedToken, "Bearer");
        } else {
          // If refresh failed, try JWT scheme as one fallback before giving up
          res = await executeRequest(token, "JWT");
        }
      }

      return res;
    },
    [getToken, refreshAuthToken, resolveScope]
  );

  return useMemo(
    () => ({
      ...ctx,
      getToken,
      getAdminToken,
      getEmployeeToken,
      authFetch,
    }),
    [ctx, getToken, getAdminToken, getEmployeeToken, authFetch]
  );
}