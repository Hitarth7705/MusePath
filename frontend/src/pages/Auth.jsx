import React, { useState } from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  ArrowUpRight,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import { motion } from "framer-motion";

import {
  api,
  useApp,
} from "../context/AppContext";

export default function Auth({ register = false }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useApp();
  const navigate = useNavigate();

  // ========================================
  // Login and Registration
  // ========================================

  async function submit(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post(
        register ? "/auth/register" : "/auth/login",
        form
      );

      const { user, token } = response.data;

      if (!user || !token) {
        throw new Error("Invalid authentication response");
      }

      // Save common authentication session
      login(response.data);

      // Role-based redirection
      if (user.role === "admin") {
        navigate("/admin/dashboard", {
          replace: true,
        });
      } else {
        navigate("/explore", {
          replace: true,
        });
      }
    } catch (e) {
      setError(
        e.response?.data?.message ||
          e.message ||
          "Unable to connect to server"
      );
    } finally {
      setLoading(false);
    }
  }

  // ========================================
  // Authentication Page
  // ========================================

  return (
    <div className="auth-page">

      {/* Left Image Section */}

      <motion.div
        className="auth-image"
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div>
          <motion.span
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.7 }}
          >
            ✳
          </motion.span>

          <h2>
            Every journey
            <br />
            begins with <em>curiosity.</em>
          </h2>

          <p>Discover something new today.</p>
        </div>
      </motion.div>

      {/* Right Authentication Section */}

      <div className="auth-form-wrap">
        <motion.form
          className="auth-form"
          onSubmit={submit}
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.5,
            delay: 0.15,
          }}
        >
          <div className="eyebrow">
            <span className="line" />
            WELCOME TO MUSEPATH
          </div>

          <h1>
            {register
              ? "Join the curious."
              : "Welcome back."}
          </h1>

          <p>
            {register
              ? "Create your account and start your own museum journey."
              : "Your next discovery is just a sign-in away."}
          </p>

          {/* Name */}

          {register && (
            <>
              <label
                className="field-label"
                htmlFor="auth-name"
              >
                FULL NAME
              </label>

              <input
                id="auth-name"
                required
                className="field"
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                }
                placeholder="Your name"
                autoComplete="name"
              />
            </>
          )}

          {/* Email */}

          <label
            className="field-label"
            htmlFor="auth-email"
          >
            EMAIL ADDRESS
          </label>

          <input
            id="auth-email"
            required
            type="email"
            className="field"
            value={form.email}
            onChange={(e) =>
              setForm({
                ...form,
                email: e.target.value,
              })
            }
            placeholder="you@example.com"
            autoComplete="email"
          />

          {/* Password */}

          <label
            className="field-label"
            htmlFor="auth-password"
          >
            PASSWORD
          </label>

          <div className="auth-password-wrap">
            <input
              id="auth-password"
              required
              type={showPassword ? "text" : "password"}
              minLength={register ? 8 : 1}
              className="field"
              value={form.password}
              onChange={(e) =>
                setForm({
                  ...form,
                  password: e.target.value,
                })
              }
              placeholder="Your password"
              autoComplete={
                register
                  ? "new-password"
                  : "current-password"
              }
            />

            <button
              type="button"
              className="auth-password-toggle"
              onClick={() =>
                setShowPassword(!showPassword)
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
            >
              {showPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          {/* Error Message */}

          {error && (
            <motion.p
              className="error"
              role="alert"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
            >
              {error}
            </motion.p>
          )}

          {/* Submit Button */}

          <motion.button
            className="btn btn-dark full"
            disabled={loading}
            type="submit"
            whileTap={{ scale: 0.98 }}
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="auth-loading-icon"
                />
                Please wait...
              </>
            ) : (
              <>
                {register
                  ? "Create account"
                  : "Sign in"}

                <ArrowUpRight size={18} />
              </>
            )}
          </motion.button>

          {/* Login / Register Switch */}

          <p className="auth-switch">
            {register
              ? "Already have an account?"
              : "New to MusePath?"}{" "}

            <Link
              to={register ? "/login" : "/register"}
            >
              {register
                ? "Sign in"
                : "Create an account"}
            </Link>
          </p>
        </motion.form>
      </div>
    </div>
  );
}