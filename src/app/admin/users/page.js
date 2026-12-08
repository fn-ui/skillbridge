
"use client";

import { useEffect, useMemo, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/lib/supabase/client";
import {
  Users,
  GraduationCap,
  BriefcaseBusiness,
  Search,
  RefreshCw,
  Eye,
  X,
  MapPin,
  CalendarDays,
  User,
  ShieldCheck,
} from "lucide-react";

function AdminUsersContent() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select(
          "id, user_id, full_name, role, location, bio, created_at"
        )
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setUsers(data || []);
    } catch (err) {
      console.error("User management error:", err);
      setError(err.message || "Unable to load registered users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const students = users.filter((user) => user.role === "student");
  const employers = users.filter((user) => user.role === "employer");
  const admins = users.filter((user) => user.role === "admin");

  const filteredUsers = useMemo(() => {
    const query = search.toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        user.full_name?.toLowerCase().includes(query) ||
        user.user_id?.toLowerCase().includes(query) ||
        user.location?.toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-KE", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const roleStyle = (role) => {
    switch (role) {
      case "student":
        return "bg-blue-500/10 text-blue-400";
      case "employer":
        return "bg-purple-500/10 text-purple-400";
      case "admin":
        return "bg-[#f5c451]/10 text-[#f5c451]";
      default:
        return "bg-gray-500/10 text-gray-400";
    }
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
              User Management
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              View and monitor registered SkillBridge accounts.
            </p>
          </div>

          <button
            onClick={fetchUsers}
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
              Check that the administrator has permission to view all
              profiles in Supabase.
            </p>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Total Users</p>
              <Users className="text-[#f5c451]" />
            </div>
            <h2 className="mt-4 text-3xl font-bold text-white">
              {users.length}
            </h2>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Students</p>
              <GraduationCap className="text-blue-400" />
            </div>
            <h2 className="mt-4 text-3xl font-bold text-white">
              {students.length}
            </h2>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Employers</p>
              <BriefcaseBusiness className="text-purple-400" />
            </div>
            <h2 className="mt-4 text-3xl font-bold text-white">
              {employers.length}
            </h2>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Administrators</p>
              <ShieldCheck className="text-[#f5c451]" />
            </div>
            <h2 className="mt-4 text-3xl font-bold text-white">
              {admins.length}
            </h2>
          </div>
        </div>

        {/* Search and filters */}
        <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, location or user ID..."
                className="w-full rounded-lg border border-white/10 bg-[#0b1019] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-[#f5c451]"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-lg border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-gray-300 outline-none"
            >
              <option value="all">All roles</option>
              <option value="student">Students</option>
              <option value="employer">Employers</option>
              <option value="admin">Administrators</option>
            </select>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Showing {filteredUsers.length} of {users.length} registered users
          </p>
        </div>

        {/* Users table */}
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111722]">
          {filteredUsers.length === 0 ? (
            <div className="p-12 text-center">
              <Users size={36} className="mx-auto mb-3 text-gray-600" />
              <h3 className="font-semibold text-white">
                No users found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Try changing your search or role filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead className="border-b border-white/10 bg-white/[0.02]">
                  <tr className="text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-5 py-4">User</th>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Date Registered</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5c451]/10">
                            <User
                              size={18}
                              className="text-[#f5c451]"
                            />
                          </div>

                          <div>
                            <p className="font-medium text-white">
                              {user.full_name || "Unnamed user"}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {user.user_id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs capitalize ${roleStyle(
                            user.role
                          )}`}
                        >
                          {user.role || "Unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-400">
                        {user.location || "Not provided"}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-400">
                        {formatDate(user.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => setSelectedUser(user)}
                          className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/10"
                        >
                          <Eye size={15} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* User details modal */}
        {selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111722] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {selectedUser.full_name || "User Details"}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Account information
                  </p>
                </div>

                <button
                  onClick={() => setSelectedUser(null)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/10"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-6 space-y-5">
                <div className="flex items-center gap-3 rounded-lg bg-[#0b1019] p-4">
                  <User className="text-[#f5c451]" />
                  <div>
                    <p className="text-xs text-gray-500">Full name</p>
                    <p className="font-medium text-white">
                      {selectedUser.full_name || "Not provided"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs text-gray-500">Account role</p>
                  <span
                    className={`rounded-full px-3 py-1 text-xs capitalize ${roleStyle(
                      selectedUser.role
                    )}`}
                  >
                    {selectedUser.role || "Unknown"}
                  </span>
                </div>

                <div>
                  <p className="mb-2 text-xs text-gray-500">User ID</p>
                  <p className="break-all text-sm text-gray-300">
                    {selectedUser.user_id}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-gray-500">Location</p>
                  <p className="flex items-center gap-2 text-sm text-gray-300">
                    <MapPin size={16} className="text-[#f5c451]" />
                    {selectedUser.location || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-gray-500">Registration date</p>
                  <p className="flex items-center gap-2 text-sm text-gray-300">
                    <CalendarDays size={16} className="text-[#f5c451]" />
                    {formatDate(selectedUser.created_at)}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-gray-500">Biography</p>
                  <p className="whitespace-pre-wrap text-sm leading-7 text-gray-400">
                    {selectedUser.bio || "No biography provided."}
                  </p>
                </div>
              </div>

              <div className="mt-7 flex justify-end border-t border-white/10 pt-5">
                <button
                  onClick={() => setSelectedUser(null)}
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

export default function AdminUsersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminUsersContent />
    </ProtectedRoute>
  );
}
