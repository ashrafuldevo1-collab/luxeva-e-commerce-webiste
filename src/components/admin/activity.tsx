// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin activity log
// GET /api/admin/activity?limit=50
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { Cog, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { cn, formatDate, formatNumber } from "@/lib/format";
import type { ActivityLogDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { TableSkeleton, Td, Th, errMsg } from "./admin-ui";

function ActorIcon({ actorType }: { actorType: string }) {
  const a = actorType.toLowerCase();
  if (a.includes("admin")) {
    return <ShieldCheck className="size-4 text-gold" aria-label="Admin" />;
  }
  if (a.includes("customer") || a.includes("user")) {
    return <User className="size-4 text-muted-foreground" aria-label="Customer" />;
  }
  return <Cog className="size-4 text-muted-foreground" aria-label="System" />;
}

export default function AdminActivity() {
  const t = useT();
  const lang = useLangValue();
  const [logs, setLogs] = useState<ActivityLogDTO[] | null>(null);
  const [limit, setLimit] = useState(50);
  const [exhausted, setExhausted] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoadingMore(true);
    api<{ logs: ActivityLogDTO[] }>(`/api/admin/activity?limit=${limit}`)
      .then((r) => {
        if (!alive) return;
        setLogs(r.logs);
        setExhausted(r.logs.length < limit);
      })
      .catch((e) => {
        if (!alive) return;
        setLogs((prev) => prev ?? []);
        toast.error(errMsg(e));
      })
      .finally(() => {
        if (alive) setLoadingMore(false);
      });
    return () => {
      alive = false;
    };
  }, [limit]);

  return (
    <div>
      <p className="text-xs text-muted-foreground">
        {logs
          ? `${formatNumber(logs.length, lang)} ${lang === "bn" ? "টি এন্ট্রি" : "entries"}`
          : ""}
      </p>

      <div className="mt-4 rounded-sm border border-border bg-card">
        {!logs ? (
          <TableSkeleton rows={10} />
        ) : (
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th> </Th>
                <Th>{lang === "bn" ? "অভিনেতা" : "Actor"}</Th>
                <Th>Action</Th>
                <Th>Entity</Th>
                <Th>Meta</Th>
                <Th>{lang === "bn" ? "সময়" : "When"}</Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l) => (
                <TableRow key={l.id}>
                  <Td className="w-10">
                    <ActorIcon actorType={l.actorType} />
                  </Td>
                  <Td>
                    <div>
                      <p className="text-sm">{l.actorName ?? "—"}</p>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        {l.actorType}
                      </p>
                    </div>
                  </Td>
                  <Td className="font-mono text-[11px]">{l.action}</Td>
                  <Td className="font-mono text-[11px] text-muted-foreground">
                    {l.entity ? `${l.entity} → ${l.entityId ?? "—"}` : "—"}
                  </Td>
                  <Td
                    className="max-w-52 cursor-help truncate font-mono text-[11px] text-muted-foreground"
                    title={l.meta ?? undefined}
                  >
                    {l.meta ?? "—"}
                  </Td>
                  <Td className={cn("text-xs text-muted-foreground")}>{formatDate(l.createdAt, lang)}</Td>
                </TableRow>
              ))}
              {logs.length === 0 ? (
                <TableRow>
                  <Td colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                    {lang === "bn" ? "কোনো কার্যক্রম নেই" : "No activity recorded"}
                  </Td>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        )}
      </div>

      {!exhausted && logs && logs.length > 0 ? (
        <div className="mt-4 flex justify-center">
          <Button
            variant="outline"
            className="h-10 rounded-sm"
            disabled={loadingMore}
            onClick={() => setLimit((l) => l + 50)}
          >
            {loadingMore ? t("loading") : t("load_more")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
