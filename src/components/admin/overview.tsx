// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin overview (dashboard)
// GET /api/admin/stats → AdminStatsDTO
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  CalendarDays,
  Clock3,
  Mail,
  Package,
  ReceiptText,
  RotateCcw,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { formatNumber, formatPrice } from "@/lib/format";
import type { AdminStatsDTO } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MethodChip,
  StatCard,
  StatusBadge,
  TableSkeleton,
  Td,
  Th,
} from "./admin-ui";
import type { AdminTab } from "./admin-ui";

// ─── Revenue chart tooltip ───

function RevenueTip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: { date: string; revenue: number; orders: number } }[];
}) {
  const lang = useLangValue();
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  return (
    <div className="rounded-sm border border-border bg-popover px-3 py-2 text-xs shadow-sm">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{d.date}</p>
      <p className="mt-1 font-medium">{formatPrice(d.revenue, lang)}</p>
      <p className="text-[11px] text-muted-foreground">
        {formatNumber(d.orders, lang)} {lang === "bn" ? "অর্ডার" : "orders"}
      </p>
    </div>
  );
}

// ─── Main ───

export default function AdminOverview({ onOpenTab }: { onOpenTab?: (t: AdminTab) => void }) {
  const t = useT();
  const lang = useLangValue();
  const [stats, setStats] = useState<AdminStatsDTO | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    api<AdminStatsDTO>("/api/admin/stats")
      .then((s) => {
        if (alive) setStats(s);
      })
      .catch((e) => {
        if (!alive) return;
        setFailed(true);
        toast.error(e instanceof Error ? e.message : "Failed to load stats");
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!stats) {
    return (
      <div>
        <div className="mb-6">
          <Skeleton className="h-9 w-56 rounded-sm" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-sm" />
          ))}
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <Skeleton className="h-[340px] rounded-sm xl:col-span-2" />
          <Skeleton className="h-[340px] rounded-sm" />
        </div>
        {failed ? null : <TableSkeleton rows={3} />}
      </div>
    );
  }

  const txs = (stats.recentOrders ?? [])
    .flatMap((o) => (o.payments ?? []).map((p) => ({ ...p, orderNumber: o.orderNumber })))
    .slice(0, 6);

  const chips: { label: string; count: number; tab: AdminTab; icon: typeof Star }[] = [
    {
      label: lang === "bn" ? "অপেক্ষমাণ রিভিউ" : "Pending reviews",
      count: stats.pendingReviews,
      tab: "reviews",
      icon: Star,
    },
    {
      label: lang === "bn" ? "খোলা রিটার্ন" : "Open returns",
      count: stats.openReturns,
      tab: "returns",
      icon: RotateCcw,
    },
    {
      label: lang === "bn" ? "অপঠিত বার্তা" : "Unread messages",
      count: stats.unreadMessages,
      tab: "messages",
      icon: Mail,
    },
    {
      label: lang === "bn" ? "সাবস্ক্রাইবার" : "Subscribers",
      count: stats.subscribers,
      tab: "newsletter",
      icon: BellRing,
    },
  ];

  return (
    <div>
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label={t("admin_total_sales")}
          value={formatPrice(stats.totalSales, lang)}
          icon={<Wallet className="size-4" />}
          hint={lang === "bn" ? "সর্বমোট পরিশোধিত বিক্রয়" : "All-time paid sales"}
        />
        <StatCard
          label={t("admin_today_revenue")}
          value={formatPrice(stats.todayRevenue, lang)}
          icon={<CalendarDays className="size-4" />}
          hint={lang === "bn" ? "আজকের বিক্রয়" : "Revenue today"}
        />
        <StatCard
          label={t("admin_total_orders")}
          value={formatNumber(stats.totalOrders, lang)}
          icon={<ReceiptText className="size-4" />}
          hint={lang === "bn" ? "সব অর্ডার" : "Lifetime orders"}
        />
        <StatCard
          label={t("admin_pending_orders")}
          value={formatNumber(stats.pendingOrders, lang)}
          icon={<Clock3 className="size-4" />}
          hint={lang === "bn" ? "নিশ্চিতকরণ প্রয়োজন" : "Awaiting confirmation"}
        />
        <StatCard
          label={t("admin_customers_count")}
          value={formatNumber(stats.totalCustomers, lang)}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label={t("admin_products_count")}
          value={formatNumber(stats.totalProducts, lang)}
          icon={<Package className="size-4" />}
          hint={
            stats.lowStockCount > 0
              ? `${t("admin_low_stock")}: ${formatNumber(stats.lowStockCount, lang)}`
              : undefined
          }
        />
      </div>

      {/* Quick chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c.tab + c.label}
            type="button"
            onClick={() => onOpenTab?.(c.tab)}
            className="flex h-10 items-center gap-2 rounded-sm border border-border bg-card px-3 text-xs transition-colors hover:border-gold"
          >
            <c.icon className="size-3.5 text-gold" />
            <span className="text-muted-foreground">{c.label}</span>
            <span className="font-medium">{formatNumber(c.count, lang)}</span>
          </button>
        ))}
      </div>

      {/* Row 2: revenue chart + best sellers */}
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="rounded-sm border border-border bg-card p-5 xl:col-span-2">
          <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
            {lang === "bn" ? "রাজস্ব — শেষ ১৪ দিন" : "Revenue — last 14 days"}
          </p>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stats.revenueByDay}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="luxevaGoldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C9A96E" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#C9A96E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,125,98,0.25)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => (typeof d === "string" ? d.slice(5) : d)}
                  tick={{ fontSize: 10, fill: "#8a8172" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#8a8172" }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip content={<RevenueTip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#C9A96E"
                  strokeWidth={2}
                  fill="url(#luxevaGoldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-sm border border-border bg-card p-5">
          <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
            {t("admin_best_sellers")}
          </p>
          <ul className="mt-4 space-y-3">
            {stats.bestSellers.slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <img
                  src={p.images[0]?.url ?? ""}
                  alt={p.nameEn}
                  className="size-10 rounded-sm border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{lang === "bn" ? p.nameBn : p.nameEn}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatNumber(p.soldCount, lang)} {lang === "bn" ? "বিক্রীত" : "sold"}
                  </p>
                </div>
                <span className="text-sm text-gold-deep">{formatPrice(p.price, lang)}</span>
              </li>
            ))}
            {stats.bestSellers.length === 0 ? (
              <li className="text-xs text-muted-foreground">{t("no_results")}</li>
            ) : null}
          </ul>
        </div>
      </div>

      {/* Row 3: recent orders + transactions + low stock */}
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="rounded-sm border border-border bg-card xl:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3">
            <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
              {t("admin_recent_orders")}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-[11px] uppercase tracking-wide"
              onClick={() => onOpenTab?.("orders")}
            >
              {t("view_all")}
            </Button>
          </div>
          <div className="overflow-x-auto px-2 pb-3">
            <Table className="min-w-[560px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <Th>Order</Th>
                  <Th>{lang === "bn" ? "কাস্টমার" : "Customer"}</Th>
                  <Th>{t("total")}</Th>
                  <Th>Status</Th>
                  <Th>Date</Th>
                  <Th className="text-right"> </Th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentOrders.slice(0, 6).map((o) => (
                  <TableRow key={o.id}>
                    <Td className="font-mono text-[11px]">{o.orderNumber}</Td>
                    <Td>{o.fullName}</Td>
                    <Td>{formatPrice(o.total, lang)}</Td>
                    <Td>
                      <StatusBadge status={o.status} />
                    </Td>
                    <Td className="text-xs text-muted-foreground">{o.createdAt.slice(0, 10)}</Td>
                    <Td className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-[11px] uppercase tracking-wide text-gold-deep"
                        onClick={() => onOpenTab?.("orders")}
                      >
                        {t("view_details")}
                      </Button>
                    </Td>
                  </TableRow>
                ))}
                {stats.recentOrders.length === 0 ? (
                  <TableRow>
                    <Td colSpan={6} className="py-6 text-center text-xs text-muted-foreground">
                      {t("no_results")}
                    </Td>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-sm border border-border bg-card p-5">
            <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
              {t("admin_recent_tx")}
            </p>
            <ul className="mt-4 space-y-3">
              {txs.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-xs">
                  <MethodChip method={p.method} />
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {p.provider ?? "—"}
                  </span>
                  <StatusBadge status={p.status} />
                  <span className="font-medium">{formatPrice(p.amount, lang)}</span>
                </li>
              ))}
              {txs.length === 0 ? (
                <li className="text-xs text-muted-foreground">{t("no_results")}</li>
              ) : null}
            </ul>
          </div>

          <div className="rounded-sm border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">
                {t("admin_low_stock")}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-[11px] uppercase tracking-wide"
                onClick={() => onOpenTab?.("products")}
              >
                {lang === "bn" ? "দেখুন" : "View"}
              </Button>
            </div>
            <ul className="mt-4 space-y-3">
              {stats.lowStock.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <img
                    src={p.images[0]?.url ?? ""}
                    alt={p.nameEn}
                    className="size-10 rounded-sm border border-border object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{lang === "bn" ? p.nameBn : p.nameEn}</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${
                      p.stock <= 2
                        ? "border-destructive/50 text-destructive"
                        : "border-amber-500/60 text-amber-600"
                    }`}
                  >
                    {formatNumber(p.stock, lang)}
                  </Badge>
                </li>
              ))}
              {stats.lowStock.length === 0 ? (
                <li className="text-xs text-muted-foreground">
                  {lang === "bn" ? "সব স্টক ঠিক আছে" : "All stock levels healthy"}
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
