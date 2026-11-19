// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin return requests
// GET /api/admin/returns, PATCH /api/admin/returns/{id}
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { formatDate, formatPrice } from "@/lib/format";
import type { ReturnRequestDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GOLD_BTN, StatusBadge, errMsg } from "./admin-ui";
import { Skeleton } from "@/components/ui/skeleton";

type ReturnRow = ReturnRequestDTO & { order?: { orderNumber: string; fullName: string } };

function ReturnCard({
  ret,
  onChanged,
}: {
  ret: ReturnRow;
  onChanged: () => void;
}) {
  const t = useT();
  const lang = useLangValue();
  const [note, setNote] = useState(ret.adminNote ?? "");
  const [refund, setRefund] = useState(ret.refundAmount ? String(ret.refundAmount) : "");
  const [busy, setBusy] = useState(false);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    try {
      await api<{ returnRequest: ReturnRequestDTO }>(`/api/admin/returns/${ret.id}`, {
        method: "PATCH",
        body,
      });
      toast.success(lang === "bn" ? "রিটার্ন হালনাগাদ হয়েছে" : "Return updated");
      onChanged();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-sm border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px]">{ret.order?.orderNumber ?? ret.orderId}</span>
        <span className="text-sm font-medium">{ret.order?.fullName ?? "—"}</span>
        <span className="ml-auto text-[11px] text-muted-foreground">
          {formatDate(ret.createdAt, lang)}
        </span>
        <StatusBadge status={ret.status} />
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
            {t("return_reason")}
          </p>
          <p className="mt-1 text-sm">{ret.reason}</p>
        </div>
        {ret.details ? (
          <div>
            <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
              {lang === "bn" ? "বিস্তারিত" : "Details"}
            </p>
            <p className="mt-1 text-xs whitespace-pre-wrap text-muted-foreground">{ret.details}</p>
          </div>
        ) : null}
      </div>

      {ret.status === "REQUESTED" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            className={`h-9 rounded-sm ${GOLD_BTN}`}
            disabled={busy}
            onClick={() => void patch({ status: "APPROVED" })}
          >
            {lang === "bn" ? "অনুমোদন" : "Approve"}
          </Button>
          <Button
            variant="outline"
            className="h-9 rounded-sm border-destructive/50 text-destructive"
            disabled={busy}
            onClick={() => void patch({ status: "REJECTED" })}
          >
            {lang === "bn" ? "প্রত্যাখ্যান" : "Reject"}
          </Button>
        </div>
      ) : null}

      {ret.status === "APPROVED" ? (
        <div className="mt-3 space-y-2 rounded-sm border border-border bg-muted/30 p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              className="h-9 rounded-sm text-xs"
              placeholder={lang === "bn" ? "অ্যাডমিন নোট" : "Admin note"}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Input
              type="number"
              min={0}
              className="h-9 rounded-sm text-xs"
              placeholder={lang === "bn" ? "রিফান্ডের পরিমাণ (৳)" : "Refund amount (৳)"}
              value={refund}
              onChange={(e) => setRefund(e.target.value)}
            />
          </div>
          <Button
            className={`h-9 rounded-sm ${GOLD_BTN}`}
            disabled={busy}
            onClick={() =>
              void patch({
                status: "COMPLETED",
                adminNote: note || null,
                refundAmount: refund ? Number(refund) : null,
              })
            }
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {lang === "bn" ? "রিফান্ড সম্পন্ন" : "Complete refund"}
          </Button>
        </div>
      ) : null}

      {ret.status === "REJECTED" && ret.adminNote ? (
        <p className="mt-3 text-[11px] text-muted-foreground">
          {lang === "bn" ? "নোট" : "Note"}: {ret.adminNote}
        </p>
      ) : null}

      {ret.status === "COMPLETED" ? (
        <p className="mt-3 text-[11px] text-muted-foreground">
          {ret.adminNote ? `${lang === "bn" ? "নোট" : "Note"}: ${ret.adminNote} ` : ""}
          {ret.refundAmount != null
            ? `· ${lang === "bn" ? "রিফান্ড" : "Refunded"}: ${formatPrice(ret.refundAmount, lang)}`
            : ""}
        </p>
      ) : null}
    </div>
  );
}

export default function AdminReturns() {
  const t = useT();
  const lang = useLangValue();
  const [status, setStatus] = useState("all");
  const [rows, setRows] = useState<ReturnRow[] | null>(null);

  function load() {
    const params = new URLSearchParams();
    if (status !== "all") params.set("status", status);
    api<{ returns: ReturnRow[] }>(`/api/admin/returns?${params.toString()}`)
      .then((r) => setRows(r.returns))
      .catch((e) => {
        setRows([]);
        toast.error(errMsg(e));
      });
  }

  useEffect(() => {
    load();
     
  }, [status]);

  return (
    <div>
      <div className="flex items-center gap-2">
        <Select
          value={status}
          onValueChange={(v) => setStatus(v)}
        >
          <SelectTrigger className="h-10 w-44 rounded-sm" aria-label="Return status filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{lang === "bn" ? "সব স্টেটাস" : "All status"}</SelectItem>
            <SelectItem value="REQUESTED">
              {lang === "bn" ? "আবেদনকৃত" : "Requested"}
            </SelectItem>
            <SelectItem value="APPROVED">
              {lang === "bn" ? "অনুমোদিত" : "Approved"}
            </SelectItem>
            <SelectItem value="REJECTED">
              {lang === "bn" ? "প্রত্যাখ্যাত" : "Rejected"}
            </SelectItem>
            <SelectItem value="COMPLETED">
              {lang === "bn" ? "সম্পন্ন" : "Completed"}
            </SelectItem>
          </SelectContent>
        </Select>
        {rows ? (
          <span className="text-xs text-muted-foreground">
            {rows.length} {lang === "bn" ? "টি রিটার্ন" : "returns"}
          </span>
        ) : null}
      </div>

      <div className="mt-4 space-y-3">
        {!rows ? (
          <>
            <Skeleton className="h-40 rounded-sm" />
            <Skeleton className="h-40 rounded-sm" />
          </>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {lang === "bn" ? "কোনো রিটার্ন নেই" : "No return requests"}
          </p>
        ) : (
          rows.map((r) => <ReturnCard key={r.id} ret={r} onChanged={load} />)
        )}
      </div>
    </div>
  );
}
