import React from "react";
import { useAuth } from "../../contexts/AuthContext";

export default function PermissionGate({ permissions = [], children, fallback = null }) {
  const { hasAnyPermission } = useAuth();

  if (!hasAnyPermission(permissions)) {
    return fallback;
  }

  return children;
}
