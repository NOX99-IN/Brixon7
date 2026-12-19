"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Send, CheckCircle2, Loader2, Paperclip, Search, MessageSquare, Mail } from "lucide-react";
import { EmptyState } from "./ui";
import { useApp } from "@/components/providers/AppProvider";

interface AdminConv {
  id: string;
  subject: string;
  status: string;
  unreadByAdmin: number;
  customerName: string;
  customerEmail: string;
  lastMessageAt: string;
  guestName: string | null;
  guestEmail: string | null;
}

interface ChatMessage {
  id: string;
  senderRole: string;
  body: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  createdAt: string;
}

export function AdminChatTab() {
  const { notify } = useApp();
  const [convs, setConvs] = useState<AdminConv[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">("all");

  const loadConvs = useCallback(async () => {
    const res = await fetch("/api/chat/conversations?scope=admin", {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setConvs(data.conversations || []);
    }
  }, []);

  const loadMessages = useCallback(async (id: string) => {
    const res = await fetch(
      `/api/chat/conversations/${id}/messages?scope=admin`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  }, []);

  useEffect(() => {
    loadConvs();
    // Real-time inbox updates via SSE stream (auto-reconnects)
    const es = new EventSource("/api/chat/stream?scope=admin");
    es.addEventListener("inbox_update", () => {
      loadConvs();
    });
    const timer = setInterval(loadConvs, 8000);
    return () => {
      es.close();
      clearInterval(timer);
    };
  }, [loadConvs]);

  useEffect(() => {
    if (!activeId) return;
    loadMessages(activeId);
    const es = new EventSource(
      `/api/chat/stream?conversationId=${encodeURIComponent(activeId)}`
    );
    es.addEventListener("update", () => {
      loadMessages(activeId);
      loadConvs();
    });
    const timer = setInterval(() => loadMessages(activeId), 7000);
    return () => {
      es.close();
      clearInterval(timer);
    };
  }, [activeId, loadMessages, loadConvs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return convs.filter((c) => {
      if (statusFilter === "open" && c.status === "resolved") return false;
      if (statusFilter === "resolved" && c.status !== "resolved") return false;
      if (!q) return true;
      return [c.customerName, c.customerEmail, c.subject]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [convs, search, statusFilter]);

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/chat/conversations/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim(), asAdmin: true }),
      });
      if (res.ok) {
        setDraft("");
        await loadMessages(activeId);
        await loadConvs();
      } else {
        notify("Message could not be sent.", "error");
      }
    } finally {
      setSending(false);
    }
  };

  const updateStatus = async (status: "open" | "resolved") => {
    if (!activeId) return;
    const res = await fetch(`/api/chat/conversations/${activeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Conversation marked as ${status}.`);
      await loadConvs();
    }
  };

  const activeConv = convs.find((c) => c.id === activeId) || null;
  const unreadTotal = convs.reduce((sum, c) => sum + (c.unreadByAdmin || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Customer Support Inbox{" "}
            {unreadTotal > 0 && (
              <span className="ml-1 rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-bold text-white">
                {unreadTotal} unread
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-400">
            Unified live support inbox with real-time updates. Customers reach
            you from the floating chat widget and their dashboard.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Conversation List */}
        <div className="glass-panel rounded-2xl p-4 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="mt-3 flex gap-1.5">
            {(["all", "open", "resolved"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                  statusFilter === s
                    ? "bg-violet-600 text-white"
                    : "border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">
                No conversations match.
              </p>
            ) : (
              filtered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`flex w-full items-start justify-between rounded-xl border p-3 text-left transition ${
                    activeId === c.id
                      ? "border-violet-500/50 bg-violet-600/15"
                      : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="truncate text-xs font-semibold text-white">
                      {c.customerName}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">{c.subject}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize ${
                          c.status === "resolved"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-white/[0.06] text-slate-300"
                        }`}
                      >
                        {c.status}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(c.lastMessageAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  {c.unreadByAdmin > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-600 px-1.5 text-[10px] font-bold text-white">
                      {c.unreadByAdmin}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Thread + Customer Panel */}
        <div className="glass-panel flex min-h-[520px] flex-col rounded-2xl p-5 lg:col-span-8">
          {activeConv ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {activeConv.subject}
                  </h3>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <Mail className="h-3 w-3" />
                    {activeConv.customerName} ({activeConv.customerEmail})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {activeConv.status !== "resolved" ? (
                    <button
                      type="button"
                      onClick={() => updateStatus("resolved")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Resolved
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => updateStatus("open")}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>

              {/* Customer Info Panel */}
              <div className="mt-3 grid gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-[11px] text-slate-400 sm:grid-cols-3">
                <p>
                  <span className="text-slate-500">Customer:</span>{" "}
                  <span className="text-slate-200">{activeConv.customerName}</span>
                </p>
                <p className="truncate">
                  <span className="text-slate-500">Email:</span>{" "}
                  <span className="text-slate-200">{activeConv.customerEmail || "—"}</span>
                </p>
                <p>
                  <span className="text-slate-500">Last activity:</span>{" "}
                  <span className="text-slate-200">
                    {new Date(activeConv.lastMessageAt).toLocaleString()}
                  </span>
                </p>
              </div>

              <div className="mt-4 flex-1 space-y-3 overflow-y-auto py-2">
                {messages.map((m) => {
                  const isAdmin = m.senderRole === "admin";
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdmin ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                          isAdmin
                            ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                            : "border border-white/10 bg-white/[0.06] text-slate-200"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        {m.attachmentUrl && (
                          <a
                            href={m.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 underline"
                          >
                            <Paperclip className="h-3 w-3" />
                            {m.attachmentName || "Attachment"}
                          </a>
                        )}
                      </div>
                      <span className="mt-1 text-[10px] text-slate-500">
                        {isAdmin ? "You (Admin)" : activeConv.customerName} ·{" "}
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={sendReply} className="flex gap-2 border-t border-white/10 pt-3">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type an admin reply..."
                  className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {sending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Reply
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <MessageSquare className="h-8 w-8 text-slate-600" />
              <p className="mt-3 text-sm font-medium text-white">
                Select a conversation
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Choose a support thread on the left to view message history and
                reply to the customer.
              </p>
            </div>
          )}
        </div>
      </div>

      {convs.length === 0 && !activeConv && (
        <EmptyState
          title="No support conversations yet"
          description="When customers send messages from the floating live chat widget, their conversations arrive here with real-time unread indicators."
        />
      )}
    </div>
  );
}
