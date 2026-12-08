
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

import {
  Settings,
  Building2,
  UserRound,
  BriefcaseBusiness,
  Bell,
  ShieldCheck,
  Save,
  RefreshCw,
  Globe,
  Lock,
  CheckCircle2,
  Mail,
  AlertCircle,
  Loader2,
} from "lucide-react";

import DashboardLayout from "@/components/dashboard/DashboardLayout";

const DEFAULT_SETTINGS = {
  platformName: "SkillBridge",
  description:
    "A skills-based platform connecting students with meaningful career opportunities.",
  supportEmail: "support@skillbridge.com",
  website: "https://skillbridge.com",

  requireApproval: true,
  allowStudentApplications: true,
  allowEmployerRegistration: true,

  emailNotifications: true,
  applicationNotifications: true,
  newUserNotifications: true,

  maintenanceMode: false,
};

// Supports both the original SQL snake_case names
// and the camelCase names used by this page.
const normalizeSettings = (databaseSettings = {}) => {
  return {
    ...DEFAULT_SETTINGS,
    ...databaseSettings,

    platformName:
      databaseSettings.platformName ??
      databaseSettings.platform_name ??
      DEFAULT_SETTINGS.platformName,

    description:
      databaseSettings.description ??
      databaseSettings.platform_description ??
      DEFAULT_SETTINGS.description,

    supportEmail:
      databaseSettings.supportEmail ??
      databaseSettings.support_email ??
      DEFAULT_SETTINGS.supportEmail,

    website:
      databaseSettings.website ??
      databaseSettings.website_url ??
      DEFAULT_SETTINGS.website,

    requireApproval:
      databaseSettings.requireApproval ??
      databaseSettings.require_opportunity_approval ??
      DEFAULT_SETTINGS.requireApproval,

    allowStudentApplications:
      databaseSettings.allowStudentApplications ??
      databaseSettings.allow_student_applications ??
      DEFAULT_SETTINGS.allowStudentApplications,

    allowEmployerRegistration:
      databaseSettings.allowEmployerRegistration ??
      databaseSettings.allow_employer_registration ??
      DEFAULT_SETTINGS.allowEmployerRegistration,

    emailNotifications:
      databaseSettings.emailNotifications ??
      databaseSettings.email_notifications ??
      DEFAULT_SETTINGS.emailNotifications,

    applicationNotifications:
      databaseSettings.applicationNotifications ??
      databaseSettings.application_notifications ??
      DEFAULT_SETTINGS.applicationNotifications,

    newUserNotifications:
      databaseSettings.newUserNotifications ??
      databaseSettings.new_user_notifications ??
      DEFAULT_SETTINGS.newUserNotifications,

    maintenanceMode:
      databaseSettings.maintenanceMode ??
      databaseSettings.maintenance_mode ??
      DEFAULT_SETTINGS.maintenanceMode,
  };
};

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState("general");

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [adminEmail, setAdminEmail] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminRole, setAdminRole] = useState("Administrator");

  const [error, setError] = useState("");

  // ----------------------------------------
  // LOAD SETTINGS AND ADMINISTRATOR DETAILS
  // ----------------------------------------

  const loadSettings = async () => {
    setLoading(true);
    setError("");
    setSaved(false);

    try {
      // Get the currently authenticated user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error(
          "You must be logged in to access administrator settings."
        );
      }

      setAdminEmail(user.email || "");

      // Get administrator profile information
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      setAdminName(
        profile?.full_name ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        ""
      );

      setAdminRole(
        profile?.role
          ? profile.role.charAt(0).toUpperCase() +
              profile.role.slice(1)
          : "Administrator"
      );

      // Retrieve platform settings
      const { data, error: settingsError } = await supabase
        .from("platform_settings")
        .select("settings")
        .eq("id", "default")
        .maybeSingle();

      if (settingsError) throw settingsError;

      if (data?.settings) {
        setSettings(normalizeSettings(data.settings));
      } else {
        setSettings({ ...DEFAULT_SETTINGS });
      }
    } catch (err) {
      console.error("Error loading settings:", err);

      setError(
        err.message || "Unable to load platform settings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  // ----------------------------------------
  // UPDATE INDIVIDUAL SETTINGS
  // ----------------------------------------

  const updateSetting = (field, value) => {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSaved(false);
    setError("");
  };

  // ----------------------------------------
  // SAVE SETTINGS TO SUPABASE
  // ----------------------------------------

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error(
          "You must be logged in to save platform settings."
        );
      }

      const { error: saveError } = await supabase
        .from("platform_settings")
        .upsert(
          {
            id: "default",
            settings: settings,
            updated_by: user.id,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "id",
          }
        );

      if (saveError) throw saveError;

      setSaved(true);
    } catch (err) {
      console.error("Error saving settings:", err);

      setError(
        err.message || "Unable to save platform settings."
      );
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------------------
  // RESET SETTINGS
  // ----------------------------------------

  const handleReset = () => {
    const confirmed = window.confirm(
      "Are you sure you want to reset all settings to their default values? Remember to save your changes afterward."
    );

    if (!confirmed) return;

    setSettings({ ...DEFAULT_SETTINGS });
    setSaved(false);
    setError("");
  };

  // ----------------------------------------
  // SETTINGS NAVIGATION
  // ----------------------------------------

  const tabs = [
    {
      id: "general",
      label: "General",
      icon: Building2,
    },
    {
      id: "account",
      label: "Account",
      icon: UserRound,
    },
    {
      id: "opportunities",
      label: "Opportunities",
      icon: BriefcaseBusiness,
    },
    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
    },
    {
      id: "security",
      label: "Security",
      icon: ShieldCheck,
    },
  ];

  // ----------------------------------------
  // REUSABLE TOGGLE COMPONENT
  // ----------------------------------------

  const Toggle = ({
    label,
    description,
    checked,
    onChange,
  }) => (
    <div className="flex items-center justify-between gap-5 py-5 border-b border-[#263244] last:border-0">
      <div className="flex-1">
        <p className="text-sm font-semibold text-slate-100">
          {label}
        </p>

        <p className="text-sm text-slate-400 mt-1 leading-6">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
        className={`relative w-12 h-6 rounded-full transition-colors shrink-0 ${
          checked ? "bg-[#f5c451]" : "bg-slate-700"
        }`}
      >
        <span
          className={`absolute top-1 left-0 w-4 h-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-7" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );

  // ----------------------------------------
  // REUSABLE INPUT COMPONENT
  // ----------------------------------------

  const InputField = ({
    label,
    value,
    onChange,
    placeholder,
    type = "text",
  }) => (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-200">
        {label}
      </label>

      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#263244] bg-[#0b1019] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-[#f5c451] focus:ring-2 focus:ring-[#f5c451]/10"
      />
    </div>
  );

  // ----------------------------------------
  // REUSABLE SECTION HEADING
  // ----------------------------------------

  const sectionHeading = (title, description) => (
    <div className="pb-5 border-b border-[#263244]">
      <h2 className="text-lg font-bold text-white">
        {title}
      </h2>

      <p className="text-sm text-slate-400 mt-1">
        {description}
      </p>
    </div>
  );

  // ----------------------------------------
  // SETTINGS CONTENT
  // ----------------------------------------

  const renderContent = () => {
    switch (activeTab) {
      // GENERAL SETTINGS
      case "general":
        return (
          <div className="space-y-6">
            {sectionHeading(
              "General Settings",
              "Manage your platform's basic information."
            )}

            <InputField
              label="Platform Name"
              value={settings.platformName}
              onChange={(e) =>
                updateSetting("platformName", e.target.value)
              }
              placeholder="Enter platform name"
            />

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-200">
                Platform Description
              </label>

              <textarea
                rows={4}
                value={settings.description}
                onChange={(e) =>
                  updateSetting("description", e.target.value)
                }
                placeholder="Describe your platform"
                className="w-full rounded-xl border border-[#263244] bg-[#0b1019] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-[#f5c451] focus:ring-2 focus:ring-[#f5c451]/10 resize-y"
              />
            </div>

            <InputField
              label="Support Email"
              type="email"
              value={settings.supportEmail}
              onChange={(e) =>
                updateSetting("supportEmail", e.target.value)
              }
              placeholder="support@example.com"
            />

            <InputField
              label="Website URL"
              value={settings.website}
              onChange={(e) =>
                updateSetting("website", e.target.value)
              }
              placeholder="https://example.com"
            />
          </div>
        );

      // ACCOUNT SETTINGS
      case "account":
        return (
          <div className="space-y-6">
            {sectionHeading(
              "Administrator Account",
              "Account information and administrator access."
            )}

            <div className="rounded-xl border border-[#263244] bg-[#0b1019] p-5 flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#f5c451]/10 border border-[#f5c451]/20 flex items-center justify-center">
                <UserRound
                  className="text-[#f5c451]"
                  size={26}
                />
              </div>

              <div>
                <p className="font-semibold text-white">
                  {adminName || "Administrator"}
                </p>

                <p className="text-sm text-slate-400 mt-1">
                  {adminEmail || "No email available"}
                </p>

                <span className="inline-flex mt-2 text-xs font-semibold text-[#f5c451] bg-[#f5c451]/10 px-2.5 py-1 rounded-full">
                  {adminRole}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#263244] bg-[#0b1019] p-5 space-y-4">
              <div className="flex items-center gap-3">
                <Mail
                  size={18}
                  className="text-[#f5c451]"
                />

                <h3 className="text-sm font-semibold text-white">
                  Account Information
                </h3>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">
                  Administrator Name
                </p>

                <p className="text-sm text-slate-200">
                  {adminName || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">
                  Email Address
                </p>

                <p className="text-sm text-slate-200">
                  {adminEmail || "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">
                  Account Role
                </p>

                <p className="text-sm text-slate-200">
                  {adminRole}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#263244] p-5">
              <h3 className="text-sm font-semibold text-white mb-2">
                Account Management
              </h3>

              <p className="text-sm text-slate-400 leading-6">
                Password changes and authentication security are
                managed through your authenticated Supabase account.
              </p>
            </div>
          </div>
        );

      // OPPORTUNITY SETTINGS
      case "opportunities":
        return (
          <div className="space-y-6">
            {sectionHeading(
              "Opportunity Settings",
              "Configure how opportunities are managed on SkillBridge."
            )}

            <Toggle
              label="Require Opportunity Approval"
              description="Require administrator approval before employer opportunities are published."
              checked={settings.requireApproval}
              onChange={(value) =>
                updateSetting("requireApproval", value)
              }
            />

            <Toggle
              label="Allow Student Applications"
              description="Allow students to submit applications to published opportunities."
              checked={settings.allowStudentApplications}
              onChange={(value) =>
                updateSetting("allowStudentApplications", value)
              }
            />

            <Toggle
              label="Allow Employer Registration"
              description="Allow new employers to register on the platform."
              checked={settings.allowEmployerRegistration}
              onChange={(value) =>
                updateSetting("allowEmployerRegistration", value)
              }
            />
          </div>
        );

      // NOTIFICATION SETTINGS
      case "notifications":
        return (
          <div className="space-y-6">
            {sectionHeading(
              "Notification Settings",
              "Manage platform notification preferences."
            )}

            <Toggle
              label="Email Notifications"
              description="Enable platform email notifications."
              checked={settings.emailNotifications}
              onChange={(value) =>
                updateSetting("emailNotifications", value)
              }
            />

            <Toggle
              label="Application Notifications"
              description="Receive notifications about application activity."
              checked={settings.applicationNotifications}
              onChange={(value) =>
                updateSetting("applicationNotifications", value)
              }
            />

            <Toggle
              label="New User Notifications"
              description="Receive notifications when new users register."
              checked={settings.newUserNotifications}
              onChange={(value) =>
                updateSetting("newUserNotifications", value)
              }
            />
          </div>
        );

      // SECURITY SETTINGS
      case "security":
        return (
          <div className="space-y-6">
            {sectionHeading(
              "Security and Platform Access",
              "Manage platform availability and security-related preferences."
            )}

            <div className="rounded-xl border border-[#f5c451]/20 bg-[#f5c451]/5 p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-[#f5c451]/10 flex items-center justify-center">
                  <Lock
                    size={19}
                    className="text-[#f5c451]"
                  />
                </div>

                <div>
                  <p className="font-semibold text-white">
                    Maintenance Mode
                  </p>

                  <p className="text-xs text-slate-400 mt-1">
                    Platform availability preference
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-400 leading-6">
                Maintenance mode is currently a saved configuration
                preference. It will not restrict platform access until
                enforcement is implemented across the application.
              </p>

              <div className="mt-3">
                <Toggle
                  label="Enable Maintenance Mode"
                  description="Mark the platform as temporarily under maintenance."
                  checked={settings.maintenanceMode}
                  onChange={(value) =>
                    updateSetting("maintenanceMode", value)
                  }
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#263244] bg-[#0b1019] p-5">
              <div className="flex items-center gap-3">
                <ShieldCheck
                  size={20}
                  className="text-[#f5c451]"
                />

                <h3 className="text-sm font-semibold text-white">
                  Platform Security
                </h3>
              </div>

              <p className="text-sm text-slate-400 mt-3 leading-6">
                SkillBridge uses Supabase Authentication and Row Level
                Security policies to protect user accounts and platform
                information.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // ----------------------------------------
  // MAIN PAGE
  // ----------------------------------------

  return (
    <DashboardLayout role="admin">
      <div className="min-h-screen bg-[#080b12] p-4 md:p-7">
        <div className="max-w-6xl mx-auto space-y-7">

          {/* PAGE HEADER */}

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[#f5c451] mb-2">
                <Settings size={19} />

                <span className="text-sm font-semibold">
                  Administration
                </span>
              </div>

              <h1 className="text-2xl md:text-3xl font-bold text-white">
                Platform Settings
              </h1>

              <p className="text-sm text-slate-400 mt-2">
                Configure and manage your SkillBridge platform.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleReset}
                disabled={loading || saving}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#263244] bg-[#111722] text-sm font-semibold text-slate-300 hover:bg-[#1a2433] transition disabled:opacity-50"
              >
                <RefreshCw size={16} />
                Reset
              </button>

              <button
                onClick={handleSave}
                disabled={loading || saving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#f5c451] text-[#080b12] text-sm font-bold hover:bg-[#ffd36b] transition shadow-lg shadow-[#f5c451]/10 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>

          {/* SUCCESS MESSAGE */}

          {saved && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
              <CheckCircle2 size={18} />

              Settings saved successfully to Supabase.
            </div>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              <AlertCircle
                size={18}
                className="shrink-0 mt-0.5"
              />

              <div>
                <p className="font-semibold">
                  Something went wrong
                </p>

                <p className="mt-1 leading-6">
                  {error}
                </p>

                <button
                  onClick={loadSettings}
                  className="mt-2 underline underline-offset-2 hover:text-red-300"
                >
                  Try loading again
                </button>
              </div>
            </div>
          )}

          {/* LOADING STATE */}

          {loading ? (
            <div className="min-h-[350px] flex flex-col items-center justify-center rounded-2xl border border-[#263244] bg-[#111722]">
              <Loader2
                size={32}
                className="text-[#f5c451] animate-spin"
              />

              <p className="text-sm text-slate-400 mt-4">
                Loading platform settings...
              </p>
            </div>
          ) : (
            <>
              {/* SETTINGS LAYOUT */}

              <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">

                {/* SETTINGS NAVIGATION */}

                <aside className="bg-[#111722] border border-[#263244] rounded-2xl p-3 h-fit">
                  <p className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Settings Menu
                  </p>

                  <div className="space-y-1">
                    {tabs.map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;

                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold transition ${
                            active
                              ? "bg-[#f5c451]/15 text-[#f5c451]"
                              : "text-slate-400 hover:text-white hover:bg-[#1a2433]"
                          }`}
                        >
                          <Icon size={18} />

                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </aside>

                {/* SETTINGS CONTENT */}

                <section className="bg-[#111722] border border-[#263244] rounded-2xl p-5 md:p-7 min-w-0">
                  {renderContent()}
                </section>

              </div>

              {/* FOOTER INFORMATION */}

              <div className="flex items-start gap-3 text-xs text-slate-500">
                <Globe
                  size={16}
                  className="shrink-0 mt-0.5 text-[#f5c451]"
                />

                <p className="leading-6">
                  Your platform settings are stored securely in
                  Supabase and can be retrieved across devices.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
