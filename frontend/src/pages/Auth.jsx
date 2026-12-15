import React, { useState, useRef } from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  motion,
  AnimatePresence,
} from "framer-motion";

import {
  ArrowUpRight,
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  Landmark,
  Mail,
  LockKeyhole,
  UserRound,
  ShieldCheck,
  QrCode,
  Headphones,
  Heart,
  Route,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Compass,
  Check,
} from "lucide-react";

import {
  api,
  useApp,
} from "../context/AppContext";

import "./Auth.css";

// ========================================
// Platform Features
// ========================================

const features = [
  {
    icon: QrCode,
    title: "Scan & Discover",
    description: "Unlock exhibits with QR codes.",
  },
  {
    icon: Headphones,
    title: "Audio Experiences",
    description: "Listen to fascinating stories.",
  },
  {
    icon: Heart,
    title: "Personal Collection",
    description: "Save your favorite exhibits.",
  },
  {
    icon: Route,
    title: "Curated Tours",
    description: "Create your own museum journey.",
  },
];

// ========================================
// Password Strength
// ========================================

function getPasswordStrength(password) {
  let score = 0;

  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (!password) {
    return {
      score: 0,
      label: "",
      color: "#e5e7eb",
    };
  }

  if (score <= 2) {
    return {
      score,
      label: "Weak",
      color: "#ef4444",
    };
  }

  if (score <= 3) {
    return {
      score,
      label: "Fair",
      color: "#f59e0b",
    };
  }

  if (score === 4) {
    return {
      score,
      label: "Good",
      color: "#22c55e",
    };
  }

  return {
    score,
    label: "Strong",
    color: "#15803d",
  };
}

// ========================================
// Authentication Component
// ========================================

export default function Auth({ register = false }) {
  return (
    <AuthForm
      key={register ? "register" : "login"}
      register={register}
    />
  );
}

function AuthForm({ register }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const submitting = useRef(false);

  const { login } = useApp();

  const navigate = useNavigate();

  const strength = getPasswordStrength(form.password);

  // ========================================
  // Password Recommendations
  // ========================================

  const passwordRules = [
    {
      label: "At least 8 characters",
      valid: form.password.length >= 8,
    },
    {
      label: "Uppercase and lowercase letters",
      valid:
        /[A-Z]/.test(form.password) &&
        /[a-z]/.test(form.password),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(form.password),
    },
    {
      label: "At least one special character",
      valid: /[^A-Za-z0-9]/.test(form.password),
    },
  ];

  // ========================================
  // Handle Input Changes
  // ========================================

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  }

  // ========================================
  // Form Validation
  // ========================================

  function validate() {
    if (register && !form.name.trim()) {
      return "Please enter your full name.";
    }

    if (!form.email.trim()) {
      return "Please enter your email address.";
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      return "Please enter a valid email address.";
    }

    if (!form.password) {
  return "Please enter your password.";
}

if (
  new TextEncoder().encode(form.password).length > 72
) {
  return "Password must not exceed 72 bytes.";
}

    if (register) {
      if (form.password.length < 8) {
        return "Password must contain at least 8 characters.";
      }

      if (
        new TextEncoder().encode(form.password).length > 72
      ) {
        return "Password must not exceed 72 bytes.";
      }

      if (form.password !== form.confirmPassword) {
        return "Passwords do not match.";
      }
    }

    return "";
  }

  // ========================================
  // Login / Registration
  // ========================================

  async function submit(e) {
    e.preventDefault();

    if (submitting.current) return;

    setError("");

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const payload = {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      };

      if (register) {
        payload.name = form.name.trim();
      }

      const response = await api.post(
  register ? "/auth/register" : "/auth/login",
  payload,
  {
    timeout: 20000,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  }
);
      const { user, token } = response.data;

      if (!user || !token) {
        throw new Error("Invalid authentication response");
      }

      // Preserve existing authentication context

      login(response.data);

      // Preserve role-based redirection

      if (user.role === "admin") {
  navigate("/admin/dashboard", {
    replace: true,
  });
} else {
  navigate("/", {
    replace: true,
  });
}

    } catch (err) {
      if (err.response?.status === 401) {
        setError("Incorrect email or password.");

      } else if (err.response?.status === 409) {
        setError(
          "This email is already registered. Please sign in."
        );

      } else if (err.code === "ECONNABORTED") {
        setError(
          "The server is taking too long to respond. Please try again."
        );

      } else if (err.code === "ERR_NETWORK") {
        setError(
          "Unable to connect to MusePath. Check your backend connection and try again."
        );

      } else if (err.response?.status === 429) {
        setError(
          "Too many attempts. Please try again later."
        );

      } else {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Authentication failed. Please try again."
        );
      }

    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="mp-auth-page">

      {/* ========================================
          Left Museum Section
      ======================================== */}

      <motion.section
        className="mp-auth-image"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7 }}
      >

        <div className="mp-auth-orb orb-one" />
        <div className="mp-auth-orb orb-two" />
        <div className="mp-auth-orb orb-three" />

        <div className="mp-auth-image-content">

          {/* Brand */}

          <Link to="/" className="mp-auth-brand">

            <div className="mp-auth-brand-icon">
              <Landmark size={27} />
            </div>

            <div>
              <strong>MusePath</strong>
              <span>THE ART OF DISCOVERY</span>
            </div>

          </Link>

          {/* Main Heading */}

          <motion.div
            className="mp-auth-image-heading"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >

            <div className="mp-auth-image-tag">
              <Sparkles size={15} />
              YOUR DIGITAL MUSEUM EXPERIENCE
            </div>

            <h2>
              Every journey
              <br />
              begins with
              <br />
              <em>curiosity.</em>
            </h2>

            <p>
              Explore the stories behind extraordinary
              artifacts, discover different cultures
              and experience history in a whole new way.
            </p>

          </motion.div>

          {/* Platform Features */}

          <div className="mp-auth-features">

            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <motion.article
                  className="mp-auth-feature"
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: 0.3 + index * 0.1,
                  }}
                  whileHover={{ y: -5 }}
                >

                  <div className="mp-auth-feature-icon">
                    <Icon size={23} />
                  </div>

                  <h3>{feature.title}</h3>

                  <p>{feature.description}</p>

                </motion.article>
              );
            })}

          </div>

          {/* Bottom Quote */}

          <motion.div
            className="mp-auth-quote"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >

            <Compass size={27} />

            <div>
              <strong>Discover without boundaries.</strong>
              <p>
                History, art and culture at your fingertips.
              </p>
            </div>

          </motion.div>

        </div>

      </motion.section>

      {/* ========================================
          Right Authentication Section
      ======================================== */}

      <section className="mp-auth-form-section">

        <div className="mp-auth-top">

          <Link to="/" className="mp-auth-back">
  <ArrowLeft size={17} />
  Explore exhibits
</Link>

          <span className="mp-auth-secure">
            <ShieldCheck size={16} />
            Account access
          </span>

        </div>

        <motion.div
          className="mp-auth-form-container"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >

          {/* Authentication Tabs */}

          <div className="mp-auth-tabs">

            <Link
              to="/login"
              className={!register ? "active" : ""}
              aria-current={!register ? "page" : undefined}
            >
              Sign in
            </Link>

            <Link
              to="/register"
              className={register ? "active" : ""}
              aria-current={register ? "page" : undefined}
            >
              Create account
            </Link>

          </div>

          {/* Welcome Heading */}

          <div className="mp-auth-welcome">

            <motion.div
              className="mp-auth-welcome-icon"
              initial={{ scale: 0.7, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 0.4 }}
            >
              {register ? (
                <UserRound size={29} />
              ) : (
                <Landmark size={29} />
              )}
            </motion.div>

            <span>WELCOME TO MUSEPATH</span>

            <h1>
              {register ? (
                <>
                  Join the <em>curious.</em>
                </>
              ) : (
                <>
                  Welcome <em>back.</em>
                </>
              )}
            </h1>

            <p>
              {register
                ? "Create your account and begin your personal museum journey."
                : "Your next discovery is just a sign-in away."}
            </p>

          </div>

          {/* ========================================
              Authentication Form
          ======================================== */}

          <form
            className="mp-auth-form"
            onSubmit={submit}
            aria-busy={loading}
          >

            {/* Full Name */}

            {register && (

              <motion.div
                className="mp-auth-field-group"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
              >

                <label htmlFor="auth-name">
                  FULL NAME
                </label>

                <div className="mp-auth-input">

                  <UserRound size={20} />

                  <input
                    id="auth-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    disabled={loading}
                    required
                  />

                </div>

              </motion.div>

            )}

            {/* Email Address */}

            <div className="mp-auth-field-group">

              <label htmlFor="auth-email">
                EMAIL ADDRESS
              </label>

              <div className="mp-auth-input">

                <Mail size={20} />

                <input
                  id="auth-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={loading}
                  required
                />

              </div>

            </div>

            {/* Password */}

            <div className="mp-auth-field-group">

              <label htmlFor="auth-password">
                PASSWORD
              </label>

              <div className="mp-auth-input">

                <LockKeyhole size={20} />

                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete={
                    register
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={register ? 8 : undefined}
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  className="mp-auth-eye"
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

            </div>

            {/* Password Strength */}

            <AnimatePresence>

              {register && form.password && (

                <motion.div
                  className="mp-auth-strength"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >

                  <div className="mp-auth-strength-heading">

                    <span>Password strength estimate</span>

                    <strong style={{ color: strength.color }}>
                      {strength.label}
                    </strong>

                  </div>

                  <div className="mp-auth-strength-bars">

                    {[1, 2, 3, 4, 5].map((level) => (

                      <motion.span
                        key={level}
                        animate={{
                          backgroundColor:
  level <= strength.score
    ? strength.color
    : "#E5DED0",
                        }}
                      />

                    ))}

                  </div>

                  <div className="mp-auth-password-rules">

                    {passwordRules.map((rule) => (

                      <div
                        key={rule.label}
                        className={rule.valid ? "valid" : ""}
                      >

                        {rule.valid ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <span className="mp-auth-rule-circle" />
                        )}

                        {rule.label}

                      </div>

                    ))}

                  </div>

                </motion.div>

              )}

            </AnimatePresence>

            {/* Confirm Password */}

            {register && (

              <div className="mp-auth-field-group">

                <label htmlFor="auth-confirm-password">
                  CONFIRM PASSWORD
                </label>

                <div className="mp-auth-input">

                  <LockKeyhole size={20} />

                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    disabled={loading}
                    required
                  />

                  <button
                    type="button"
                    className="mp-auth-eye"
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

                {form.confirmPassword && (

                  <div
                    className={`mp-auth-match ${
                      form.password === form.confirmPassword
                        ? "success"
                        : "invalid"
                    }`}
                  >

                    {form.password === form.confirmPassword ? (
                      <>
                        <Check size={15} />
                        Passwords match
                      </>
                    ) : (
                      <>
                        <AlertCircle size={15} />
                        Passwords do not match
                      </>
                    )}

                  </div>

                )}

              </div>

            )}

            {/* Error Message */}

            <AnimatePresence>

              {error && (

                <motion.div
                  className="mp-auth-error"
                  role="alert"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >

                  <AlertCircle size={21} />

                  <div>
                    <strong>
                      {register
                        ? "Registration unsuccessful"
                        : "Sign-in unsuccessful"}
                    </strong>

                    <p>{error}</p>
                  </div>

                </motion.div>

              )}

            </AnimatePresence>

            {/* Submit Button */}

            <motion.button
              type="submit"
              className="mp-auth-submit"
              disabled={loading}
              whileHover={loading ? {} : { y: -2 }}
              whileTap={loading ? {} : { scale: 0.98 }}
            >

              {loading ? (

                <>
                  <LoaderCircle
                    size={21}
                    className="mp-auth-spinner"
                  />

                  {register
                    ? "Creating your account..."
                    : "Signing in..."}
                </>

              ) : (

                <>
                  {register
                    ? "Create my account"
                    : "Sign in to MusePath"}

                  <ArrowUpRight size={21} />
                </>

              )}

            </motion.button>

          </form>

          {/* Login / Registration Switch */}

          <div className="mp-auth-switch">

            {register
              ? "Already have an account?"
              : "New to MusePath?"}

            <Link to={register ? "/login" : "/register"}>
              {register
                ? "Sign in"
                : "Create an account"}
            </Link>

          </div>

          {/* Authentication Information */}

          <div className="mp-auth-info">

            <ShieldCheck size={23} />

            <div>

              <strong>Your account, your journey.</strong>

              <p>
                {register
                  ? "Create a visitor account to save exhibits, build personalized tours and discover museum collections."
                  : "Sign in using your registered credentials. Administrators are automatically directed to the management dashboard."}
              </p>

            </div>

          </div>

        </motion.div>

        {/* Footer */}

        <footer className="mp-auth-footer">

          <Landmark size={17} />

          <span>
            © {new Date().getFullYear()} MusePath.
            Explore. Learn. Discover.
          </span>

        </footer>

      </section>

    </div>
  );
}