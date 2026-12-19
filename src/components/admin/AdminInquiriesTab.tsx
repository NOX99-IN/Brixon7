"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Inbox,
  RefreshCw,
  Save,
  Mail,
  Phone,
  ChevronDown,
  ChevronUp,
  StickyNote,
} from "lucide-react";
import {
  EmptyState,
  LoadingBlock,
  Pagination,
  SearchInput,
  StatusPill,
} from "./ui";
import { useApp } from "@/components/providers/AppProvider";

const STATUSES = ["new", "contacted", "in_progress", "completed", "rejected"] as const;
type InquiryStatus = (typeof STATUSES)[number];

interface ServiceInquiry {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  requiredService: string;
  projectBudget: string;
  projectDescription: string;
  status: string;
  adminNotes: string | null;
  createdAt: string;
}

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  inquiryType: string;
  subject: string;
  message: string;
  status: string;
  adminNotes: string | null;
  createdAt: string;
}

interface UnifiedInquiry {
  id: string;
  kind: "service" | "contact";
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  meta: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt: string;
}

function normalizeStatus(raw: string): InquiryStatus {
  const s = raw.toLowerCase();
  if ((STATUSES as readonly string[]).includes(s)) return s as InquiryStatus;
  if (s === "unread" || s === "archived") return s === "archived" ? "rejected" : "new";
  if (s === "read" || s === "replied") return "contacted";
  return "new";
}

const PAGE_SIZE = 8;

export function AdminInquiriesTab() {
  const { notify } = useApp();
  const [serviceRows, setServiceRows] = useState<ServiceInquiry[]>([]);
  const [contactRows, setContactRows] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [tab, setTab] = useState<"all" | "service" | "contact">("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | InquiryStatus>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "7d" | "30d">("all");
  const [page, setPage] = useState(1);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/inquiries", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load inquiries");
        return;
      }
      setServiceRows(json.serviceInquiries || []);
      setContactRows(json.contactMessages || []);
    } catch {
      setError("Network error while loading inquiries.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const unified = useMemo<UnifiedInquiry[]>(() => {
    const fromService: UnifiedInquiry[] = serviceRows.map((s) => ({
      id: s.id,
      kind: "service",
      name: s.customerName,
      email: s.email,
      phone: s.phone,
      subject: s.requiredService,
      meta: `Service inquiry · Budget: ${s.projectBudget}`,
      message: s.projectDescription,
      status: normalizeStatus(s.status),
      adminNotes: s.adminNotes || "",
      createdAt: s.createdAt,
    }));
    const fromContact: UnifiedInquiry[] = contactRows.map((c) => ({
      id: c.id,
      kind: "contact",
      name: c.name,
      email: c.email,
      phone: c.phone,
      subject: c.subject,
      meta: `Contact form · ${c.inquiryType}`,
      message: c.message,
      status: normalizeStatus(c.status),
      adminNotes: c.adminNotes || "",
      createdAt: c.createdAt,
    }));
    return [...fromService, ...fromContact].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [serviceRows, contactRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const start =
      dateFilter === "today"
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
        : dateFilter === "7d"
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)
        : dateFilter === "30d"
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)
        : null;

    return unified.filter((i) => {
      if (tab !== "all" && i.kind !== tab) return false;
      if (statusFilter !== "all" && i.status !== statusFilter) return false;
      if (start && new Date(i.createdAt) < start) return false;
      if (!q) return true;
      return [i.name, i.email, i.phone || "", i.subject, i.message]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [unified, tab, statusFilter, dateFilter, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const updateInquiry = async (
    item: UnifiedInquiry,
    payload: { status?: InquiryStatus; adminNotes?: string }
  ) => {
    setSavingId(item.id);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: item.kind === "service" ? "service_inquiry" : "contact_message",
          id: item.id,
          status: payload.status ?? item.status,
          adminNotes: payload.adminNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Update failed", "error");
        return;
      }
      notify("Inquiry updated.");
      await load();
    } finally {
      setSavingId(null);
    }
  };

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: unified.length };
    for (const s of STATUSES) map[s] = unified.filter((i) => i.status === s).length;
    return map;
  }, [unified]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Contact & Inquiry Manager
          </h2>
          <p className="text-xs text-slate-400">
            Service inquiries, business leads and contact form submissions with
            status tracking and internal notes.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "service", "contact"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t
                ? "bg-violet-600 text-white"
                : "border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white"
            }`}
          >
            {t === "all"
              ? `All (${unified.length})`
              : t === "service"
              ? `Service Inquiries (${serviceRows.length})`
              : `Contact Messages (${contactRows.length})`}
          </button>
        ))}
      </div>

      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by name, email, phone, subject or message..."
          className="lg:w-96"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
            aria-label="Filter by status"
          >
            <option value="all">All Statuses ({counts.all})</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")} ({counts[s]})
              </option>
            ))}
          </select>
          <select
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value as typeof dateFilter);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
            aria-label="Filter by date"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading inquiries..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title={unified.length === 0 ? "No inquiries received yet" : "No inquiries match your filters"}
          description={
            unified.length === 0
              ? "Submissions from the public Services inquiry form and Contact page are stored here automatically."
              : "Try clearing the search query or switching status / date filters."
          }
        />
      ) : (
        <div className="space-y-3">
          {paged.map((item) => {
            const isOpen = expandedId === item.id;
            return (
              <div key={`${item.kind}-${item.id}`} className="glass-panel rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setExpandedId(isOpen ? null : item.id);
                    setNotesDraft(item.adminNotes);
                  }}
                  className="flex w-full items-start justify-between gap-3 p-4 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-violet-500/30 bg-violet-600/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-200">
                        {item.kind === "service" ? "Service Inquiry" : "Contact"}
                      </span>
                      <StatusPill status={item.status} />
                      <span className="text-[10px] text-slate-500">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-white">
                      {item.subject}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {item.name} · {item.email} · {item.meta}
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-4 border-t border-white/10 p-4 text-xs">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Contact Details
                        </p>
                        <div className="mt-2 space-y-1.5 text-slate-300">
                          <p className="font-semibold text-white">{item.name}</p>
                          <a
                            href={`mailto:${item.email}`}
                            className="flex items-center gap-1.5 text-violet-300 hover:text-white"
                          >
                            <Mail className="h-3 w-3" /> {item.email}
                          </a>
                          {item.phone && (
                            <p className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3" /> {item.phone}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Inquiry Status
                        </p>
                        <select
                          value={item.status}
                          disabled={savingId === item.id}
                          onChange={(e) =>
                            updateInquiry(item, {
                              status: e.target.value as InquiryStatus,
                            })
                          }
                          className="mt-2 w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white disabled:opacity-60"
                          aria-label="Update inquiry status"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.replace("_", " ").toUpperCase()}
                            </option>
                          ))}
                        </select>
                        <p className="mt-2 text-[11px] text-slate-500">{item.meta}</p>
                      </div>
                    </div>

                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Message / Project Description
                      </p>
                      <p className="whitespace-pre-wrap rounded-xl border border-white/[0.08] bg-black/25 p-4 text-slate-300">
                        {item.message}
                      </p>
                    </div>

                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        <StickyNote className="h-3 w-3" /> Internal Notes (admin only)
                      </p>
                      <textarea
                        rows={3}
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        placeholder="Add follow-up notes, quoted amount, call summary..."
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => updateInquiry(item, { adminNotes: notesDraft })}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingId === item.id ? "Saving..." : "Save Internal Notes"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <Pagination
            page={safePage}
            pageCount={pageCount}
            total={filtered.length}
            onChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
