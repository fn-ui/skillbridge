
"use client";

import { useEffect, useState } from "react";
import {
  UserRound,
  Building2,
  Bell,
  LockKeyhole,
  Save,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/client";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

const defaultPreferences = {
  application_updates: true,
  new_applications: true,
  platform_announcements: true,
};

export default function EmployerSettingsPage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState(null);

  const [preferences, setPreferences] = useState(defaultPreferences);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    async function loadSettings() {
      setLoading(true);
      setErrorMessage("");

      const [profileResult, companyResult, settingsResult] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("full_name")
            .eq("user_id", user.id)
            .maybeSingle(),

          supabase
            .from("companies")
            .select("name, description, website")
            .eq("employer_id", user.id)
            .maybeSingle(),

          supabase
            .from("user_settings")
            .select("notification_preferences")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);

      if (!active) return;

      if (profileResult.error) {
        setErrorMessage(profileResult.error.message);
      } else {
        setFullName(profileResult.data?.full_name || "");
      }

      if (companyResult.error) {
        setErrorMessage(companyResult.error.message);
      } else {
        setCompany(companyResult.data || null);
      }

      if (settingsResult.error) {
        setErrorMessage(settingsResult.error.message);
      } else if (settingsResult.data) {
        setPreferences({
          ...defaultPreferences,
          ...(settingsResult.data.notification_preferences || {}),
        });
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

  const notificationOptions = [
    {
      key: "application_updates",
      title: "Application status updates",
      description: "Receive notifications when application statuses change.",
    },
    {
      key: "new_applications",
      title: "New applications",
      description: "Get notified when students apply to your opportunities.",
    },
    {
      key: "platform_announcements",
      title: "Platform announcements",
      description: "Receive important SkillBridge updates and announcements.",
    },
  ];

  return (
    <ProtectedRoute allowedRoles={["employer"]}>
      <DashboardLayout role="employer">
        <div className="mx-auto max-w-5xl space-y-8">

          <div>
            <p className="mb-2 text-sm font-medium text-[#f5c451]">
              EMPLOYER WORKSPACE
            </p>

            <h1 className="text-3xl font-bold text-white sm:text-4xl">
              Settings
            </h1>

            <p className="mt-3 text-sm text-gray-400">
              Manage your employer account, notifications and security.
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
              {/* ACCOUNT INFORMATION */}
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
                      Your registered employer account details.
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
              </section>

              {/* COMPANY INFORMATION */}
              <section className="rounded-2xl border border-white/10 bg-[#111722] p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-[#f5c451]/10 p-3 text-[#f5c451]">
                    <Building2 size={22} />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      Company information
                    </h2>
                    <p className="text-sm text-gray-400">
                      Your organisation's registered details.
                    </p>
                  </div>
                </div>

                {company ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-gray-500">Company name</p>
                      <p className="mt-1 font-medium text-white">
                        {company.name}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Description</p>
                      <p className="mt-1 text-sm leading-6 text-gray-300">
                        {company.description || "No description provided."}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Website</p>
                      {company.website ? (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block text-sm text-[#f5c451] hover:underline"
                        >
                          {company.website}
                        </a>
                      ) : (
                        <p className="mt-1 text-sm text-gray-400">
                          No website provided.
                        </p>
                      )}
                    </div>

                    <a
                      href="/employer/company-profile"
                      className="inline-flex rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:border-[#f5c451]/50 hover:text-[#f5c451]"
                    >
                      Manage company profile
                    </a>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-white/10 p-5">
                    <p className="text-sm text-gray-400">
                      You have not set up a company profile yet.
                    </p>

                    <a
                      href="/employer/company-profile"
                      className="mt-4 inline-flex rounded-xl bg-[#f5c451] px-5 py-3 text-sm font-semibold text-[#080b12]"
                    >
                      Set up company profile
                    </a>
                  </div>
                )}
              </section>

              {/* NOTIFICATION PREFERENCES */}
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
                      Choose which updates you want to receive.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-white/10">
                  {notificationOptions.map((item) => (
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
                      Update your employer account password.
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

              {/* SAVE SETTINGS */}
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
