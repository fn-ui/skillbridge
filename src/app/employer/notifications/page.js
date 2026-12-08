
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  FileText,
  Loader2,
  ArrowLeft,
  Inbox,
} from "lucide-react";

import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

function NotificationsContent() {
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.id) return;

    fetchNotifications();
  }, [user?.id]);

  async function fetchNotifications() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Notifications fetch error:", error);
      setError("Unable to load notifications. Please try again.");
      setNotifications([]);
    } else {
      setNotifications(data || []);
    }

    setLoading(false);
  }

  async function markAsRead(notificationId) {
    setUpdatingId(notificationId);

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Mark as read error:", error);
      setError("Could not update this notification.");
    } else {
      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );
    }

    setUpdatingId(null);
  }

  async function markAllAsRead() {
    const unreadNotifications = notifications.filter(
      (notification) => !notification.is_read
    );

    if (unreadNotifications.length === 0) return;

    setUpdatingId("all");

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (error) {
      console.error("Mark all as read error:", error);
      setError("Could not mark all notifications as read.");
    } else {
      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );
    }

    setUpdatingId(null);
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  function formatDate(date) {
    return new Date(date).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/employer/dashboard"
            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-[#f5c451]"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#f5c451]/10 p-3 text-[#f5c451]">
              <Bell size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Notifications
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Stay updated on your applications and opportunities.
              </p>
            </div>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            disabled={updatingId === "all"}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#f5c451]/30 px-4 py-3 text-sm font-semibold text-[#f5c451] transition hover:bg-[#f5c451]/10 disabled:opacity-50"
          >
            {updatingId === "all" ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCheck size={17} />
            )}
            Mark all as read
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Total notifications</p>
            <Inbox className="text-[#f5c451]" size={20} />
          </div>
          <p className="mt-3 text-3xl font-bold">{notifications.length}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">Unread notifications</p>
            <Bell className="text-[#f5c451]" size={20} />
          </div>
          <p className="mt-3 text-3xl font-bold">{unreadCount}</p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
          <button
            onClick={fetchNotifications}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Notifications list */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">
        <div className="border-b border-white/10 px-5 py-5 sm:px-6">
          <h2 className="font-semibold">Recent activity</h2>
          <p className="mt-1 text-sm text-gray-400">
            Updates related to your SkillBridge account.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="mb-3 animate-spin text-[#f5c451]" size={30} />
            <p className="text-sm text-gray-400">
              Loading your notifications...
            </p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="mb-4 rounded-full bg-white/5 p-5">
              <Bell size={30} className="text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold">You're all caught up!</h3>
            <p className="mt-2 max-w-sm text-sm text-gray-400">
              You don't have any notifications yet. We'll let you know when
              there are updates to your applications.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`flex flex-col gap-4 px-5 py-5 transition hover:bg-white/[0.02] sm:flex-row sm:items-start sm:px-6 ${
                  !notification.is_read ? "bg-[#f5c451]/[0.035]" : ""
                }`}
              >
                <div
                  className={`shrink-0 rounded-xl p-3 ${
                    notification.is_read
                      ? "bg-white/5 text-gray-400"
                      : "bg-[#f5c451]/10 text-[#f5c451]"
                  }`}
                >
                  <FileText size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">
                      {notification.title}
                    </h3>

                    {!notification.is_read && (
                      <span className="rounded-full bg-[#f5c451]/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#f5c451]">
                        New
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    {notification.message}
                  </p>

                  <p className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                    <Clock size={13} />
                    {formatDate(notification.created_at)}
                  </p>
                </div>

                {!notification.is_read && (
                  <button
                    onClick={() => markAsRead(notification.id)}
                    disabled={updatingId === notification.id}
                    className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-gray-300 transition hover:border-[#f5c451]/40 hover:text-[#f5c451] disabled:opacity-50"
                  >
                    {updatingId === notification.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Check size={14} />
                    )}
                    Mark as read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function EmployerNotificationsPage() {
  return (
    <ProtectedRoute allowedRoles={["employer"]}>
      <DashboardLayout role="employer">
        <NotificationsContent />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
