// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin reviews moderation
// GET /api/admin/reviews, PATCH /api/admin/reviews/{id}, DELETE
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { cn, formatDate } from "@/lib/format";
import type { ReviewDTO } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import {
  ConfirmButton,
  GOLD_BTN,
  Pagination,
  TableSkeleton,
  Td,
  Th,
  errMsg,
} from "./admin-ui";

const PAGE_SIZE = 10;

function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rating ${value} of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "inline-block size-2 rotate-45",
            i < value ? "bg-gold" : "border border-border bg-transparent"
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}

export default function AdminReviews() {
  const t = useT();
  const lang = useLangValue();
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{
    reviews: ReviewDTO[];
    total: number;
    page: number;
    pageSize: number;
    pages: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  function load() {
    setLoading(true);
    const approved = filter === "pending" ? "false" : filter === "approved" ? "true" : "all";
    api<{
      reviews: ReviewDTO[];
      total: number;
      page: number;
      pageSize: number;
      pages: number;
    }>(`/api/admin/reviews?approved=${approved}&page=${page}&pageSize=${PAGE_SIZE}`)
      .then((r) => setData(r))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
     
  }, [filter, page]);

  async function setApproval(r: ReviewDTO, isApproved: boolean) {
    try {
      await api<{ review: ReviewDTO }>(`/api/admin/reviews/${r.id}`, {
        method: "PATCH",
        body: { isApproved },
      });
      toast.success(
        isApproved
          ? lang === "bn"
            ? "অনুমোদিত"
            : "Review approved"
          : lang === "bn"
            ? "প্রত্যাখ্যাত"
            : "Review rejected"
      );
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  async function remove(r: ReviewDTO) {
    try {
      await api(`/api/admin/reviews/${r.id}`, { method: "DELETE" });
      toast.success(lang === "bn" ? "মুছে ফেলা হয়েছে" : "Review deleted");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  return (
    <div>
      <Tabs
        value={filter}
        onValueChange={(v) => {
          setFilter(v as "pending" | "approved" | "all");
          setPage(1);
        }}
      >
        <TabsList className="rounded-sm">
          <TabsTrigger value="pending" className="rounded-sm">
            {lang === "bn" ? "অপেক্ষমাণ" : "Pending"}
          </TabsTrigger>
          <TabsTrigger value="approved" className="rounded-sm">
            {lang === "bn" ? "অনুমোদিত" : "Approved"}
          </TabsTrigger>
          <TabsTrigger value="all" className="rounded-sm">
            {lang === "bn" ? "সব" : "All"}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-4 rounded-sm border border-border bg-card">
        {loading && !data ? (
          <TableSkeleton rows={PAGE_SIZE} />
        ) : (
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th>{lang === "bn" ? "পণ্য" : "Product"}</Th>
                <Th>{lang === "bn" ? "লেখক" : "Author"}</Th>
                <Th>Rating</Th>
                <Th>Title</Th>
                <Th>{t("message")}</Th>
                <Th>Date</Th>
                <Th className="text-right"> </Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.reviews ?? []).map((r) => (
                <TableRow key={r.id}>
                  <Td>
                    <div>
                      <p className="max-w-44 truncate text-sm">
                        {lang === "bn" ? r.product?.nameBn ?? "—" : r.product?.nameEn ?? "—"}
                      </p>
                      {r.isApproved ? (
                        <span className="text-[10px] uppercase tracking-wide text-gold-deep">
                          {lang === "bn" ? "অনুমোদিত" : "Approved"}
                        </span>
                      ) : (
                        <span className="text-[10px] uppercase tracking-wide text-amber-600">
                          {lang === "bn" ? "অপেক্ষমাণ" : "Pending"}
                        </span>
                      )}
                    </div>
                  </Td>
                  <Td>{r.authorName}</Td>
                  <Td>
                    <Rating value={r.rating} />
                  </Td>
                  <Td className="max-w-40 truncate text-sm">{r.title ?? "—"}</Td>
                  <Td className="max-w-72">
                    <p
                      className={cn(
                        "text-xs text-muted-foreground",
                        expanded !== r.id && "line-clamp-2"
                      )}
                    >
                      {r.comment}
                    </p>
                  </Td>
                  <Td className="text-xs text-muted-foreground">{formatDate(r.createdAt, lang)}</Td>
                  <Td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-10 text-muted-foreground"
                        onClick={() => setExpanded((e) => (e === r.id ? null : r.id))}
                        aria-label={expanded === r.id ? "Collapse review" : "Expand review"}
                      >
                        {expanded === r.id ? (
                          <ChevronUp className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}
                      </Button>
                      {!r.isApproved ? (
                        <Button
                          size="icon"
                          className={`size-10 rounded-sm ${GOLD_BTN}`}
                          onClick={() => void setApproval(r, true)}
                          aria-label="Approve review"
                        >
                          <Check className="size-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-10 border-destructive/50 text-destructive"
                          onClick={() => void setApproval(r, false)}
                          aria-label="Reject review"
                        >
                          <X className="size-4" />
                        </Button>
                      )}
                      <ConfirmButton
                        destructive
                        title={lang === "bn" ? "রিভিউ মুছবেন?" : "Delete review?"}
                        description={
                          lang === "bn"
                            ? "এটি পুনরুদ্ধার করা যাবে না।"
                            : "This cannot be undone."
                        }
                        confirmLabel={t("delete")}
                        onConfirm={() => void remove(r)}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-10 text-muted-foreground hover:text-destructive"
                          aria-label="Delete review"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </ConfirmButton>
                    </div>
                  </Td>
                </TableRow>
              ))}
              {!loading && (data?.reviews ?? []).length === 0 ? (
                <TableRow>
                  <Td colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                    {t("no_reviews")}
                  </Td>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        )}
      </div>

      {data ? (
        <Pagination page={data.page} pages={data.pages} onChange={(p) => setPage(p)} />
      ) : null}
    </div>
  );
}
