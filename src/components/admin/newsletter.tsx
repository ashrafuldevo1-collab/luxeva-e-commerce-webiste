// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin newsletter subscribers
// GET /api/admin/newsletter
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { formatDate, formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { TableSkeleton, Td, Th, errMsg } from "./admin-ui";

interface Subscriber {
  id: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminNewsletter() {
  const t = useT();
  const lang = useLangValue();
  const [subs, setSubs] = useState<Subscriber[] | null>(null);

  useEffect(() => {
    api<{ subscribers: Subscriber[] }>("/api/admin/newsletter")
      .then((r) => setSubs(r.subscribers))
      .catch((e) => {
        setSubs([]);
        toast.error(errMsg(e));
      });
  }, []);

  function exportCsv() {
    if (!subs || subs.length === 0) return;
    const lines = ["email,status,subscribedAt", ...subs.map((s) => `${s.email},${s.isActive ? "active" : "inactive"},${s.createdAt}`)];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "luxeva-newsletter.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(lang === "bn" ? "CSV ডাউনলোড হয়েছে" : "CSV exported");
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {subs
            ? `${formatNumber(subs.length, lang)} ${lang === "bn" ? "জন সাবস্ক্রাইবার" : "subscribers"}`
            : ""}
        </p>
        <Button
          variant="outline"
          className="h-10 rounded-sm"
          onClick={exportCsv}
          disabled={!subs || subs.length === 0}
        >
          <Download className="size-4" />
          {lang === "bn" ? "CSV এক্সপোর্ট" : "Export CSV"}
        </Button>
      </div>

      <div className="lux-scroll mt-4 max-h-[560px] overflow-y-auto rounded-sm border border-border bg-card">
        {!subs ? (
          <TableSkeleton rows={6} />
        ) : (
          <Table className="min-w-[480px]">
            <TableHeader className="sticky top-0 z-10">
              <TableRow className="hover:bg-transparent">
                <Th>{t("email")}</Th>
                <Th>{lang === "bn" ? "তারিখ" : "Subscribed"}</Th>
                <Th>Status</Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subs.map((s) => (
                <TableRow key={s.id}>
                  <Td>{s.email}</Td>
                  <Td className="text-xs text-muted-foreground">{formatDate(s.createdAt, lang)}</Td>
                  <Td>
                    <span
                      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] uppercase tracking-wide ${
                        s.isActive
                          ? "border-gold/60 text-gold-deep"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {s.isActive
                        ? lang === "bn"
                          ? "সক্রিয়"
                          : "Active"
                        : lang === "bn"
                          ? "বাতিল"
                          : "Unsubscribed"}
                    </span>
                  </Td>
                </TableRow>
              ))}
              {subs.length === 0 ? (
                <TableRow>
                  <Td colSpan={3} className="py-10 text-center text-sm text-muted-foreground">
                    {lang === "bn" ? "কোনো সাবস্ক্রাইবার নেই" : "No subscribers yet"}
                  </Td>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
