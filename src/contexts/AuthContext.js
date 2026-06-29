import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  authApi,
  clearStoredSession,
  getStoredSession,
  setStoredSession,
} from "../services/api";
import {
  BACKOFFICE_ACCESS_PERMISSIONS,
  BACKOFFICE_ROLES,
  ROLES,
} from "../utils/security";

const AuthContext = createContext(null);

function normalizeSessionPayload(payload) {
  return {
    token: payload.token,
    user: payload.user,
    roles: payload.roles || payload.user?.roles || [],
    permissions: payload.permissions || payload.user?.permissions || [],
  };
}

export function AuthProvider({ children }) {
  const [initialSession] = useState(() => getStoredSession());
  const [token, setToken] = useState(initialSession.token);
  const [user, setUser] = useState(initialSession.user);
  const [roles, setRoles] = useState(initialSession.roles);
  const [permissions, setPermissions] = useState(initialSession.permissions);
  const [loading, setLoading] = useState(Boolean(initialSession.token));

  const applySession = useCallback((payload) => {
    const session = normalizeSessionPayload(payload);
    setToken(session.token);
    setUser(session.user);
    setRoles(session.roles);
    setPermissions(session.permissions);
    setStoredSession(session);
    return session;
  }, []);

  const clearSession = useCallback(() => {
    setToken("");
    setUser(null);
    setRoles([]);
    setPermissions([]);
    clearStoredSession();
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!initialSession.token) {
        setLoading(false);
        return;
      }

      try {
        const currentUser = await authApi.me();
        if (!active) {
          return;
        }

        applySession({
          token: initialSession.token,
          user: currentUser,
          roles: currentUser.roles || initialSession.roles,
          permissions: currentUser.permissions || initialSession.permissions,
        });
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, [applySession, clearSession, initialSession]);

  const login = useCallback(
    async (credentials) => {
      const response = await authApi.login(credentials);
      return applySession(response);
    },
    [applySession],
  );

  const register = useCallback(
    async (payload) => {
      const response = await authApi.register(payload);
      return applySession(response);
    },
    [applySession],
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const hasPermission = useCallback(
    (permission) => permissions.includes(permission),
    [permissions],
  );

  const hasAnyPermission = useCallback(
    (requiredPermissions = []) =>
      requiredPermissions.length === 0 ||
      requiredPermissions.some((permission) => permissions.includes(permission)),
    [permissions],
  );

  const hasRole = useCallback((role) => roles.includes(role), [roles]);

  const isCustomer = hasRole(ROLES.CUSTOMER);
  const isBackofficeUser =
    roles.some((role) => BACKOFFICE_ROLES.includes(role)) ||
    hasAnyPermission(BACKOFFICE_ACCESS_PERMISSIONS);
  const isAdmin = hasRole(ROLES.ADMIN);

  const getDefaultRoute = useCallback(() => {
    if (isBackofficeUser) {
      return "/admin/dashboard";
    }
    if (isCustomer) {
      return "/store";
    }
    return "/login";
  }, [isBackofficeUser, isCustomer]);

  const value = useMemo(
    () => ({
      token,
      user,
      roles,
      permissions,
      loading,
      isAuthenticated: Boolean(token),
      isAdmin,
      isCustomer,
      isBackofficeUser,
      login,
      register,
      logout,
      hasRole,
      hasPermission,
      hasAnyPermission,
      getDefaultRoute,
    }),
    [
      getDefaultRoute,
      hasAnyPermission,
      hasPermission,
      hasRole,
      isAdmin,
      isBackofficeUser,
      isCustomer,
      loading,
      login,
      register,
      logout,
      permissions,
      roles,
      token,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
