
"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/lib/supabase/client";
import {
  Flag,
  RefreshCw,
  Clock,
  CheckCircle2,
  Search,
  AlertTriangle,
} from "lucide-react";

function AdminFlagsContent() {
  const [flags, setFlags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [adminNoteInputs, setAdminNoteInputs] = useState({});
  const [savingNoteId, setSavingNoteId] = useState(null);

  const loadFlags = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // 1. Fetch all application flags
      const { data: flagData, error: flagError } = await supabase
        .from("application_flags")
        .select("id, application_id, employer_id, reason, description, status, admin_note, reviewed_by, created_at, updated_at")
        .order("created_at", { ascending: false });

      if (flagError) throw flagError;

      if (!flagData || flagData.length === 0) {
        setFlags([]);
        return;
      }

      // 2. Fetch the related applications
      const applicationIds = [
        ...new Set(flagData.map((flag) => flag.application_id)),
      ];

      const { data: applications, error: applicationError } =
        await supabase
          .from("applications")
          .select("id, student_id, opportunity_id, status, applied_at")
          .in("id", applicationIds);

      if (applicationError) throw applicationError;

      // 3. Fetch the related opportunities
      const opportunityIds = [
        ...new Set(
          (applications || []).map((application) => application.opportunity_id)
        ),
      ];

      let opportunities = [];

      if (opportunityIds.length > 0) {
        const { data, error: opportunityError } = await supabase
          .from("opportunities")
          .select("id, title, company_id")
          .in("id", opportunityIds);

        if (opportunityError) throw opportunityError;
        opportunities = data || [];
      }

      
      
         // 4. Fetch student and administrator profiles
          const studentIds = [
            ...new Set(
              (applications || []).map((application) => application.student_id)
            ),
          ];

          const reviewerIds = [
            ...new Set(
              flagData
                .map((flag) => flag.reviewed_by)
                .filter(Boolean)
            ),
          ];

          const profileIds = [...new Set([...studentIds, ...reviewerIds])];

          let profiles = [];

          if (profileIds.length > 0) {
            const { data, error: profileError } = await supabase
              .from("profiles")
              .select("user_id, full_name, location")
              .in("user_id", profileIds);

            if (profileError) throw profileError;
            profiles = data || [];
          }


      // 5. Combine the information
      const combinedFlags = flagData.map((flag) => {
        const application = (applications || []).find(
          (item) => item.id === flag.application_id
        );

        const opportunity = opportunities.find(
          (item) => item.id === application?.opportunity_id
        );

        const student = profiles.find(
          (item) => item.user_id === application?.student_id
        );

        const reviewer = profiles.find(
          (item) => item.user_id === flag.reviewed_by
        );

        return {
          ...flag,
          application,
          opportunity,
          student,
          reviewer,
        };
      });

      setFlags(combinedFlags);
    } catch (err) {
      console.error("Admin flags error:", err);
      setError(err.message || "Unable to load application flags.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFlags();
  }, []);


const updateFlagStatus = async (flagId, newStatus) => {
  setUpdatingId(flagId);
  setError("");
  setSuccess("");

  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;

    const adminId = authData.user?.id;

    if (!adminId) {
      throw new Error("Unable to identify the administrator.");
    }

    const updateData = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };

    if (newStatus === "reviewed" || newStatus === "resolved") {
      updateData.reviewed_by = adminId;
    }

    const { error: updateError } = await supabase
      .from("application_flags")
      .update(updateData)
      .eq("id", flagId);

    if (updateError) throw updateError;

    setFlags((current) =>
  current.map((flag) =>
    flag.id === flagId
      ? {
          ...flag,
          ...updateData,
        }
      : flag
  )
);

    // Record the action in the audit logs
    const { error: auditError } = await supabase
      .from("admin_audit_logs")
      .insert({
        admin_id: adminId,
        action: `flag_${newStatus}`,
        target_type: "application_flag",
        target_id: String(flagId),
        description: `Administrator changed application flag #${flagId} from ${flags.find((flag) => flag.id === flagId)?.status || "unknown"} to ${newStatus}.`,
      });

    if (auditError) {
      console.error("Audit log error:", auditError);

      setSuccess(
        "Flag status updated, but the audit log could not be saved."
      );
    } else {
      setSuccess("Flag status updated and audit log recorded successfully.");
    }
      } catch (err) {
        console.error("Flag update error:", err);
        setError(err.message || "Unable to update flag status.");
      } finally {
        setUpdatingId(null);
      }
    };


  const saveAdminNote = async (flagId) => {
  const note = (adminNoteInputs[flagId] || "").trim();

  if (!note) {
    setError("Please enter an administrator review note.");
    return;
  }

  setSavingNoteId(flagId);
  setError("");
  setSuccess("");

  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;

    const adminId = authData.user?.id;

    if (!adminId) {
      throw new Error("Unable to identify the administrator.");
    }

    const { error: updateError } = await supabase
      .from("application_flags")
      .update({
        admin_note: note,
        reviewed_by: adminId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", flagId);

    if (updateError) throw updateError;

    setFlags((current) =>
      current.map((flag) =>
        flag.id === flagId
          ? {
              ...flag,
              admin_note: note,
              reviewed_by: adminId,
            }
          : flag
      )
    );

    setSuccess("Administrator review note saved successfully.");
  } catch (err) {
    console.error("Saving administrator note failed:", err);
    setError(err.message || "Unable to save administrator note.");
  } finally {
    setSavingNoteId(null);
  }
};

  const filteredFlags = flags.filter((flag) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (flag.student?.full_name || "").toLowerCase().includes(searchText) ||
      (flag.opportunity?.title || "").toLowerCase().includes(searchText) ||
      (flag.reason || "").toLowerCase().includes(searchText) ||
      (flag.description || "").toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "all" || flag.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingCount = flags.filter(
    (flag) => flag.status === "pending"
  ).length;

  const reviewedCount = flags.filter(
    (flag) => flag.status === "reviewed"
  ).length;

  const resolvedCount = flags.filter(
    (flag) => flag.status === "resolved"
  ).length;

  const statusStyles = {
    pending: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    reviewed: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    resolved: "bg-green-500/10 text-green-400 border-green-500/20",
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Application Flag Review
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Review concerns reported by employers about student applications.
            </p>
          </div>

          <button
            onClick={loadFlags}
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

        {/* Error and success messages */}
        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
            {success}
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Pending</p>
              <Clock className="text-yellow-400" size={20} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : pendingCount}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Awaiting administrator review
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Reviewed</p>
              <AlertTriangle className="text-blue-400" size={20} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : reviewedCount}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Flags examined by administrators
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Resolved</p>
              <CheckCircle2 className="text-green-400" size={20} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : resolvedCount}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Flags marked as resolved
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, opportunity or reason..."
              className="w-full rounded-lg border border-white/10 bg-[#111722] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-[#f5c451]/50"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {/* Flags list */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Flag size={19} className="text-[#f5c451]" />
            <h2 className="font-semibold text-white">
              Reported Applications
            </h2>
            <span className="text-xs text-gray-500">
              ({filteredFlags.length})
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl border border-white/10 bg-[#111722] p-10 text-center text-gray-400">
              Loading application flags...
            </div>
          ) : filteredFlags.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#111722] p-10 text-center">
              <Flag size={30} className="mx-auto text-gray-500" />
              <p className="mt-3 font-medium text-white">
                No application flags found
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Reported application concerns will appear here.
              </p>
            </div>
          ) : (
            filteredFlags.map((flag) => (
              <article
                key={flag.id}
                className="rounded-xl border border-white/10 bg-[#111722] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-white">
                        {flag.reason}
                      </h3>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs capitalize ${
                          statusStyles[flag.status] || ""
                        }`}
                      >
                        {flag.status}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-gray-400">
                      Student:{" "}
                      <span className="text-white">
                        {flag.student?.full_name || "Profile unavailable"}
                      </span>
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      Opportunity:{" "}
                      <span className="text-white">
                        {flag.opportunity?.title || "Unavailable"}
                      </span>
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Reported on{" "}
                      {new Date(flag.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="min-w-[170px]">
                    <label className="mb-2 block text-xs text-gray-400">
                      Update review status
                    </label>

                    <select
                      value={flag.status}
                      disabled={updatingId === flag.id}
                      onChange={(e) =>
                        updateFlagStatus(flag.id, e.target.value)
                      }
                      className="w-full rounded-lg border border-white/10 bg-[#0b1019] px-3 py-2 text-sm text-white outline-none focus:border-[#f5c451]/50 disabled:opacity-50"
                    >
                      <option value="pending">Pending</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                </div>

                {flag.description && (
                  <div className="mt-4 rounded-lg bg-[#0b1019] p-4">
                    <p className="text-xs font-medium text-gray-400">
                      Employer's explanation
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-300">
                      {flag.description}
                    </p>
                  </div>
                )}

                <div className="mt-4 border-t border-white/10 pt-3">
                  <p className="text-xs text-gray-500">
                    Application status:{" "}
                    <span className="capitalize text-gray-300">
                      {flag.application?.status || "Unavailable"}
                    </span>

                  </p>
                </div>

                <div className="mt-3 rounded-lg bg-[#0b1019] p-3">
              <p className="text-xs font-medium text-gray-400">
                Review Information
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-gray-300">
                  Reviewed by:{" "}
                  <span className="font-medium text-white">
                    {flag.reviewer?.full_name || "Not reviewed yet"}
                  </span>
                </p>

                <span className="text-xs text-gray-500">
                  {flag.reviewed_by
                    ? "Administrator recorded"
                    : "Awaiting review"}
                </span>
              </div>

              {flag.reviewed_by && (
                <p className="mt-2 text-xs text-gray-500">
                  Review date: {new Date(flag.updated_at || flag.created_at).toLocaleString()}
                </p>
              )}
            </div>
                <div className="mt-5 border-t border-white/10 pt-5">
                
                <h4 className="mb-2 text-sm font-semibold text-white">
                  Administrator Review Notes
                </h4>

                <textarea
                  value={
                    adminNoteInputs[flag.id] !== undefined
                      ? adminNoteInputs[flag.id]
                      : flag.admin_note || ""
                  }
                  onChange={(e) =>
                    setAdminNoteInputs((current) => ({
                      ...current,
                      [flag.id]: e.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="Record your investigation findings..."
                  className="w-full rounded-lg border border-white/10 bg-[#0b1019] p-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#f5c451]/50"
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-gray-500">
                    {flag.admin_note
                      ? "A review note has been saved."
                      : "No administrator review note yet."}
                  </p>

                  <button
                    onClick={() => saveAdminNote(flag.id)}
                    disabled={savingNoteId === flag.id}
                    className="rounded-lg bg-[#f5c451] px-4 py-2 text-sm font-semibold text-[#111722] transition hover:bg-[#e7b83e] disabled:opacity-50"
                  >
                    {savingNoteId === flag.id ? "Saving..." : "Save Review Note"}
                  </button>
                </div>

                {flag.admin_note && (
                  <div className="mt-3 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
                    <p className="text-xs font-medium text-green-400">
                      Saved Administrator Note
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">
                      {flag.admin_note}
                    </p>
                  </div>
                )}
              </div>
              </article>
            ))
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}

export default function AdminFlagsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminFlagsContent />
    </ProtectedRoute>
  );
}
