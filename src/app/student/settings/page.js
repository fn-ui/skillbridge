
"use client";

import { useEffect, useState } from "react";
import {
  UserRound,
  Bell,
  Shield,
  LockKeyhole,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/client";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

const defaultPreferences = {
  application_updates: true,
  opportunity_alerts: true,
  platform_announcements: true,
};

export default function StudentSettingsPage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [profileVisibility, setProfileVisibility] = useState(true);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    async function loadSettings() {
      setLoading(true);
      setErrorMessage("");

      const [profileResult, settingsResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", user.id)
          .maybeSingle(),

        supabase
          .from("user_settings")
          .select(
            "notification_preferences, profile_visibility"
          )
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      if (!active) return;

      if (profileResult.error) {
        setErrorMessage(profileResult.error.message);
      } else {
        setFullName(profileResult.data?.full_name || "");
      }

      if (settingsResult.error) {
        setErrorMessage(
          settingsResult.error.message
        );
      } else if (settingsResult.data) {
        setPreferences({
          ...defaultPreferences,
          ...(settingsResult.data.notification_preferences || {}),
        });

        setProfileVisibility(
          settingsResult.data.profile_visibility ?? true
        );
      }

      setLoading(false);
    }

    loadSettings();

    return () => {
      active = false;
    };
  }, [user?.id]);

  function updatePreference(key, value) {
    setPreferences((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function saveSettings() {
    if (!user?.id) return;

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    const { error } = await supabase
      .from("user_settings")
      .upsert(
        {
          user_id: user.id,
          notification_preferences: preferences,
          profile_visibility: profileVisibility,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (error) {
      setErrorMessage(error.message);
    } else {
      setSuccessMessage("Your settings have been saved successfully.");
    }

    setSaving(false);
  }

  async function changePassword(event) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (newPassword.length < 8) {
      setErrorMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setChangingPassword(true);

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      setErrorMessage(error.message);
    } else {
      setSuccessMessage("Your password has been updated successfully.");
      setNewPassword("");
      setConfirmPassword("");
    }

    setChangingPassword(false);
  }

  const sections = [
    {
      key: "application_updates",
      title: "Application updates",
      description: "Receive updates when employers review or change your application status.",
    },
    {
      key: "opportunity_alerts",
      title: "Opportunity alerts",
      description: "Receive notifications about relevant opportunities.",
    },
    {
      key: "platform_announcements",
      title: "Platform announcements",
      description: "Receive important SkillBridge announcements and updates.",
    },
  ];

  return (
    <ProtectedRoute allowedRoles={["student"]}>
      <DashboardLayout role="student">
        <div className="mx-auto max-w-5xl space-y-8">

          <div>
            <p className="mb-2 text-sm font-medium text-[#f5c451]">
              STUDENT WORKSPACE
            </p>

            <h1 className="text-3xl font-bold text-white sm:text-4xl">
              Settings
            </h1>

            <p className="mt-3 text-sm text-gray-400">
              Manage your account, notifications, privacy and security.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
            >
              <AlertCircle size={18} className="shrink-0" />
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
            >
              <CheckCircle2 size={18} className="shrink-0" />
              {successMessage}
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-white/10 bg-[#111722] p-8 text-sm text-gray-400">
              Loading your settings...
            </div>
          ) : (
            <>
              {/* ACCOUNT */}
              <section className="rounded-2xl border border-white/10 bg-[#111722] p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-[#f5c451]/10 p-3 text-[#f5c451]">
                    <UserRound size={22} />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      Account information
                    </h2>
                    <p className="text-sm text-gray-400">
                      Your registered account details.
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-gray-400">
                      Full name
                    </label>
                    <input
                      value={fullName}
                      readOnly
                      className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-gray-300 outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-400">
                      Email address
                    </label>
                    <input
                      value={user?.email || ""}
                      readOnly
                      className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-gray-300 outline-none"
                    />
                  </div>
                </div>

                <p className="mt-4 text-xs text-gray-500">
                  To change your name or other profile details, visit My Profile.
                </p>
              </section>

              {/* NOTIFICATIONS */}
              <section className="rounded-2xl border border-white/10 bg-[#111722] p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-[#f5c451]/10 p-3 text-[#f5c451]">
                    <Bell size={22} />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      Notification preferences
                    </h2>
                    <p className="text-sm text-gray-400">
                      Choose the updates you want to receive.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-white/10">
                  {sections.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-5 py-5 first:pt-0 last:pb-0"
                    >
                      <div>
                        <h3 className="text-sm font-medium text-white">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-gray-400">
                          {item.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={preferences[item.key]}
                        onClick={() =>
                          updatePreference(
                            item.key,
                            !preferences[item.key]
                          )
                        }
                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                          preferences[item.key]
                            ? "bg-[#f5c451]"
                            : "bg-gray-600"
                        }`}
                      >
                        <span
                          className={`absolute top-1 h-4 w-4 rounded-full bg-[#080b12] transition ${
                            preferences[item.key]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* PRIVACY */}
              <section className="rounded-2xl border border-white/10 bg-[#111722] p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-[#f5c451]/10 p-3 text-[#f5c451]">
                    <Shield size={22} />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      Privacy and visibility
                    </h2>
                    <p className="text-sm text-gray-400">
                      Manage how your profile can be discovered.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5">
                  <div>
                    <h3 className="text-sm font-medium text-white">
                      Profile visibility
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-gray-400">
                      Allow employers to discover your profile when looking for students.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={profileVisibility}
                    onClick={() =>
                      setProfileVisibility((current) => !current)
                    }
                    className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                      profileVisibility
                        ? "bg-[#f5c451]"
                        : "bg-gray-600"
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-[#080b12] transition ${
                        profileVisibility ? "left-6" : "left-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-gray-500">
                  {profileVisibility ? (
                    <Eye size={15} />
                  ) : (
                    <EyeOff size={15} />
                  )}
                  {profileVisibility
                    ? "Your profile visibility preference is enabled."
                    : "Your profile visibility preference is disabled."}
                </div>
              </section>

              {/* SECURITY */}
              <section className="rounded-2xl border border-white/10 bg-[#111722] p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-[#f5c451]/10 p-3 text-[#f5c451]">
                    <LockKeyhole size={22} />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      Security
                    </h2>
                    <p className="text-sm text-gray-400">
                      Update your account password.
                    </p>
                  </div>
                </div>

                <form onSubmit={changePassword} className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      New password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Enter your new password"
                      className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none focus:border-[#f5c451]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Confirm new password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Confirm your new password"
                      className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none focus:border-[#f5c451]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      changingPassword ||
                      !newPassword ||
                      !confirmPassword
                    }
                    className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-200 transition hover:border-[#f5c451]/50 hover:text-[#f5c451] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {changingPassword
                      ? "Updating password..."
                      : "Update password"}
                  </button>
                </form>
              </section>

              {/* SAVE */}
              <div className="flex justify-end border-t border-white/10 pt-6">
                <button
                  type="button"
                  onClick={saveSettings}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f5c451] px-6 py-3 text-sm font-semibold text-[#080b12] transition hover:bg-[#ffda78] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={17} />
                  {saving ? "Saving settings..." : "Save changes"}
                </button>
              </div>
            </>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
