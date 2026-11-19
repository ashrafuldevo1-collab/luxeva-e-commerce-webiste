// ─────────────────────────────────────────────────────────────
// LUXEVA — Admin login (quiet luxury dark card)
// POST /api/admin/login { email, password } → { admin }
// ─────────────────────────────────────────────────────────────
"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useLangValue, useT } from "@/lib/stores";
import { errMsg, GOLD_BTN, type AdminUser } from "./admin-ui";

export default function AdminLogin({ onAdmin }: { onAdmin: (admin: AdminUser) => void }) {
  const t = useT();
  const lang = useLangValue();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!email.trim() || !password) {
      setError(lang === "bn" ? "সব ঘর পূরণ করুন" : "Please fill in both fields");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ admin: AdminUser }>("/api/admin/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      toast.success(`${t("welcome_back")}, ${res.admin.name}`);
      onAdmin(res.admin);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "h-11 w-full rounded-sm border border-white/15 bg-white/5 text-[#f2ede2] placeholder:text-white/30 focus-visible:border-[#c9a96e] focus-visible:ring-[#c9a96e]/30";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b0a08] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="rounded-sm border border-white/10 bg-[#12100c] p-8">
          <div className="text-center">
            <p className="font-display text-3xl tracking-[0.3em] text-[#f2ede2]">LUXEVA</p>
            <p className="mt-2 text-[9px] uppercase tracking-[0.4em] text-[#c9a96e]">
              Atelier Console
            </p>
          </div>

          <h1 className="mt-8 text-center font-display text-2xl text-[#f2ede2]">
            {t("admin_login")}
          </h1>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="text-[11px] uppercase tracking-luxe text-white/50">
                {t("admin_email")}
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                className={inputCls}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@luxeva.com"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="text-[11px] uppercase tracking-luxe text-white/50">
                {t("password")}
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
              />
            </div>

            {error ? (
              <p className="rounded-sm border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className={`flex h-11 w-full items-center justify-center gap-2 rounded-sm text-[11px] font-medium uppercase tracking-luxe transition-colors disabled:opacity-60 ${GOLD_BTN}`}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {t("admin_sign_in")}
            </button>
          </form>
        </div>

        <div className="mt-4 rounded-sm border border-white/10 p-3 text-center">
          <p className="text-[11px] leading-relaxed text-white/40">
            {lang === "bn" ? "ডেমো ক্রেডেনশিয়াল" : "Demo credentials"} — admin@luxeva.com / LUXEVA#Admin2025
            <br />
            <span className="text-white/25">
              {lang === "bn" ? "পোর্টফোলিও ডেমো" : "Portfolio preview"}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
