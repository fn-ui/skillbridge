
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { supabase } from "@/lib/supabase/client";
import {
  Bell,
  Check,
  CheckCheck,
  RefreshCw,
  Flag,
  Users,
  Building2,
  FileText,
  Inbox,
  ExternalLink,
} from "lucide-react";

const notificationTypes = {
  admin_flag: {
    label: "Application Flag",
    icon: Flag,
    color: "text-red-400 bg-red-500/10",
    href: "/admin/flags",
  },
  admin_new_user: {
    label: "New User",
    icon: Users,
    color: "text-blue-400 bg-blue-500/10",
    href: "/admin/users",
  },
  admin_new_company: {
    label: "New Company",
    icon: Building2,
    color: "text-purple-400 bg-purple-500/10",
    href: "/admin/companies",
  },
  application_update: {
    label: "Application Update",
    icon: FileText,
    color: "text-green-400 bg-green-500/10",
    href: "/admin/applications",
  },
};

function AdminNotificationsContent() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Unable to identify the administrator.");
      }

      const { data, error: notificationError } = await supabase
        .from("notifications")
        .select(
          "id, user_id, title, message, type, related_application_id, is_read, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (notificationError) throw notificationError;

      setNotifications(data || []);
    } catch (err) {
      console.error("Admin notifications error:", err);
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAsRead = async (notificationId) => {
    setUpdatingId(notificationId);
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);

      if (updateError) throw updateError;

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );
    } catch (err) {
      console.error("Mark notification as read error:", err);
      setError(err.message || "Unable to update notification.");
    } finally {
      setUpdatingId(null);
    }
  };

  const markAllAsRead = async () => {
    const unreadNotifications = notifications.filter(
      (notification) => !notification.is_read
    );

    if (unreadNotifications.length === 0) return;

    setMarkingAll(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const { error: updateError } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", authData.user.id)
        .eq("is_read", false);

      if (updateError) throw updateError;

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );
    } catch (err) {
      console.error("Mark all notifications as read error:", err);
      setError(err.message || "Unable to mark all notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") return !notification.is_read;
    if (filter === "read") return notification.is_read;
    return true;
  });

  const getNotificationType = (type) => {
    return (
      notificationTypes[type] || {
        label: "Platform Notification",
        icon: Bell,
        color: "text-gray-400 bg-white/5",
        href: "/admin/dashboard",
      }
    );
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-7">
        {/* Page header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">
                Notifications
              </h1>

              {unreadCount > 0 && (
                <span className="rounded-full bg-[#f5c451]/10 px-3 py-1 text-xs font-semibold text-[#f5c451]">
                  {unreadCount} unread
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-gray-400">
              Stay updated on important SkillBridge platform activities.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadNotifications}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={markAllAsRead}
              disabled={markingAll || unreadCount === 0}
              className="flex items-center gap-2 rounded-lg bg-[#f5c451] px-4 py-2 text-sm font-semibold text-[#111722] transition hover:bg-[#e7b83e] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck size={16} />
              {markingAll ? "Updating..." : "Mark all as read"}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">All Notifications</p>
              <Bell className="text-[#f5c451]" size={20} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : notifications.length}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Total notifications received
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Unread</p>
              <Inbox className="text-yellow-400" size={20} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : unreadCount}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Notifications requiring attention
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Read</p>
              <CheckCircleIcon />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white">
              {loading ? "—" : notifications.length - unreadCount}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Notifications already viewed
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: "all", label: "All" },
            { value: "unread", label: "Unread" },
            { value: "read", label: "Read" },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                filter === item.value
                  ? "bg-[#f5c451] font-semibold text-[#111722]"
                  : "border border-white/10 text-gray-400 hover:bg-white/5"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Notification list */}
        <section className="space-y-3">
          {loading ? (
            <div className="rounded-xl border border-white/10 bg-[#111722] p-10 text-center text-gray-400">
              Loading notifications...
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#111722] p-12 text-center">
              <Bell size={32} className="mx-auto text-gray-500" />
              <h3 className="mt-3 font-semibold text-white">
                No notifications found
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {filter === "unread"
                  ? "You're all caught up."
                  : "New platform activity will appear here."}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notification) => {
              const config = getNotificationType(notification.type);
              const Icon = config.icon;

              return (
                <article
                  key={notification.id}
                  className={`rounded-xl border p-5 transition ${
                    notification.is_read
                      ? "border-white/10 bg-[#111722]"
                      : "border-[#f5c451]/30 bg-[#111722]"
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${config.color}`}
                    >
                      <Icon size={21} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-white">
                          {notification.title}
                        </h3>

                        {!notification.is_read && (
                          <span className="rounded-full bg-[#f5c451]/10 px-2 py-1 text-[10px] font-semibold uppercase text-[#f5c451]">
                            New
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm leading-6 text-gray-400">
                        {notification.message}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span>{config.label}</span>
                        <span>•</span>
                        <span>
                          {new Date(
                            notification.created_at
                          ).toLocaleString()}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Link
                          href={config.href}
                          onClick={() => {
                            if (!notification.is_read) {
                              markAsRead(notification.id);
                            }
                          }}
                          className="inline-flex items-center gap-2 text-sm font-medium text-[#f5c451] hover:text-white"
                        >
                          View details
                          <ExternalLink size={14} />
                        </Link>

                        {!notification.is_read && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            disabled={updatingId === notification.id}
                            className="inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white disabled:opacity-50"
                          >
                            <Check size={15} />
                            {updatingId === notification.id
                              ? "Updating..."
                              : "Mark as read"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}

function CheckCircleIcon() {
  return <CheckCheck size={20} className="text-green-400" />;
}

export default function AdminNotificationsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminNotificationsContent />
    </ProtectedRoute>
  );
}
