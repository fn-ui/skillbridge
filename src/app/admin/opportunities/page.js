
"use client";

import { useEffect, useMemo, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/lib/supabase/client";
import {
  Search,
  RefreshCw,
  BriefcaseBusiness,
  MapPin,
  CalendarDays,
  Eye,
  X,
  CheckCircle2,
  Clock,
  Building2,
  Filter,
} from "lucide-react";

function AdminOpportunitiesContent() {
  const [opportunities, setOpportunities] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [opportunityResult, companyResult] = await Promise.all([
        supabase
          .from("opportunities")
          .select(
            "id, title, description, location, opportunity_type, deadline, status, company_id, created_at"
          )
          .order("created_at", { ascending: false }),

        supabase
          .from("companies")
          .select("id, name, logo_url"),
      ]);

      if (opportunityResult.error) throw opportunityResult.error;
      if (companyResult.error) throw companyResult.error;

      setOpportunities(opportunityResult.data || []);
      setCompanies(companyResult.data || []);
    } catch (err) {
      console.error("Opportunity review error:", err);
      setError(err.message || "Unable to load opportunities.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getCompany = (companyId) => {
    return companies.find((company) => company.id === companyId);
  };

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opportunity) => {
      const company = getCompany(opportunity.company_id);

      const matchesSearch =
        opportunity.title?.toLowerCase().includes(search.toLowerCase()) ||
        opportunity.location?.toLowerCase().includes(search.toLowerCase()) ||
        company?.name?.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || opportunity.status === statusFilter;

      const matchesType =
        typeFilter === "all" ||
        opportunity.opportunity_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [opportunities, companies, search, statusFilter, typeFilter]);

  const publishedCount = opportunities.filter(
    (item) => item.status === "published"
  ).length;

  const draftCount = opportunities.filter(
    (item) => item.status === "draft"
  ).length;

  const updateStatus = async (opportunity) => {
    const newStatus =
      opportunity.status === "published" ? "draft" : "published";

    const confirmed = window.confirm(
      newStatus === "published"
        ? `Publish "${opportunity.title}"?`
        : `Move "${opportunity.title}" back to drafts?`
    );

    if (!confirmed) return;

    setUpdatingId(opportunity.id);
    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supabase
        .from("opportunities")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", opportunity.id);

      if (updateError) throw updateError;

      setOpportunities((current) =>
        current.map((item) =>
          item.id === opportunity.id
            ? { ...item, status: newStatus }
            : item
        )
      );

      if (selectedOpportunity?.id === opportunity.id) {
        setSelectedOpportunity((current) => ({
          ...current,
          status: newStatus,
        }));
      }

      setSuccess(
        newStatus === "published"
          ? "Opportunity published successfully."
          : "Opportunity moved to drafts successfully."
      );
    } catch (err) {
      console.error("Status update error:", err);
      setError(
        err.message ||
          "Unable to update the opportunity. Check your Supabase permissions."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <DashboardLayout role="admin">
        <div className="flex min-h-[60vh] items-center justify-center">
          <RefreshCw className="animate-spin text-[#f5c451]" />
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
              Opportunity Review
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Review and manage opportunities across SkillBridge.
            </p>
          </div>

          <button
            onClick={fetchData}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-300">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Total Opportunities</p>
            <h2 className="mt-3 text-3xl font-bold text-white">
              {opportunities.length}
            </h2>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Published</p>
            <h2 className="mt-3 text-3xl font-bold text-green-400">
              {publishedCount}
            </h2>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Drafts</p>
            <h2 className="mt-3 text-3xl font-bold text-yellow-400">
              {draftCount}
            </h2>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, company or location..."
                className="w-full rounded-lg border border-white/10 bg-[#0b1019] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-[#f5c451]"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-gray-300 outline-none"
              >
                <option value="all">All statuses</option>
                <option value="published">Published</option>
                <option value="draft">Drafts</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-gray-300 outline-none"
              >
                <option value="all">All types</option>
                <option value="Internship">Internship</option>
                <option value="Job">Job</option>
                <option value="Project">Project</option>
                <option value="Mentorship">Mentorship</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
            <Filter size={14} />
            Showing {filteredOpportunities.length} of{" "}
            {opportunities.length} opportunities
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111722]">
          {filteredOpportunities.length === 0 ? (
            <div className="p-12 text-center">
              <BriefcaseBusiness
                size={36}
                className="mx-auto mb-3 text-gray-600"
              />
              <h3 className="font-semibold text-white">
                No opportunities found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="border-b border-white/10 bg-white/[0.02]">
                  <tr className="text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-5 py-4">Opportunity</th>
                    <th className="px-5 py-4">Type</th>
                    <th className="px-5 py-4">Deadline</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredOpportunities.map((opportunity) => {
                    const company = getCompany(opportunity.company_id);

                    return (
                      <tr
                        key={opportunity.id}
                        className="hover:bg-white/[0.02]"
                      >
                        <td className="px-5 py-4">
                          <p className="font-medium text-white">
                            {opportunity.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {company?.name || "Unknown company"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-300">
                          {opportunity.opportunity_type}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-400">
                          {formatDate(opportunity.deadline)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs ${
                              opportunity.status === "published"
                                ? "bg-green-500/10 text-green-400"
                                : "bg-yellow-500/10 text-yellow-400"
                            }`}
                          >
                            {opportunity.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() =>
                                setSelectedOpportunity(opportunity)
                              }
                              title="View opportunity"
                              className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/10"
                            >
                              <Eye size={16} />
                            </button>

                            <button
                              onClick={() => updateStatus(opportunity)}
                              disabled={updatingId === opportunity.id}
                              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium disabled:opacity-50 ${
                                opportunity.status === "published"
                                  ? "bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20"
                                  : "bg-green-500/10 text-green-400 hover:bg-green-500/20"
                              }`}
                            >
                              {updatingId === opportunity.id ? (
                                <RefreshCw size={14} className="animate-spin" />
                              ) : opportunity.status === "published" ? (
                                <Clock size={14} />
                              ) : (
                                <CheckCircle2 size={14} />
                              )}

                              {opportunity.status === "published"
                                ? "Move to draft"
                                : "Publish"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedOpportunity && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111722] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {selectedOpportunity.title}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    {getCompany(selectedOpportunity.company_id)?.name ||
                      "Unknown company"}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedOpportunity(null)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-lg bg-[#0b1019] p-3">
                  <BriefcaseBusiness className="text-[#f5c451]" />
                  <div>
                    <p className="text-xs text-gray-500">Opportunity type</p>
                    <p className="text-sm text-white">
                      {selectedOpportunity.opportunity_type}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-lg bg-[#0b1019] p-3">
                  <MapPin className="text-[#f5c451]" />
                  <div>
                    <p className="text-xs text-gray-500">Location</p>
                    <p className="text-sm text-white">
                      {selectedOpportunity.location || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-lg bg-[#0b1019] p-3">
                  <CalendarDays className="text-[#f5c451]" />
                  <div>
                    <p className="text-xs text-gray-500">Deadline</p>
                    <p className="text-sm text-white">
                      {formatDate(selectedOpportunity.deadline)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-lg bg-[#0b1019] p-3">
                  <Building2 className="text-[#f5c451]" />
                  <div>
                    <p className="text-xs text-gray-500">Company</p>
                    <p className="text-sm text-white">
                      {getCompany(selectedOpportunity.company_id)?.name ||
                        "Unknown company"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="mb-3 font-semibold text-white">
                  Opportunity Description
                </h3>

                <p className="whitespace-pre-wrap text-sm leading-7 text-gray-400">
                  {selectedOpportunity.description ||
                    "No description provided."}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  onClick={() => setSelectedOpportunity(null)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
                >
                  Close
                </button>

                <button
                  onClick={() => updateStatus(selectedOpportunity)}
                  disabled={updatingId === selectedOpportunity.id}
                  className="rounded-lg bg-[#f5c451] px-4 py-2 text-sm font-semibold text-black hover:bg-[#e8b63d] disabled:opacity-50"
                >
                  {selectedOpportunity.status === "published"
                    ? "Move to Draft"
                    : "Publish Opportunity"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function AdminOpportunitiesPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminOpportunitiesContent />
    </ProtectedRoute>
  );
}
