
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  FileText,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  X,
  RefreshCw,
  Briefcase,
  Building2,
  MapPin,
  Calendar,
  AlertCircle,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

const STATUS_OPTIONS = [
  "applied",
  "reviewing",
  "shortlisted",
  "accepted",
  "rejected",
];

const statusStyles = {
  applied: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  reviewing: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  shortlisted: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  accepted: "bg-green-500/10 text-green-400 border-green-500/20",
  rejected: "bg-red-500/10 text-red-400 border-red-500/20",
};

function formatStatus(status) {
  if (!status) return "Unknown";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function AdminApplicationsContent() {
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchApplications() {
    setLoading(true);
    setError("");

    try {
      const [
        applicationsResult,
        profilesResult,
        opportunitiesResult,
        companiesResult,
      ] = await Promise.all([
        supabase
          .from("applications")
          .select("id, student_id, opportunity_id, status, applied_at")
          .order("applied_at", { ascending: false }),

        supabase
          .from("profiles")
          .select("user_id, full_name, role, location"),

        supabase
          .from("opportunities")
          .select(
            "id, title, company_id, opportunity_type, location, deadline"
          ),

        supabase
          .from("companies")
          .select("id, name"),
      ]);

      const queryError =
        applicationsResult.error ||
        profilesResult.error ||
        opportunitiesResult.error ||
        companiesResult.error;

      if (queryError) {
        throw queryError;
      }

      const profiles = profilesResult.data || [];
      const opportunities = opportunitiesResult.data || [];
      const companies = companiesResult.data || [];

      const combinedApplications = (applicationsResult.data || []).map(
        (application) => {
          const student = profiles.find(
            (profile) =>
              String(profile.user_id) === String(application.student_id)
          );

          const opportunity = opportunities.find(
            (item) =>
              String(item.id) === String(application.opportunity_id)
          );

          const company = opportunity
            ? companies.find(
                (item) =>
                  String(item.id) === String(opportunity.company_id)
              )
            : null;

          return {
            ...application,
            student,
            opportunity,
            company,
          };
        }
      );

      setApplications(combinedApplications);
    } catch (err) {
      console.error("Error fetching applications:", err);
      setError(
        err.message ||
          "Unable to load applications. Check your Supabase permissions."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchApplications();
  }, []);

  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const studentName =
        application.student?.full_name?.toLowerCase() || "";

      const opportunityTitle =
        application.opportunity?.title?.toLowerCase() || "";

      const companyName =
        application.company?.name?.toLowerCase() || "";

      const searchTerm = search.toLowerCase();

      const matchesSearch =
        studentName.includes(searchTerm) ||
        opportunityTitle.includes(searchTerm) ||
        companyName.includes(searchTerm);

      const matchesStatus =
        statusFilter === "all" ||
        application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  const counts = useMemo(() => {
    const result = {
      total: applications.length,
      applied: 0,
      reviewing: 0,
      shortlisted: 0,
      accepted: 0,
      rejected: 0,
    };

    applications.forEach((application) => {
      if (Object.prototype.hasOwnProperty.call(result, application.status)) {
        result[application.status]++;
      }
    });

    return result;
  }, [applications]);

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Application Management
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Monitor and review student applications across SkillBridge.
            </p>
          </div>

          <button
            onClick={fetchApplications}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-700 bg-[#111722] px-4 py-2.5 text-sm text-gray-200 transition hover:bg-gray-800 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total Applications"
            value={counts.total}
            icon={FileText}
            color="text-[#f5c451]"
          />

          <StatCard
            title="Applied"
            value={counts.applied}
            icon={Clock}
            color="text-blue-400"
          />

          <StatCard
            title="Reviewing"
            value={counts.reviewing}
            icon={Eye}
            color="text-yellow-400"
          />

          <StatCard
            title="Shortlisted"
            value={counts.shortlisted}
            icon={Users}
            color="text-purple-400"
          />

          <StatCard
            title="Accepted"
            value={counts.accepted}
            icon={CheckCircle}
            color="text-green-400"
          />

          <StatCard
            title="Rejected"
            value={counts.rejected}
            icon={XCircle}
            color="text-red-400"
          />
        </div>

        {/* Applications table */}
        <div className="overflow-hidden rounded-xl border border-gray-800 bg-[#111722]">
          <div className="border-b border-gray-800 p-5">
            <h2 className="text-lg font-semibold text-white">
              All Applications
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Search applications or filter them by their current status.
            </p>

            <div className="mt-5 flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student, opportunity or company..."
                  className="w-full rounded-lg border border-gray-700 bg-[#0b1019] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-500 focus:border-[#f5c451]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-gray-700 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none focus:border-[#f5c451]"
              >
                <option value="all">All statuses</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="m-5 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-gray-400">
              <RefreshCw size={20} className="animate-spin" />
              Loading applications...
            </div>
          ) : error ? null : filteredApplications.length === 0 ? (
            <div className="py-16 text-center">
              <FileText size={38} className="mx-auto text-gray-600" />
              <h3 className="mt-4 font-semibold text-white">
                No applications found
              </h3>
              <p className="mt-2 text-sm text-gray-400">
                {applications.length === 0
                  ? "There are currently no applications in the system."
                  : "Try changing your search or status filter."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-[#0b1019] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">Opportunity</th>
                    <th className="px-5 py-4">Company</th>
                    <th className="px-5 py-4">Applied Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-800">
                  {filteredApplications.map((application) => (
                    <tr
                      key={application.id}
                      className="transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {application.student?.full_name ||
                            "Unknown student"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {application.student?.location ||
                            "Location unavailable"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-200">
                          {application.opportunity?.title ||
                            "Opportunity unavailable"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {application.opportunity?.opportunity_type ||
                            "Type unavailable"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        {application.company?.name || "Unknown company"}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-400">
                        {formatDate(application.applied_at)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${
                            statusStyles[application.status] ||
                            "border-gray-700 bg-gray-700/20 text-gray-300"
                          }`}
                        >
                          {formatStatus(application.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() =>
                            setSelectedApplication(application)
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-gray-700 px-3 py-2 text-xs text-gray-300 transition hover:border-[#f5c451] hover:text-[#f5c451]"
                        >
                          <Eye size={14} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && (
            <div className="border-t border-gray-800 px-5 py-4 text-sm text-gray-500">
              Showing {filteredApplications.length} of {applications.length}{" "}
              applications
            </div>
          )}
        </div>
      </div>

      {/* Application details modal */}
      {selectedApplication && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setSelectedApplication(null)}
        >
          <div
            className="w-full max-w-xl rounded-xl border border-gray-700 bg-[#111722] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Application Details
                </h2>
                <p className="mt-1 text-sm text-gray-400">
                  Application #{selectedApplication.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedApplication(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <DetailRow
                icon={Users}
                label="Student"
                value={
                  selectedApplication.student?.full_name ||
                  "Unknown student"
                }
              />

              <DetailRow
                icon={Briefcase}
                label="Opportunity"
                value={
                  selectedApplication.opportunity?.title ||
                  "Opportunity unavailable"
                }
              />

              <DetailRow
                icon={Building2}
                label="Company"
                value={
                  selectedApplication.company?.name || "Unknown company"
                }
              />

              <DetailRow
                icon={MapPin}
                label="Location"
                value={
                  selectedApplication.opportunity?.location ||
                  "Not specified"
                }
              />

              <DetailRow
                icon={Calendar}
                label="Application Date"
                value={formatDate(selectedApplication.applied_at)}
              />

              <div className="border-t border-gray-800 pt-4">
                <p className="mb-2 text-sm text-gray-400">
                  Current Application Status
                </p>
                <span
                  className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-medium ${
                    statusStyles[selectedApplication.status] ||
                    "border-gray-700 bg-gray-700/20 text-gray-300"
                  }`}
                >
                  {formatStatus(selectedApplication.status)}
                </span>
              </div>
            </div>

            <p className="mt-6 rounded-lg bg-[#0b1019] p-3 text-xs leading-5 text-gray-500">
              Application statuses are managed by employers. This
              administrator page provides a platform-wide overview.
            </p>

            <button
              onClick={() => setSelectedApplication(null)}
              className="mt-5 w-full rounded-lg bg-[#f5c451] px-4 py-3 font-semibold text-black transition hover:bg-yellow-400"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-gray-800 bg-[#111722] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <Icon size={20} className={color} />
      </div>
      <p className="mt-4 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-[#0b1019] p-2 text-[#f5c451]">
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 text-sm font-medium text-white">{value}</p>
      </div>
    </div>
  );
}

export default function AdminApplicationsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminApplicationsContent />
    </ProtectedRoute>
  );
}
