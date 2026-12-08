
"use client";

import { useEffect, useMemo, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/lib/supabase/client";
import {
  Search,
  RefreshCw,
  Building2,
  Globe,
  User,
  CalendarDays,
  Eye,
  X,
  Mail,
} from "lucide-react";

function AdminCompaniesContent() {
  const [companies, setCompanies] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCompany, setSelectedCompany] = useState(null);

  const fetchCompanies = async () => {
    setLoading(true);
    setError("");

    try {
      const [companyResult, profileResult] = await Promise.all([
        supabase
          .from("companies")
          .select(
            "id, employer_id, name, description, website, logo_url, created_at"
          )
          .order("created_at", { ascending: false }),

        supabase
          .from("profiles")
          .select("user_id, full_name, role, bio, location"),
      ]);

      if (companyResult.error) throw companyResult.error;
      if (profileResult.error) throw profileResult.error;

      setCompanies(companyResult.data || []);
      setProfiles(profileResult.data || []);
    } catch (err) {
      console.error("Company oversight error:", err);
      setError(
        err.message || "Unable to load company information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const getEmployer = (employerId) => {
    return profiles.find(
      (profile) => profile.user_id === employerId
    );
  };

  const filteredCompanies = useMemo(() => {
    return companies.filter((company) => {
      const employer = profiles.find(
        (profile) => profile.user_id === company.employer_id
      );

      const query = search.toLowerCase();

      return (
        company.name?.toLowerCase().includes(query) ||
        company.description?.toLowerCase().includes(query) ||
        company.website?.toLowerCase().includes(query) ||
        employer?.full_name?.toLowerCase().includes(query)
      );
    });
  }, [companies, profiles, search]);

  const formatDate = (date) => {
    if (!date) return "Not available";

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
              Company Oversight
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Review registered companies and their associated employers.
            </p>
          </div>

          <button
            onClick={fetchCompanies}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
            <p className="mt-2 text-xs text-red-200/70">
              Check the administrator's SELECT permissions on the
              companies and profiles tables.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Registered Companies</p>
              <Building2 className="text-[#f5c451]" />
            </div>
            <h2 className="mt-4 text-3xl font-bold text-white">
              {companies.length}
            </h2>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Companies With Employers</p>
              <User className="text-[#f5c451]" />
            </div>
            <h2 className="mt-4 text-3xl font-bold text-white">
              {
                companies.filter((company) =>
                  profiles.some(
                    (profile) =>
                      profile.user_id === company.employer_id &&
                      profile.role === "employer"
                  )
                ).length
              }
            </h2>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or employer..."
              className="w-full rounded-lg border border-white/10 bg-[#0b1019] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-[#f5c451]"
            />
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Showing {filteredCompanies.length} of {companies.length} companies
          </p>
        </div>

        {filteredCompanies.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#111722] p-12 text-center">
            <Building2 size={36} className="mx-auto mb-3 text-gray-600" />
            <h3 className="font-semibold text-white">
              No companies found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Try another search term.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {filteredCompanies.map((company) => {
              const employer = getEmployer(company.employer_id);

              return (
                <div
                  key={company.id}
                  className="rounded-xl border border-white/10 bg-[#111722] p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/5">
                        {company.logo_url ? (
                          <img
                            src={company.logo_url}
                            alt={`${company.name} logo`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Building2
                            size={23}
                            className="text-[#f5c451]"
                          />
                        )}
                      </div>

                      <div className="min-w-0">
                        <h2 className="truncate font-semibold text-white">
                          {company.name}
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                          Registered {formatDate(company.created_at)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedCompany(company)}
                      className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/10"
                      title="View company details"
                    >
                      <Eye size={17} />
                    </button>
                  </div>

                  <p className="mt-5 line-clamp-3 text-sm leading-6 text-gray-400">
                    {company.description || "No company description provided."}
                  </p>

                  <div className="mt-5 space-y-3 border-t border-white/10 pt-4">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <User size={15} className="text-[#f5c451]" />
                      <span>
                        {employer?.full_name || "Employer profile unavailable"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Globe size={15} className="text-[#f5c451]" />
                      {company.website ? (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate text-[#f5c451] hover:underline"
                        >
                          {company.website}
                        </a>
                      ) : (
                        <span>No website provided</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {selectedCompany && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111722] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {selectedCompany.name}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Company information
                  </p>
                </div>

                <button
                  onClick={() => setSelectedCompany(null)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/10"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <p className="mb-2 text-xs text-gray-500">
                    Company description
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-7 text-gray-300">
                    {selectedCompany.description ||
                      "No description provided."}
                  </p>
                </div>

                <div className="rounded-lg bg-[#0b1019] p-4">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Employer information
                  </p>

                  <p className="font-medium text-white">
                    {getEmployer(selectedCompany.employer_id)?.full_name ||
                      "Employer profile unavailable"}
                  </p>

                  <p className="mt-2 break-all text-xs text-gray-500">
                    Employer ID: {selectedCompany.employer_id}
                  </p>

                  {getEmployer(selectedCompany.employer_id)?.location && (
                    <p className="mt-2 text-sm text-gray-400">
                      {getEmployer(selectedCompany.employer_id).location}
                    </p>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-xs text-gray-500">
                    Registration date
                  </p>
                  <p className="flex items-center gap-2 text-sm text-gray-300">
                    <CalendarDays size={16} className="text-[#f5c451]" />
                    {formatDate(selectedCompany.created_at)}
                  </p>
                </div>

                {selectedCompany.website && (
                  <a
                    href={selectedCompany.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-[#f5c451] hover:underline"
                  >
                    <Globe size={16} />
                    Visit company website
                  </a>
                )}
              </div>

              <div className="mt-7 flex justify-end border-t border-white/10 pt-5">
                <button
                  onClick={() => setSelectedCompany(null)}
                  className="rounded-lg bg-[#f5c451] px-5 py-2 text-sm font-semibold text-black hover:bg-[#e8b63d]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function AdminCompaniesPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminCompaniesContent />
    </ProtectedRoute>
  );
}
