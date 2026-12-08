
"use client";

import { useEffect, useMemo, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/lib/supabase/client";
import {
  Users,
  Building2,
  BriefcaseBusiness,
  FileText,
  TrendingUp,
  RefreshCw,
  BarChart3,
} from "lucide-react";

const COLORS = {
  published: "#22c55e",
  draft: "#f59e0b",
  applied: "#64748b",
  reviewing: "#3b82f6",
  shortlisted: "#a78bfa",
  accepted: "#22c55e",
  rejected: "#ef4444",
};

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

function HorizontalBar({ label, value, total, color }) {
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return (
    <div className="mb-5">
      <div className="mb-2 flex justify-between text-sm">
        <span className="capitalize text-gray-300">{label}</span>
        <span className="text-white">{value}</span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${percentage}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

function MonthlyBar({ label, opportunities, applications, max }) {
  const opportunityHeight =
    max > 0 ? (opportunities / max) * 100 : 0;

  const applicationHeight =
    max > 0 ? (applications / max) * 100 : 0;

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <div className="flex h-40 w-full items-end justify-center gap-1">
        <div
          className="w-4 rounded-t bg-[#f5c451]"
          style={{ height: `${Math.max(opportunityHeight, 2)}%` }}
          title={`${opportunities} opportunities`}
        />

        <div
          className="w-4 rounded-t bg-blue-500"
          style={{ height: `${Math.max(applicationHeight, 2)}%` }}
          title={`${applications} applications`}
        />
      </div>

      <span className="mt-3 text-xs text-gray-400">{label}</span>
    </div>
  );
}

function AnalyticsContent() {
  const [analytics, setAnalytics] = useState({
    students: [],
    employers: [],
    companies: [],
    opportunities: [],
    applications: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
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
          .select("user_id, role, created_at"),

        supabase
          .from("companies")
          .select("id, created_at"),

        supabase
          .from("opportunities")
          .select("id, status, created_at"),

        supabase
          .from("applications")
          .select("id, status, applied_at"),
      ]);

      const results = [
        profilesResult,
        companiesResult,
        opportunitiesResult,
        applicationsResult,
      ];

      const failedResult = results.find((result) => result.error);

      if (failedResult) {
        throw failedResult.error;
      }

      const profiles = profilesResult.data || [];

      setAnalytics({
        students: profiles.filter((p) => p.role === "student"),
        employers: profiles.filter((p) => p.role === "employer"),
        companies: companiesResult.data || [],
        opportunities: opportunitiesResult.data || [],
        applications: applicationsResult.data || [],
      });
    } catch (err) {
      console.error("Analytics error:", err);
      setError(
        err.message || "Unable to load platform analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const applicationStatuses = useMemo(() => {
    const statuses = [
      "applied",
      "reviewing",
      "shortlisted",
      "accepted",
      "rejected",
    ];

    return statuses.map((status) => ({
      name: status,
      count: analytics.applications.filter(
        (application) => application.status === status
      ).length,
    }));
  }, [analytics.applications]);

  const opportunityStatuses = useMemo(() => {
    return {
      published: analytics.opportunities.filter(
        (opportunity) => opportunity.status === "published"
      ).length,

      draft: analytics.opportunities.filter(
        (opportunity) => opportunity.status === "draft"
      ).length,
    };
  }, [analytics.opportunities]);

  const monthlyData = useMemo(() => {
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setDate(1);
      date.setHours(0, 0, 0, 0);
      date.setMonth(date.getMonth() - i);

      const nextMonth = new Date(date);
      nextMonth.setMonth(nextMonth.getMonth() + 1);

      const opportunities = analytics.opportunities.filter((item) => {
        if (!item.created_at) return false;
        const created = new Date(item.created_at);
        return created >= date && created < nextMonth;
      }).length;

      const applications = analytics.applications.filter((item) => {
        if (!item.applied_at) return false;
        const applied = new Date(item.applied_at);
        return applied >= date && applied < nextMonth;
      }).length;

      months.push({
        label: date.toLocaleDateString("en", { month: "short" }),
        opportunities,
        applications,
      });
    }

    return months;
  }, [analytics.opportunities, analytics.applications]);

  const maximumMonthlyValue = Math.max(
    1,
    ...monthlyData.map((item) =>
      Math.max(item.opportunities, item.applications)
    )
  );

  if (loading) {
    return (
      <DashboardLayout role="admin">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <RefreshCw className="mx-auto mb-3 animate-spin text-[#f5c451]" />
            <p className="text-gray-400">Loading platform analytics...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <div className="space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Platform Analytics
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Monitor registrations, opportunities and application activity.
            </p>
          </div>

          <button
            onClick={fetchAnalytics}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
            <p className="mt-2 text-xs text-red-200/70">
              Check the administrator's Supabase SELECT permissions for the
              tables used on this page.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Students"
            value={analytics.students.length}
            icon={Users}
            description="Registered student accounts"
          />

          <StatCard
            title="Total Employers"
            value={analytics.employers.length}
            icon={Building2}
            description="Registered employer accounts"
          />

          <StatCard
            title="Companies"
            value={analytics.companies.length}
            icon={BriefcaseBusiness}
            description="Companies on the platform"
          />

          <StatCard
            title="Opportunities"
            value={analytics.opportunities.length}
            icon={TrendingUp}
            description="All created opportunities"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="mb-6 flex items-center gap-3">
              <BarChart3 className="text-[#f5c451]" />
              <div>
                <h2 className="font-semibold text-white">
                  Platform Activity
                </h2>
                <p className="text-xs text-gray-500">
                  Opportunities and applications over the last six months
                </p>
              </div>
            </div>

            <div className="flex gap-5">
              <div className="flex flex-1 items-end justify-around gap-2">
                {monthlyData.map((month, index) => (
                  <MonthlyBar
                    key={`${month.label}-${index}`}
                    label={month.label}
                    opportunities={month.opportunities}
                    applications={month.applications}
                    max={maximumMonthlyValue}
                  />
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-center gap-6 text-xs text-gray-400">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#f5c451]" />
                Opportunities
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                Applications
              </span>
            </div>
          </section>

          <section className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <h2 className="font-semibold text-white">
              Opportunity Status
            </h2>
            <p className="mb-7 mt-1 text-xs text-gray-500">
              Distribution of created opportunities
            </p>

            <HorizontalBar
              label="Published"
              value={opportunityStatuses.published}
              total={analytics.opportunities.length}
              color={COLORS.published}
            />

            <HorizontalBar
              label="Draft"
              value={opportunityStatuses.draft}
              total={analytics.opportunities.length}
              color={COLORS.draft}
            />

            <div className="mt-6 border-t border-white/10 pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Total opportunities</span>
                <span className="font-semibold text-white">
                  {analytics.opportunities.length}
                </span>
              </div>
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-white/10 bg-[#111722] p-5">
          <div className="mb-6 flex items-center gap-3">
            <FileText className="text-[#f5c451]" />
            <div>
              <h2 className="font-semibold text-white">
                Application Status Overview
              </h2>
              <p className="text-xs text-gray-500">
                Track the progress of student applications
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {applicationStatuses.map((item) => (
              <div
                key={item.name}
                className="rounded-lg border border-white/10 bg-[#0b1019] p-4"
              >
                <p className="text-sm capitalize text-gray-400">
                  {item.name}
                </p>

                <p className="mt-3 text-2xl font-bold text-white">
                  {item.count}
                </p>

                <div className="mt-3 h-1.5 rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${
                        analytics.applications.length
                          ? (item.count / analytics.applications.length) * 100
                          : 0
                      }%`,
                      backgroundColor: COLORS[item.name],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex justify-between border-t border-white/10 pt-4 text-sm">
            <span className="text-gray-400">Total applications</span>
            <span className="font-semibold text-white">
              {analytics.applications.length}
            </span>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

export default function AdminAnalyticsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AnalyticsContent />
    </ProtectedRoute>
  );
}
