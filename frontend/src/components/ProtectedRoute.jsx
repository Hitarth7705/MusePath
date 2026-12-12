import React from "react";

import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import { useApp } from "../context/AppContext";

export default function ProtectedRoute({
  children,
  role,
}) {
  const { user, authLoading } = useApp();

  const location = useLocation();

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#7c3aed",
          fontWeight: 600,
        }}
      >
        Loading MusePath...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  if (role && user.role !== role) {
    return (
      <Navigate
        to={
          user.role === "admin"
            ? "/admin/dashboard"
            : "/explore"
        }
        replace
      />
    );
  }

  return children || <Outlet />;
}