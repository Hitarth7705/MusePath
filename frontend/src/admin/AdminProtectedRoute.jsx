import React from "react";

import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { useApp } from "../context/AppContext";

export default function AdminProtectedRoute() {
  const { user, authLoading } = useApp();

  // Wait until authentication is verified
  if (authLoading) {
    return (
      <div className="admin-auth-loading">
        <div className="auth-spinner">◌</div>
        <h3>Verifying your session...</h3>
      </div>
    );
  }

  // User is not logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // User is logged in but is not an admin
  if (user.role !== "admin") {
    return <Navigate to="/explore" replace />;
  }

  // Admin is authorized
  return <Outlet />;
}