import { useEffect, useState } from "react";
import { UserRound, LockKeyhole } from "lucide-react";

import toast from "react-hot-toast";
import adminApi from "./adminApi";

export default function AdminProfile() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
  });

  const [password, setPassword] = useState({
    currentPassword: "",
    newPassword: "",
  });

  useEffect(() => {
    adminApi
      .get("/profile")
      .then(({ data }) =>
        setProfile({
          name: data.name,
          email: data.email,
        })
      )
      .catch(() => toast.error("Unable to load profile"));
  }, []);

  const updateProfile = async (e) => {
    e.preventDefault();

    try {
      await adminApi.put("/profile", profile);

      toast.success("Profile updated");
    } catch (error) {
      toast.error("Unable to update profile");
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();

    try {
      await adminApi.put("/password", password);

      setPassword({
        currentPassword: "",
        newPassword: "",
      });

      toast.success("Password changed");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Update failed"
      );
    }
  };

  return (
    <>
      <div className="mp-page-heading">
        <div>
          <h1>Admin Settings</h1>
          <p>Manage your account and security.</p>
        </div>
      </div>

      <div className="mp-settings-grid">
        <div className="mp-panel">
          <h2>
            <UserRound size={22} />
            Profile Information
          </h2>

          <form onSubmit={updateProfile}>
            <div className="mp-form-field">
              <label>Full Name</label>

              <input
                value={profile.name}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    name: e.target.value,
                  })
                }
                required
              />
            </div>

            <div className="mp-form-field">
              <label>Email Address</label>

              <input
                type="email"
                value={profile.email}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    email: e.target.value,
                  })
                }
                required
              />
            </div>

            <button className="mp-primary">
              Save Profile
            </button>
          </form>
        </div>

        <div className="mp-panel">
          <h2>
            <LockKeyhole size={22} />
            Change Password
          </h2>

          <form onSubmit={changePassword}>
            <div className="mp-form-field">
              <label>Current Password</label>

              <input
                type="password"
                value={password.currentPassword}
                onChange={(e) =>
                  setPassword({
                    ...password,
                    currentPassword: e.target.value,
                  })
                }
                required
              />
            </div>

            <div className="mp-form-field">
              <label>New Password</label>

              <input
                type="password"
                minLength={12}
                value={password.newPassword}
                onChange={(e) =>
                  setPassword({
                    ...password,
                    newPassword: e.target.value,
                  })
                }
                required
              />
            </div>

            <button className="mp-primary">
              Change Password
            </button>
          </form>
        </div>
      </div>
    </>
  );
}