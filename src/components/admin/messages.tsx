// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin contact messages
// GET /api/admin/messages, PATCH /api/admin/messages/{id}, DELETE
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { MailOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { cn, formatDate } from "@/lib/format";
import type { ContactMessageDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmButton, errMsg } from "./admin-ui";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminMessages() {
  const t = useT();
  const lang = useLangValue();
  const [messages, setMessages] = useState<ContactMessageDTO[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  function load() {
    api<{ messages: ContactMessageDTO[] }>("/api/admin/messages")
      .then((r) => setMessages(r.messages))
      .catch((e) => {
        setMessages([]);
        toast.error(errMsg(e));
      });
  }

  useEffect(() => {
    load();
  }, []);

  const active = messages?.find((m) => m.id === openId) ?? null;

  async function markRead(m: ContactMessageDTO, isRead: boolean) {
    try {
      await api<{ message: ContactMessageDTO }>(`/api/admin/messages/${m.id}`, {
        method: "PATCH",
        body: { isRead },
      });
      setMessages((prev) =>
        (prev ?? []).map((x) => (x.id === m.id ? { ...x, isRead } : x))
      );
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  async function remove(m: ContactMessageDTO) {
    try {
      await api(`/api/admin/messages/${m.id}`, { method: "DELETE" });
      toast.success(lang === "bn" ? "বার্তা মুছে ফেলা হয়েছে" : "Message deleted");
      setOpenId(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  const unreadCount = (messages ?? []).filter((m) => !m.isRead).length;

  return (
    <div>
      <p className="text-xs text-muted-foreground">
        {lang === "bn" ? "কন্টাক্ট ফর্মের বার্তা" : "Contact form enquiries"}
        {messages ? ` — ${messages.length} ${lang === "bn" ? "টি" : "total"}, ${unreadCount} ${lang === "bn" ? "অপঠিত" : "unread"}` : ""}
      </p>

      <div className="lux-scroll mt-4 max-h-[560px] space-y-2 overflow-y-auto rounded-sm border border-border bg-card p-3">
        {!messages ? (
          <>
            <Skeleton className="h-16 rounded-sm" />
            <Skeleton className="h-16 rounded-sm" />
            <Skeleton className="h-16 rounded-sm" />
          </>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {lang === "bn" ? "কোনো বার্তা নেই" : "No messages"}
          </p>
        ) : (
          messages.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setOpenId(m.id);
                if (!m.isRead) void markRead(m, true);
              }}
              className={cn(
                "flex h-auto min-h-16 w-full items-start gap-3 rounded-sm border p-3 text-left transition-colors hover:border-gold",
                m.isRead ? "border-border text-muted-foreground" : "border-gold/40 bg-card"
              )}
            >
              <span
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  m.isRead ? "bg-transparent" : "bg-gold"
                )}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block truncate text-sm",
                    m.isRead ? "font-normal" : "font-medium text-foreground"
                  )}
                >
                  {m.name}
                  {m.subject ? (
                    <span className="ml-2 font-normal text-muted-foreground">— {m.subject}</span>
                  ) : null}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                  {m.message}
                </span>
              </span>
              <span className="shrink-0 text-[11px] text-muted-foreground">
                {formatDate(m.createdAt, lang)}
              </span>
            </button>
          ))
        )}
      </div>

      {/* Read dialog */}
      <Dialog open={active !== null} onOpenChange={(v) => (v ? undefined : setOpenId(null))}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto rounded-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {active?.subject ?? (lang === "bn" ? "বার্তা" : "Message")}
            </DialogTitle>
          </DialogHeader>
          {active ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-2 rounded-sm border border-border p-3 sm:grid-cols-2">
                <p>
                  <span className="text-muted-foreground">{lang === "bn" ? "প্রেরক" : "From"}: </span>
                  {active.name}
                </p>
                <p className="truncate">
                  <span className="text-muted-foreground">{t("email")}: </span>
                  <a className="text-gold-deep hover:underline" href={`mailto:${active.email}`}>
                    {active.email}
                  </a>
                </p>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  {formatDate(active.createdAt, lang)}
                </p>
              </div>
              <p className="whitespace-pre-wrap leading-relaxed">{active.message}</p>
              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button
                  variant="outline"
                  className="h-10 rounded-sm"
                  onClick={() => void markRead(active, !active.isRead)}
                >
                  <MailOpen className="size-4" />
                  {active.isRead
                    ? lang === "bn"
                      ? "অপঠিত করুন"
                      : "Mark unread"
                    : lang === "bn"
                      ? "পঠিত করুন"
                      : "Mark read"}
                </Button>
                <ConfirmButton
                  destructive
                  title={lang === "bn" ? "বার্তা মুছবেন?" : "Delete message?"}
                  description={lang === "bn" ? "এটি পুনরুদ্ধার করা যাবে না।" : "This cannot be undone."}
                  confirmLabel={t("delete")}
                  onConfirm={() => void remove(active)}
                >
                  <Button
                    variant="outline"
                    className="h-10 rounded-sm border-destructive/50 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-4" />
                    {t("delete")}
                  </Button>
                </ConfirmButton>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
