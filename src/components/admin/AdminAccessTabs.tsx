"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  Loader2,
  KeyRound,
  Monitor,
  History,
  RefreshCw,
  LogOut,
} from "lucide-react";
import { EmptyState, LoadingBlock, StatusPill } from "./ui";
import { useApp } from "@/components/providers/AppProvider";
import { ADMIN_ROLES, ROLE_META, type AdminRole } from "@/lib/rbac";

/* ------------------------------------------------------------------ */
/* TEAM & ROLES (Super Admin only)                                     */
/* ------------------------------------------------------------------ */

interface TeamAdmin {
  id: string;
  userId: string;
  adminRole: string;
  isActive: boolean;
  createdAt: string;
  fullName: string;
  email: string;
}

interface LoginLog {
  id: string;
  userId: string | null;
  email: string;
  status: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export function AdminTeamTab() {
  const { user, notify } = useApp();
  const [admins, setAdmins] = useState<TeamAdmin[]>([]);
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("manager");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/team", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Forbidden");
        return;
      }
      setAdmins(json.admins || []);
      setLogs(json.loginLogs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const assignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, adminRole: role }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Could not assign role", "error");
        return;
      }
      notify(json.message || "Role assigned.");
      setEmail("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (admin: TeamAdmin, adminRole: AdminRole) => {
    const res = await fetch("/api/admin/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: admin.id, adminRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Could not update role", "error");
      return;
    }
    notify("Administrator role updated.");
    await load();
  };

  const toggleActive = async (admin: TeamAdmin) => {
    const res = await fetch("/api/admin/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: admin.id, isActive: !admin.isActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Could not update access", "error");
      return;
    }
    notify(admin.isActive ? "Administrator access paused." : "Administrator reactivated.");
    await load();
  };

  const revoke = async (admin: TeamAdmin) => {
    if (
      !confirm(
        `Revoke administrator access for ${admin.email}? Their account will return to a standard customer account.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/team?id=${encodeURIComponent(admin.id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Could not revoke access", "error");
      return;
    }
    notify(json.message || "Administrator access revoked.");
    await load();
  };

  if (loading) return <LoadingBlock label="Loading administrators..." />;
  if (error) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-5 w-5" />}
        title="Super Admin access required"
        description="Only the Super Admin can create, modify or revoke administrator roles."
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
          Team & Access Control
        </h2>
        <p className="text-xs text-slate-400">
          Only the Super Admin can assign or revoke administrator roles. Public
          registration can never create an admin account.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {ADMIN_ROLES.map((r) => (
          <div key={r} className="glass-panel rounded-2xl p-4">
            <span
              className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${ROLE_META[r].badge}`}
            >
              {ROLE_META[r].label}
            </span>
            <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
              {ROLE_META[r].description}
            </p>
          </div>
        ))}
      </div>

      <form onSubmit={assignRole} className="glass-panel rounded-2xl p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <UserPlus className="h-4 w-4 text-violet-400" />
          Assign Administrator Role
        </h3>
        <p className="mt-1 text-[11px] text-slate-500">
          The user must already have a registered account. Enter their email and
          choose the role.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@email.com"
            className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none sm:col-span-2"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2.5 text-xs text-white"
            aria-label="Administrator role"
          >
            <option value="manager">Manager</option>
            <option value="support_admin">Support Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Assign Role
        </button>
      </form>

      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 px-5 py-4">
          <h3 className="text-sm font-semibold text-white">
            Platform Administrators ({admins.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Administrator</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Since</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {admins.map((a) => {
                const isSelf = a.userId === user?.id;
                const roleKey = (
                  ADMIN_ROLES.includes(a.adminRole as AdminRole)
                    ? a.adminRole
                    : "manager"
                ) as AdminRole;
                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">
                        {a.fullName}
                        {isSelf && (
                          <span className="ml-2 rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-500">{a.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={roleKey}
                        onChange={(e) =>
                          changeRole(a, e.target.value as AdminRole)
                        }
                        className="rounded-lg border border-white/10 bg-[#0d0e16] px-2.5 py-1.5 text-[11px] text-white"
                        aria-label={`Role for ${a.email}`}
                      >
                        {ADMIN_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={a.isActive ? "active" : "inactive"} />
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleActive(a)}
                          className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
                        >
                          {a.isActive ? "Pause Access" : "Reactivate"}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => revoke(a)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[11px] text-red-300 hover:bg-red-500/15 disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" /> Revoke
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <History className="h-4 w-4 text-violet-400" />
          Recent Admin & Account Login Activity
        </h3>
        <div className="mt-4 max-h-80 space-y-2 overflow-y-auto text-[11px]">
          {logs.length === 0 ? (
            <p className="py-4 text-center text-slate-500">No login activity recorded yet.</p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2"
              >
                <span className="font-mono text-slate-200">{log.email}</span>
                <span
                  className={`font-semibold uppercase ${
                    log.status === "success"
                      ? "text-emerald-300"
                      : log.status === "failed"
                      ? "text-red-300"
                      : "text-slate-400"
                  }`}
                >
                  {log.status}
                </span>
                <span className="text-slate-500">{log.ipAddress || "—"}</span>
                <span className="text-slate-500">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MY SECURITY (Available to every administrator)                      */
/* ------------------------------------------------------------------ */

interface SessionRow {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export function AdminSecurityTab() {
  const { notify, logout } = useApp();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/security", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setSessions(json.sessions || []);
        setLogs(json.loginLogs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/security", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Password change failed", "error");
        return;
      }
      notify(json.message || "Password updated.");
      setCurrentPassword("");
      setNewPassword("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const revokeSession = async (session: SessionRow) => {
    if (!confirm("Sign out this session? The device will need to log in again.")) return;
    const res = await fetch("/api/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_session", sessionId: session.id }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Could not revoke session", "error");
      return;
    }
    notify("Session revoked.");
    await load();
  };

  const revokeOthers = async () => {
    if (!confirm("Sign out every other active session for your admin account?")) return;
    const res = await fetch("/api/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_others" }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Action failed", "error");
      return;
    }
    notify(json.message || "Other sessions revoked.");
    await load();
  };

  if (loading) return <LoadingBlock label="Loading your security settings..." />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
          Admin Profile & Security
        </h2>
        <p className="text-xs text-slate-400">
          Manage your administrator password, inspect active sessions and review
          your login history.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={changePassword} className="glass-panel space-y-4 rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <KeyRound className="h-4 w-4 text-violet-400" />
            Change Admin Password
          </h3>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Current Password</label>
            <input
              required
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              New Password (min 8 characters)
            </label>
            <input
              required
              minLength={8}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Update Password
          </button>
          <p className="text-[11px] text-slate-500">
            Password changes sign out every other active session for your account.
          </p>
        </form>

        <div className="glass-panel space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Monitor className="h-4 w-4 text-blue-400" />
              Active Sessions ({sessions.length})
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={load}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-300 hover:text-white"
              >
                <RefreshCw className="h-3 w-3" /> Refresh
              </button>
              <button
                type="button"
                onClick={revokeOthers}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-300 hover:text-white"
              >
                <LogOut className="h-3 w-3" /> Sign out others
              </button>
            </div>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto text-[11px]">
            {sessions.length === 0 ? (
              <p className="py-4 text-center text-slate-500">No active sessions found.</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`rounded-xl border px-3.5 py-2.5 ${
                    s.isCurrent
                      ? "border-emerald-500/35 bg-emerald-500/10"
                      : "border-white/[0.08] bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200">
                      {s.isCurrent ? "Current session (this device)" : s.ipAddress || "Unknown IP"}
                    </span>
                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={() => revokeSession(s)}
                        className="rounded border border-red-500/30 px-2 py-0.5 text-[10px] text-red-300 hover:bg-red-500/15"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                  <p className="mt-1 truncate text-slate-500">
                    {s.userAgent || "Unknown device"} · started{" "}
                    {new Date(s.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <History className="h-4 w-4 text-violet-400" />
          My Login History
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-[11px]">
            <thead className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="pb-2.5 pr-4">Timestamp</th>
                <th className="pb-2.5 pr-4">Status</th>
                <th className="pb-2.5 pr-4">IP Address</th>
                <th className="pb-2.5">Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-5 text-center text-slate-500">
                    No login activity recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 text-slate-300">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusPill status={log.status === "failed" ? "failed" : log.status === "logout" ? "pending" : "active"} />
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-400">
                      {log.ipAddress || "—"}
                    </td>
                    <td className="max-w-[240px] truncate py-2.5 text-slate-500">
                      {log.userAgent || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">Session Hygiene</h3>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            Done on this device? End your administrator session immediately.
          </p>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20"
          >
            Sign Out Now
          </button>
        </div>
      </div>
    </div>
  );
}
