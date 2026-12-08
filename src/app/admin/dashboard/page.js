
"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/lib/supabase/client";
import {
  Users,
  GraduationCap,
  Building2,
  BriefcaseBusiness,
  FileText,
  RefreshCw,
  UserCog,
  BarChart3,
  ClipboardList,
  CheckCircle2,
  Clock,
  ArrowRight,
  Flag,
} from "lucide-react";
import Link from "next/link";

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <div className="rounded-lg bg-[#f5c451]/10 p-2">
          <Icon size={20} className="text-[#f5c451]" />
        </div>
      </div>

      <h2 className="mt-4 text-3xl font-bold text-white">
        {value}
      </h2>

      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function QuickLink({ title, description, href, icon: Icon }) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#111722] p-4 transition hover:border-[#f5c451]/40 hover:bg-white/[0.03]"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-[#f5c451]/10 p-3">
          <Icon size={20} className="text-[#f5c451]" />
        </div>

        <div>
          <h3 className="font-medium text-white">{title}</h3>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>
      </div>

      <ArrowRight
        size={18}
        className="text-gray-500 transition group-hover:translate-x-1 group-hover:text-[#f5c451]"
      />
    </Link>
  );
}

function AdminDashboardContent() {
  const [stats, setStats] = useState({
    students: 0,
    employers: 0,
    companies: 0,
    opportunities: 0,
    applications: 0,
    published: 0,
    drafts: 0,
    applied: 0,
    reviewing: 0,
    shortlisted: 0,
    accepted: 0,
    rejected: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        profilesResult,
        companiesResult,
        opportunitiesResult,
        applicationsResult,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("role"),

        supabase
          .from("companies")
          .select("id"),

        supabase
          .from("opportunities")
          .select("id, status"),

        supabase
          .from("applications")
          .select("id, status"),
      ]);

      const results = [
        profilesResult,
        companiesResult,
        opportunitiesResult,
        applicationsResult,
      ];

      const failed = results.find((result) => result.error);

      if (failed) throw failed.error;

      const profiles = profilesResult.data || [];
      const companies = companiesResult.data || [];
      const opportunities = opportunitiesResult.data || [];
      const applications = applicationsResult.data || [];

      const countApplications = (status) =>
        applications.filter((item) => item.status === status).length;

      setStats({
        students: profiles.filter((p) => p.role === "student").length,
        employers: profiles.filter((p) => p.role === "employer").length,
        companies: companies.length,
        opportunities: opportunities.length,
        applications: applications.length,

        published: opportunities.filter(
          (item) => item.status === "published"
        ).length,

        drafts: opportunities.filter(
          (item) => item.status === "draft"
        ).length,

        applied: countApplications("applied"),
        reviewing: countApplications("reviewing"),
        shortlisted: countApplications("shortlisted"),
        accepted: countApplications("accepted"),
        rejected: countApplications("rejected"),
      });
    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError(
        err.message || "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const applicationStatuses = [
    {
      label: "Applied",
      value: stats.applied,
      color: "bg-gray-400",
    },
    {
      label: "Reviewing",
      value: stats.reviewing,
      color: "bg-blue-500",
    },
    {
      label: "Shortlisted",
      value: stats.shortlisted,
      color: "bg-purple-500",
    },
    {
      label: "Accepted",
      value: stats.accepted,
      color: "bg-green-500",
    },
    {
      label: "Rejected",
      value: stats.rejected,
      color: "bg-red-500",
    },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Monitor and manage the SkillBridge platform.
            </p>
          </div>

          <button
            onClick={fetchStats}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
            <p className="mt-2 text-xs text-red-200/70">
              Check the administrator's SELECT policies for profiles,
              companies, opportunities and applications.
            </p>
          </div>
        )}

        {/* Main statistics */}
        <section>
          <div className="mb-4">
            <h2 className="font-semibold text-white">
              Platform Overview
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Current registered users and platform activity
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Students"
              value={loading ? "—" : stats.students}
              icon={GraduationCap}
              description="Registered student accounts"
            />

            <StatCard
              title="Employers"
              value={loading ? "—" : stats.employers}
              icon={Users}
              description="Registered employer accounts"
            />

            <StatCard
              title="Companies"
              value={loading ? "—" : stats.companies}
              icon={Building2}
              description="Registered companies"
            />

            <StatCard
              title="Opportunities"
              value={loading ? "—" : stats.opportunities}
              icon={BriefcaseBusiness}
              description="All created opportunities"
            />

            <StatCard
              title="Applications"
              value={loading ? "—" : stats.applications}
              icon={FileText}
              description="Total student applications"
            />

            <StatCard
              title="Published Opportunities"
              value={loading ? "—" : stats.published}
              icon={CheckCircle2}
              description="Opportunities visible to students"
            />
          </div>
        </section>

        {/* Opportunity overview */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center gap-3">
              <BriefcaseBusiness className="text-[#f5c451]" />
              <div>
                <h2 className="font-semibold text-white">
                  Opportunity Overview
                </h2>
                <p className="text-xs text-gray-500">
                  Current publication status
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-[#0b1019] p-4">
                <p className="text-sm text-gray-400">Published</p>
                <p className="mt-2 text-2xl font-bold text-green-400">
                  {loading ? "—" : stats.published}
                </p>
              </div>

              <div className="rounded-lg bg-[#0b1019] p-4">
                <p className="text-sm text-gray-400">Drafts</p>
                <p className="mt-2 text-2xl font-bold text-yellow-400">
                  {loading ? "—" : stats.drafts}
                </p>
              </div>
            </div>

            <Link
              href="/admin/opportunities"
              className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm text-[#f5c451] hover:text-white"
            >
              Manage opportunities
              <ArrowRight size={16} />
            </Link>
          </div>

          {/* Application overview */}
          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center gap-3">
              <FileText className="text-[#f5c451]" />
              <div>
                <h2 className="font-semibold text-white">
                  Application Overview
                </h2>
                <p className="text-xs text-gray-500">
                  Applications by current status
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {applicationStatuses.map((item) => {
                const percentage =
                  stats.applications > 0
                    ? (item.value / stats.applications) * 100
                    : 0;

                return (
                  <div key={item.label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-gray-400">
                        {item.label}
                      </span>
                      <span className="text-white">
                        {loading ? "—" : item.value}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{
                          width: loading ? "0%" : `${percentage}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quick navigation */}
        <section>
          <div className="mb-4">
            <h2 className="font-semibold text-white">
              Administration
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Quickly access the main platform management sections
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <QuickLink
              title="User Management"
              description="View students and employers"
              href="/admin/users"
              icon={UserCog}
            />

            <QuickLink
              title="Opportunity Management"
              description="Review and publish opportunities"
              href="/admin/opportunities"
              icon={BriefcaseBusiness}
            />

            <QuickLink
              title="Company Oversight"
              description="Review registered companies"
              href="/admin/companies"
              icon={Building2}
            />

            <QuickLink
              title="Platform Analytics"
              description="Explore platform statistics"
              href="/admin/analytics"
              icon={BarChart3}
            />

            <QuickLink
              title="Application Activity"
              description="Review application statistics"
              href="/admin/analytics"
              icon={ClipboardList}
            />

            <QuickLink
              title="User Accounts"
              description="Monitor account registrations"
              href="/admin/users"
              icon={Users}
            />

            <QuickLink
            title="Application Flag Review"
            description="Review concerns reported about applications"
            href="/admin/flags"
            icon={Flag}
          />
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
