
import React, {
  useEffect,
  useState,
  useRef,
} from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  UserRound,
  LockKeyhole,
  ShieldCheck,
  Mail,
  CalendarDays,
  Save,
  Eye,
  EyeOff,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Landmark,
  Route,
  Users,
  MessageSquare,
  QrCode,
  Headphones,
  LogOut,
  Sparkles,
  KeyRound,
  Fingerprint,
  Info,
  Clock,
  RotateCcw,
  Settings,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { useApp } from "../context/AppContext";
import adminApi from "./adminApi";

import "./AdminProfile.css";

// ========================================
// Animation Configuration
// ========================================

const reveal = {
  hidden: {
    opacity: 0,
    y: 20,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.45,
    },
  },
};

const stagger = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.09,
    },
  },
};

// ========================================
// Administrator Permissions
// ========================================

const permissions = [
  {
    icon: Landmark,
    title: "Exhibit Management",
    description:
      "Create, edit and organize museum exhibits and historical content.",
  },
  {
    icon: Route,
    title: "Tour Management",
    description:
      "Manage visitor tours and organize exhibit itineraries.",
  },
  {
    icon: Users,
    title: "Visitor Analytics",
    description:
      "Review visitor registrations, saved tours and favorite exhibits.",
  },
  {
    icon: MessageSquare,
    title: "Feedback Management",
    description:
      "Review visitor experiences, ratings and feedback.",
  },
  {
    icon: QrCode,
    title: "QR Code Management",
    description:
      "Generate exhibit QR codes for interactive museum experiences.",
  },
  {
    icon: Headphones,
    title: "Audio Guide Management",
    description:
      "Create narration scripts and manage recorded audio guides.",
  },
];

// ========================================
// Helper Functions
// ========================================

const emptyPassword = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function getInitials(name) {
  return (
    String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join("") || "AD"
  );
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function passwordBytes(value) {
  return new TextEncoder().encode(value).length;
}

function getPasswordStrength(value) {
  if (!value) {
    return {
      score: 0,
      label: "Enter a password",
      color: "#806332",
    };
  }

  let score = 0;

  if (value.length >= 12) score++;
  if (value.length >= 16) score++;
  if (/[a-z]/.test(value) &&
      /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^a-zA-Z0-9\s]/.test(value)) score++;

  if (
    value.length < 12 ||
    passwordBytes(value) > 72
  ) {
    score = Math.min(score, 1);
  }

  if (score <= 1) {
    return {
      score: 1,
      label: "Weak",
      color: "#dc2626",
    };
  }

  if (score === 2) {
    return {
      score: 2,
      label: "Fair",
      color: "#d97706",
    };
  }

  if (score === 3) {
    return {
      score: 3,
      label: "Good",
      color: "#2563eb",
    };
  }

  return {
    score: 4,
    label: "Strong",
    color: "#059669",
  };
}

// ========================================
// Password Input Component
// ========================================

function PasswordInput({
  label,
  name,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
  disabled,
}) {
  return (
    <div className="ap-field">

      <label htmlFor={name}>
        {label}
      </label>

      <div className="ap-password-input">

        <LockKeyhole size={17} />

        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          disabled={disabled}
          placeholder={`Enter ${label.toLowerCase()}`}
          required
        />

        <button
          type="button"
          onClick={onToggle}
          aria-pressed={visible}
          aria-label={
            visible
              ? `Hide ${label}`
              : `Show ${label}`
          }
        >
          {visible
            ? <EyeOff size={18} />
            : <Eye size={18} />}
        </button>

      </div>

    </div>
  );
}

// ========================================
// Main Admin Profile Component
// ========================================

export default function AdminProfile() {
  const navigate = useNavigate();

  const {
    user,
    updateUser,
    logout,
  } = useApp();

  const reduceMotion = useReducedMotion();

  const [account, setAccount] = useState(null);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
  });

  const [password, setPassword] =
    useState(emptyPassword);

  const [visibility, setVisibility] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const [loading, setLoading] = useState(true);

  const [savingProfile, setSavingProfile] =
    useState(false);

  const [savingPassword, setSavingPassword] =
    useState(false);

  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [showLogout, setShowLogout] =
    useState(false);

  const [passwordChanged, setPasswordChanged] =
    useState(false);

  const profileBusy = useRef(false);
  const passwordBusy = useRef(false);

  const cancelLogoutRef = useRef(null);
  const logoutButtonRef = useRef(null);

  // ========================================
  // Fetch Administrator Profile
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const { data } = await adminApi.get(
          "/profile",
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        setAccount(data);

        setProfile({
          name: data.name || "",
          email: data.email || "",
        });

      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.response?.data?.message ||
          "Unable to load administrator profile."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => controller.abort();

  }, [reloadKey]);

  // ========================================
  // Profile Status
  // ========================================

  const profileDirty = Boolean(
    account &&
    (
      profile.name !== account.name ||
      profile.email !== account.email
    )
  );

  const passwordDirty = Object.values(
    password
  ).some(Boolean);

  const strength = getPasswordStrength(
    password.newPassword
  );

  const requirements = [
    {
      label: "At least 12 characters",
      passed: password.newPassword.length >= 12,
    },
    {
      label: "Maximum 72 UTF-8 bytes",
      passed:
        password.newPassword.length > 0 &&
        passwordBytes(password.newPassword) <= 72,
    },
    {
      label: "Different from current password",
      passed:
        Boolean(password.currentPassword) &&
        Boolean(password.newPassword) &&
        password.currentPassword !==
          password.newPassword,
    },
    {
      label: "Passwords match",
      passed:
        Boolean(password.confirmPassword) &&
        password.newPassword ===
          password.confirmPassword,
    },
  ];

  // ========================================
  // Update Profile
  // ========================================

  async function handleProfileUpdate(event) {
    event.preventDefault();

    if (profileBusy.current) return;

    const name = profile.name.trim();
    const email = profile.email
      .trim()
      .toLowerCase();

    if (!name || !email) {
      toast.error("Name and email are required.");
      return;
    }

    if (name.length > 100) {
      toast.error("Name is too long.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid email address.");
      return;
    }

    const sessionToken = localStorage.getItem(
      "musepath_token"
    );

    profileBusy.current = true;
    setSavingProfile(true);

    try {
      const { data } = await adminApi.put(
        "/profile",
        { name, email }
      );

      if (
        localStorage.getItem("musepath_token") !==
        sessionToken
      ) {
        return;
      }

      const updated = data.user || data.admin;

      if (!updated) {
        throw new Error(
          "Invalid profile update response."
        );
      }

      setAccount(updated);

      setProfile({
        name: updated.name,
        email: updated.email,
      });

      // Synchronize global user context.
      // This also updates the administrator
      // name in the navigation and sidebar.

      updateUser({
        ...user,
        ...updated,
      });

      toast.success(
        "Profile updated successfully!"
      );

    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        err.message ||
        "Unable to update profile."
      );

    } finally {
      profileBusy.current = false;
      setSavingProfile(false);
    }
  }

  // ========================================
  // Change Password
  // ========================================

  async function handlePasswordUpdate(event) {
    event.preventDefault();

    if (passwordBusy.current) return;

    if (!requirements.every((item) => item.passed)) {
      toast.error(
        "Please complete all password requirements."
      );
      return;
    }

    passwordBusy.current = true;
    setSavingPassword(true);

    try {
      await adminApi.put("/password", {
        currentPassword:
          password.currentPassword,

        newPassword:
          password.newPassword,
      });

      setPassword({ ...emptyPassword });

      setVisibility({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });

      setPasswordChanged(true);

      toast.success(
        "Password changed successfully!"
      );

    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        "Unable to change password."
      );

    } finally {
      passwordBusy.current = false;
      setSavingPassword(false);
    }
  }

  // ========================================
  // Input Handlers
  // ========================================

  function changePasswordField(event) {
    const { name, value } = event.target;

    setPasswordChanged(false);

    setPassword((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function toggleVisibility(name) {
    setVisibility((previous) => ({
      ...previous,
      [name]: !previous[name],
    }));
  }

  function resetProfile() {
    if (!account) return;

    setProfile({
      name: account.name || "",
      email: account.email || "",
    });
  }

  function resetPassword() {
    setPassword({ ...emptyPassword });

    setVisibility({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });

    setPasswordChanged(false);
  }

  function refreshProfile() {
    if (
      profileBusy.current ||
      passwordBusy.current
    ) {
      return;
    }

    if (
      profileDirty &&
      !window.confirm(
        "Discard unsaved profile changes?"
      )
    ) {
      return;
    }

    setReloadKey((previous) => previous + 1);
  }

  // ========================================
  // Logout Confirmation
  // ========================================

  function handleLogout() {
    resetPassword();
    setShowLogout(false);

    logout();

    toast.success("Signed out successfully");

    navigate("/login", {
      replace: true,
    });
  }

  useEffect(() => {
    if (!showLogout) return;

    cancelLogoutRef.current?.focus();

    function handleKey(event) {
      if (event.key === "Escape") {
        setShowLogout(false);
      }

      if (event.key === "Tab") {
        const first = cancelLogoutRef.current;
        const last = logoutButtonRef.current;

        if (
          event.shiftKey &&
          document.activeElement === first
        ) {
          event.preventDefault();
          last?.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === last
        ) {
          event.preventDefault();
          first?.focus();
        }
      }
    }

    document.addEventListener(
      "keydown",
      handleKey
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKey
      );
    };

  }, [showLogout]);

  // ========================================
  // Warn About Unsaved Changes
  // ========================================

  useEffect(() => {
    if (!profileDirty && !passwordDirty) {
      return;
    }

    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );
    };

  }, [profileDirty, passwordDirty]);

  // ========================================
  // Loading State
  // ========================================

  if (loading) {
    return (
      <div className="ap-page">

        <div className="ap-loading">

          <RefreshCw
            size={40}
            className="ap-spin"
          />

          <h2>Loading your profile...</h2>

          <p>
            Retrieving administrator account
            information.
          </p>

        </div>

      </div>
    );
  }

  // ========================================
  // Error State
  // ========================================

  if (error || !account) {
    return (
      <div className="ap-page">

        <div className="ap-loading">

          <AlertTriangle size={48} />

          <h2>Unable to load profile</h2>

          <p>{error || "Account unavailable."}</p>

          <button
            className="ap-primary"
            onClick={refreshProfile}
          >
            <RefreshCw size={17} />
            Try Again
          </button>

        </div>

      </div>
    );
  }

  // ========================================
  // Main Interface
  // ========================================

  return (
    <motion.div
      className="ap-page"
      variants={stagger}
      initial={reduceMotion ? false : "hidden"}
      animate="visible"
    >

      {/* Page Heading */}

      <motion.header
        className="ap-heading"
        variants={reveal}
      >

        <div>

          <span className="ap-eyebrow">
            <Settings size={15} />
            ADMINISTRATOR WORKSPACE
          </span>

          <h1>Admin Settings</h1>

          <p>
            Manage your personal information,
            account preferences and security.
          </p>

        </div>

        <button
          className="ap-secondary"
          onClick={refreshProfile}
          disabled={
            savingProfile || savingPassword
          }
        >
          <RefreshCw size={17} />
          Refresh Profile
        </button>

      </motion.header>

      {/* Profile Banner */}

      <motion.section
        className="ap-banner"
        variants={reveal}
      >

        <div aria-hidden="true" className="ap-banner-circle one" />
        <div aria-hidden="true" className="ap-banner-circle two" />

        <div className="ap-profile-identity">

          <motion.div
            className="ap-avatar"
            whileHover={
              reduceMotion
                ? {}
                : { scale: 1.06 }
            }
          >

            {getInitials(account.name)}

            <span className="ap-avatar-badge">
              <ShieldCheck size={19} />
            </span>

          </motion.div>

          <div className="ap-identity-text">

            <span className="ap-banner-label">
              <Sparkles size={15} />
              MUSEPATH ADMINISTRATOR
            </span>

            <h2>{account.name}</h2>

            <p>
              <Mail size={16} />
              {account.email}
            </p>

            <div className="ap-role">

              <ShieldCheck size={15} />

              Administrator Access

            </div>

          </div>

        </div>

        <motion.div
          aria-hidden="true" className="ap-banner-art"
          animate={
            reduceMotion
              ? {}
              : { y: [0, -9, 0] }
          }
          transition={{
            duration: 4,
            repeat: Infinity,
          }}
        >
          <ShieldCheck
            size={100}
            strokeWidth={1}
          />
        </motion.div>

      </motion.section>

      {/* Account Information Cards */}

      <motion.section
        className="ap-stats"
        variants={reveal}
      >

        {[
          {
            icon: ShieldCheck,
            label: "Account Role",
            value: "Administrator",
            description: "Museum management access",
          },
          {
            icon: CalendarDays,
            label: "Member Since",
            value: formatDate(account.createdAt),
            description: "Account registration date",
          },
          {
            icon: Clock,
            label: "Last Account Update",
            value: formatDate(account.updatedAt),
            description: "Latest saved account change",
          },
          {
            icon: LockKeyhole,
            label: "Password Storage",
            value: "Bcrypt",
            description: "Hashed password storage",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <motion.article
              key={item.label}
              className="ap-stat"
              whileHover={
                reduceMotion
                  ? {}
                  : { y: -5 }
              }
            >

              <div className="ap-stat-icon">
                <Icon size={24} />
              </div>

              <p>{item.label}</p>

              <h3>{item.value}</h3>

              <small>{item.description}</small>

            </motion.article>
          );
        })}

      </motion.section>

      {/* Profile and Password Forms */}

      <div className="ap-settings-grid">

        {/* Personal Information */}

        <motion.section
          className="ap-panel"
          variants={reveal}
        >

          <div className="ap-panel-heading">

            <div className="ap-panel-icon">
              <UserRound size={25} />
            </div>

            <div>
              <h2>Personal Information</h2>

              <p>
                Update your administrator
                profile details.
              </p>
            </div>

          </div>

          <form onSubmit={handleProfileUpdate}>

            <div className="ap-field">

              <label htmlFor="admin-name">
                Full Name
              </label>

              <div className="ap-input">

                <UserRound size={18} />

                <input
                  id="admin-name"
                  value={profile.name}
                  maxLength={100}
                  autoComplete="name"
                  disabled={savingProfile}
                  placeholder="Enter your full name"
                  required
                  onChange={(event) =>
                    setProfile((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                />

              </div>

            </div>

            <div className="ap-field">

              <label htmlFor="admin-email">
                Email Address
              </label>

              <div className="ap-input">

                <Mail size={18} />

                <input
                  id="admin-email"
                  type="email"
                  value={profile.email}
                  autoComplete="email"
                  disabled={savingProfile}
                  placeholder="Enter your email"
                  required
                  onChange={(event) =>
                    setProfile((previous) => ({
                      ...previous,
                      email: event.target.value,
                    }))
                  }
                />

              </div>

              <small>
                This email is used to sign in
                to your administrator account.
              </small>

            </div>

            <div className="ap-field">

              <label>Account Role</label>

              <div className="ap-readonly">

                <ShieldCheck size={18} />

                <span>Administrator</span>

                <LockKeyhole size={14} />

              </div>

              <small>
                Your account role cannot be
                changed from this page.
              </small>

            </div>

            <div className="ap-info">

              <Info size={18} />

              <p>
                Changes to your profile will
                be saved to MongoDB and reflected
                throughout the admin dashboard.
              </p>

            </div>

            {profileDirty && (
              <div className="ap-unsaved">
                <AlertTriangle size={16} />
                You have unsaved profile changes.
              </div>
            )}

            <div className="ap-form-actions">

              <button
                type="button"
                className="ap-secondary"
                onClick={resetProfile}
                disabled={
                  !profileDirty || savingProfile
                }
              >
                <RotateCcw size={16} />
                Reset
              </button>

              <button
                type="submit"
                className="ap-primary"
                disabled={
                  !profileDirty || savingProfile
                }
              >

                {savingProfile
                  ? <RefreshCw
                      size={17}
                      className="ap-spin"
                    />
                  : <Save size={17} />}

                {savingProfile
                  ? "Saving..."
                  : "Save Profile"}

              </button>

            </div>

          </form>

        </motion.section>

        {/* Change Password */}

        <motion.section
          className="ap-panel"
          variants={reveal}
        >

          <div className="ap-panel-heading">

            <div className="ap-panel-icon">
              <LockKeyhole size={25} />
            </div>

            <div>

              <h2>Change Password</h2>

              <p>
                Protect your account with
                a strong password.
              </p>

            </div>

          </div>

          <form onSubmit={handlePasswordUpdate}>

            <PasswordInput
              label="Current Password"
              name="currentPassword"
              value={password.currentPassword}
              onChange={changePasswordField}
              visible={visibility.currentPassword}
              onToggle={() =>
                toggleVisibility("currentPassword")
              }
              autoComplete="current-password"
              disabled={savingPassword}
            />

            <PasswordInput
              label="New Password"
              name="newPassword"
              value={password.newPassword}
              onChange={changePasswordField}
              visible={visibility.newPassword}
              onToggle={() =>
                toggleVisibility("newPassword")
              }
              autoComplete="new-password"
              disabled={savingPassword}
            />

            {/* Password Strength Indicator */}

            <div className="ap-strength">

              <div className="ap-strength-heading">

                <span>Password strength</span>

                <strong
                  style={{ color: strength.color }}
                >
                  {strength.label}
                </strong>

              </div>

              <div className="ap-strength-bars">

                {[1, 2, 3, 4].map((number) => (

                  <motion.span
                    key={number}
                    animate={{
                      backgroundColor:
                        number <= strength.score
                          ? strength.color
                          : "#E5DED0",
                    }}
                    transition={{
                      duration: reduceMotion
                        ? 0
                        : 0.25,
                    }}
                  />

                ))}

              </div>

              <small>
                Use a long, unique password
                or passphrase.
              </small>

            </div>

            <PasswordInput
              label="Confirm Password"
              name="confirmPassword"
              value={password.confirmPassword}
              onChange={changePasswordField}
              visible={visibility.confirmPassword}
              onToggle={() =>
                toggleVisibility("confirmPassword")
              }
              autoComplete="new-password"
              disabled={savingPassword}
            />

            {/* Password Requirements */}

            <div className="ap-requirements">

              <h4>Password Requirements</h4>

              {requirements.map((item) => (

                <div
                  key={item.label}
                  className={
                    "ap-requirement " +
                    (item.passed ? "passed" : "")
                  }
                >

                  {item.passed
                    ? <CheckCircle size={15} />
                    : <span className="ap-dot" />}

                  {item.label}

                </div>

              ))}

            </div>

            <AnimatePresence>

              {passwordChanged && (

                <motion.div
                  className="ap-success"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  role="status"
                >

                  <CheckCircle size={19} />

                  <div>

                    <strong>
                      Password changed successfully
                    </strong>

                    <p>
                      Use your new password
                      the next time you sign in.
                    </p>

                  </div>

                </motion.div>

              )}

            </AnimatePresence>

            <div className="ap-form-actions">

              <button
                type="button"
                className="ap-secondary"
                disabled={
                  !passwordDirty || savingPassword
                }
                onClick={resetPassword}
              >
                <RotateCcw size={16} />
                Reset
              </button>

              <button
                type="submit"
                className="ap-primary"
                disabled={
                  savingPassword ||
                  !requirements.every(
                    (item) => item.passed
                  )
                }
              >

                {savingPassword
                  ? <RefreshCw
                      size={17}
                      className="ap-spin"
                    />
                  : <KeyRound size={17} />}

                {savingPassword
                  ? "Updating..."
                  : "Update Password"}

              </button>

            </div>

          </form>

        </motion.section>

      </div>

      {/* Administrator Permissions */}

      <motion.section
        className="ap-panel"
        variants={reveal}
      >

        <div className="ap-panel-heading">

          <div className="ap-panel-icon">
            <ShieldCheck size={25} />
          </div>

          <div>

            <h2>Administrator Permissions</h2>

            <p>
              Features available to your
              administrator role.
            </p>

          </div>

        </div>

        <div className="ap-permissions-grid">

          {permissions.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.article
                key={item.title}
                className="ap-permission"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 15 }
                }
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{ once: true }}
                transition={{
                  delay: reduceMotion
                    ? 0
                    : index * 0.07,
                }}
                whileHover={
                  reduceMotion
                    ? {}
                    : { y: -4 }
                }
              >

                <div className="ap-permission-top">

                  <div className="ap-permission-icon">
                    <Icon size={23} />
                  </div>

                  <span className="ap-access">
                    <CheckCircle size={13} />
                    Allowed
                  </span>

                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

              </motion.article>
            );
          })}

        </div>

      </motion.section>

      {/* Security Information */}

      <motion.section
        className="ap-panel"
        variants={reveal}
      >

        <div className="ap-panel-heading">

          <div className="ap-panel-icon">
            <Fingerprint size={25} />
          </div>

          <div>

            <h2>Account Security</h2>

            <p>
              Understand how MusePath
              protects administrator accounts.
            </p>

          </div>

        </div>

        <div className="ap-security-list">

          {[
            {
              icon: LockKeyhole,
              title: "Password Hashing",
              description:
                "Passwords are hashed using bcrypt before being stored in MongoDB.",
              status: "Implemented",
            },
            {
              icon: ShieldCheck,
              title: "Role-Based Access Control",
              description:
                "Administrative API routes require an authenticated administrator account.",
              status: "Implemented",
            },
            {
              icon: KeyRound,
              title: "JWT Authentication",
              description:
                "Protected requests require a valid JSON Web Token.",
              status: "Implemented",
            },
            {
              icon: UserRound,
              title: "Password Verification",
              description:
                "Your existing password must be verified before changing it.",
              status: "Implemented",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                className="ap-security-row"
                key={item.title}
              >

                <div className="ap-security-icon">
                  <Icon size={22} />
                </div>

                <div className="ap-security-text">

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                </div>

                <span className="ap-access">
                  <CheckCircle size={14} />
                  {item.status}
                </span>

              </div>
            );
          })}

        </div>

        <div className="ap-info">

          <Info size={18} />

          <p>
            Never share your administrator
            credentials. Changing your password
            does not automatically revoke
            previously issued login tokens
            in the current authentication system.
          </p>

        </div>

      </motion.section>

      {/* Account Session */}

      <motion.section
        className="ap-panel ap-session"
        variants={reveal}
      >

        <div className="ap-session-info">

          <div className="ap-logout-icon">
            <LogOut size={25} />
          </div>

          <div>

            <h2>Account Session</h2>

            <p>
              Sign out of your administrator
              account on this browser.
            </p>

          </div>

        </div>

        <button
          className="ap-danger"
          onClick={() => setShowLogout(true)}
          disabled={
            savingProfile || savingPassword
          }
        >
          <LogOut size={18} />
          Logout
        </button>

      </motion.section>

      {/* Footer */}

      <div className="ap-footer">

        <Landmark size={17} />

        <span>
          MusePath Administration ·
          Interactive Museum Management
        </span>

      </div>

      {/* Logout Confirmation Modal */}

      <AnimatePresence>

        {showLogout && (

          <motion.div
            className="ap-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowLogout(false)}
          >

            <motion.div
              className="ap-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ap-logout-title"
              initial={
                reduceMotion
                  ? false
                  : { scale: 0.94, y: 20 }
              }
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.94,
                opacity: 0,
              }}
              onClick={(event) =>
                event.stopPropagation()
              }
            >

              <div className="ap-modal-icon">
                <LogOut size={32} />
              </div>

              <h2 id="ap-logout-title">
                Sign out of MusePath?
              </h2>

              <p>
                You will need to sign in again
                to access the administrator
                dashboard.
              </p>

              {(profileDirty || passwordDirty) && (
                <div className="ap-unsaved">
                  <AlertTriangle size={17} />
                  Unsaved changes will be lost.
                </div>
              )}

              <div className="ap-modal-actions">

                <button
                  ref={cancelLogoutRef}
                  className="ap-secondary"
                  onClick={() =>
                    setShowLogout(false)
                  }
                >
                  Cancel
                </button>

                <button
                  ref={logoutButtonRef}
                  className="ap-danger"
                  onClick={handleLogout}
                >
                  <LogOut size={17} />
                  Logout
                </button>

              </div>

            </motion.div>

          </motion.div>

        )}

      </AnimatePresence>

    </motion.div>
  );
}
