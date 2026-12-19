"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  X,
  Send,
  Paperclip,
  Loader2,
  Plus,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

interface ConvItem {
  id: string;
  subject: string;
  status: string;
  unreadByCustomer: number;
  lastMessageAt: string;
}

interface MsgItem {
  id: string;
  senderRole: string;
  body: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  createdAt: string;
}

export function SupportChatWidget() {
  const { user, notify } = useApp();
  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState<ConvItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MsgItem[]>([]);
  const [creatingNew, setCreatingNew] = useState(false);
  const [guestEmail, setGuestEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [subject, setSubject] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachment, setAttachment] = useState<{ url: string; name: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("brixon7_chat_guest_email");
      const savedName = localStorage.getItem("brixon7_chat_guest_name");
      if (savedEmail) setGuestEmail(savedEmail);
      if (savedName) setGuestName(savedName);
    } catch {
      // ignore
    }
  }, []);

  const loadConversations = useCallback(async () => {
    if (!user && !guestEmail) return;
    const url = user
      ? "/api/chat/conversations"
      : `/api/chat/conversations?guestEmail=${encodeURIComponent(guestEmail)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setConversations(data.conversations || []);
    }
  }, [user, guestEmail]);

  const loadMessages = useCallback(
    async (convId: string) => {
      const qs = !user && guestEmail ? `?guestEmail=${encodeURIComponent(guestEmail)}` : "";
      const res = await fetch(`/api/chat/conversations/${convId}/messages${qs}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    },
    [user, guestEmail]
  );

  useEffect(() => {
    if (open) {
      loadConversations();
    }
  }, [open, loadConversations]);

  // Live SSE updates when a conversation is open
  useEffect(() => {
    if (!open || !activeConvId) return;
    loadMessages(activeConvId);

    const es = new EventSource(
      `/api/chat/stream?conversationId=${encodeURIComponent(activeConvId)}`
    );
    es.addEventListener("update", () => {
      loadMessages(activeConvId);
    });
    const timer = setInterval(() => {
      loadMessages(activeConvId);
    }, 6000);

    return () => {
      es.close();
      clearInterval(timer);
    };
  }, [open, activeConvId, loadMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const unreadTotal = conversations.reduce((s, c) => s + (c.unreadByCustomer || 0), 0);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      notify("Sign in to attach files to support messages.", "error");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("visibility", "public");
      fd.append("folder", "chat");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Upload failed", "error");
      } else {
        setAttachment({ url: data.publicUrl, name: data.fileName });
        notify("Attachment ready to send.");
      }
    } finally {
      setUploading(false);
    }
  };

  const startConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim() || "Support Inquiry",
          message: draft.trim(),
          guestName: user ? undefined : guestName.trim(),
          guestEmail: user ? undefined : guestEmail.trim(),
          attachmentUrl: attachment?.url || null,
          attachmentName: attachment?.name || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not start chat", "error");
        return;
      }
      if (!user && guestEmail) {
        localStorage.setItem("brixon7_chat_guest_email", guestEmail.trim().toLowerCase());
        localStorage.setItem("brixon7_chat_guest_name", guestName.trim());
      }
      setDraft("");
      setSubject("");
      setAttachment(null);
      setCreatingNew(false);
      await loadConversations();
      setActiveConvId(data.conversation.id);
    } finally {
      setSending(false);
    }
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/chat/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: draft.trim(),
          guestEmail: user ? undefined : guestEmail.trim(),
          attachmentUrl: attachment?.url || null,
          attachmentName: attachment?.name || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        notify(d.error || "Failed to send message", "error");
        return;
      }
      setDraft("");
      setAttachment(null);
      await loadMessages(activeConvId);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[70]">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group relative flex h-14 items-center gap-2.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 text-sm font-semibold text-white shadow-2xl shadow-violet-600/40 transition hover:scale-[1.03] hover:brightness-110"
          aria-label="Open Brixon7 Support Chat"
        >
          <MessageSquare className="h-5 w-5" />
          <span className="hidden sm:inline">Live Support</span>
          {unreadTotal > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-black">
              {unreadTotal}
            </span>
          )}
        </button>
      ) : (
        <div className="glass-panel flex h-[520px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-violet-600/20 to-blue-600/20 px-4 py-3.5">
            <div className="flex items-center gap-2">
              {(activeConvId || creatingNew) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveConvId(null);
                    setCreatingNew(false);
                  }}
                  className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <div>
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-sm font-semibold text-white">
                  Brixon7 Support
                </h3>
                <p className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Direct Admin Messaging
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close support chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          {activeConvId ? (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.map((m) => {
                  const isMine = m.senderRole === "customer";
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isMine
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
                            className="mt-1.5 inline-flex items-center gap-1 underline opacity-90"
                          >
                            <Paperclip className="h-3 w-3" />
                            {m.attachmentName || "Attachment"}
                          </a>
                        )}
                      </div>
                      <span className="mt-1 text-[10px] text-slate-500">
                        {isMine ? "You" : "Brixon7 Admin"} ·{" "}
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={sendReply}
                className="border-t border-white/10 bg-[#07080d] p-3"
              >
                {attachment && (
                  <div className="mb-2 flex items-center justify-between rounded-lg bg-violet-600/15 px-2.5 py-1 text-xs text-violet-200">
                    <span className="truncate">{attachment.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="text-violet-300 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {user && (
                    <label className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white">
                      {uploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Paperclip className="h-4 w-4" />
                      )}
                      <input
                        type="file"
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                    </label>
                  )}
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a reply..."
                    className="h-9 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:opacity-50"
                    aria-label="Send message"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </form>
            </>
          ) : creatingNew || conversations.length === 0 ? (
            <form
              onSubmit={startConversation}
              className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
            >
              <p className="text-xs text-slate-400">
                Have a question about a digital product, order, or custom build?
                Message Brixon7 directly.
              </p>
              {!user && (
                <>
                  <input
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Your Name"
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                  <input
                    required
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="Your Email Address"
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                </>
              )}
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (e.g., Product License / Custom Website)"
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
              <textarea
                required
                rows={4}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="How can I help you today?"
                className="flex-1 resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Start Support Conversation
              </button>
            </form>
          ) : (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveConvId(c.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-violet-500/40 hover:bg-white/[0.06]"
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <p className="truncate text-xs font-semibold text-white">
                        {c.subject}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        {c.status === "resolved" ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                        )}
                        <span className="capitalize">{c.status}</span>
                      </p>
                    </div>
                    {c.unreadByCustomer > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-600 px-1.5 text-[10px] font-bold text-white">
                        {c.unreadByCustomer}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="border-t border-white/10 p-3">
                <button
                  type="button"
                  onClick={() => setCreatingNew(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-600/15 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-600/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Support Conversation
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
