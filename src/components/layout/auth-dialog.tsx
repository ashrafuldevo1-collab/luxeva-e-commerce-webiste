// ─────────────────────────────────────────────────────────────
// LUXEVA — Auth dialog (sign in / create account, editorial split)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { LuxImage } from "@/components/shared/lux-image";
import { useLangValue, useT, useAuth, useCart, useSettings } from "@/lib/stores";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/format";
import { toast } from "sonner";

type Mode = "login" | "register";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputCls =
  "h-12 w-full rounded-none border-border bg-transparent px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-gold focus-visible:ring-0";

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400">{msg}</p>;
}

export default function AuthDialog() {
  const lang = useLangValue();
  const t = useT();
  const openAuth = useAuth((s) => s.openAuth);
  const setOpenAuth = useAuth((s) => s.setOpenAuth);
  const refreshAuth = useAuth((s) => s.refresh);
  const refreshCart = useCart((s) => s.refresh);
  const settings = useSettings((s) => s.settings);

  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [login, setLogin] = useState({ email: "", password: "" });
  const [reg, setReg] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const open = openAuth !== false;

  useEffect(() => {
    if (openAuth) {
      setMode(openAuth === "register" ? "register" : "login");
      setServerError(null);
      setFieldErr({});
    }
  }, [openAuth]);

  const banner =
    settings && "home.womenBanner" in settings
      ? (settings["home.womenBanner"] as { image: string })
      : undefined;
  const bannerImage =
    banner?.image ||
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1200&auto=format&fit=crop";

  const finish = async (msg: string) => {
    toast.success(msg);
    await Promise.allSettled([refreshAuth(), refreshCart()]);
    setOpenAuth(false);
  };

  const mapError = (err: unknown): string => {
    if (err instanceof ApiError) {
      if (err.status === 401 || err.status === 400) {
        return mode === "login" ? t("auth_error") : t("error_generic");
      }
      if (/exist/i.test(err.message)) return t("email_exists");
      return err.message || t("error_generic");
    }
    return t("error_generic");
  };

  const submitLogin = async () => {
    const errs: Record<string, string> = {};
    if (!EMAIL_RE.test(login.email)) errs.email = t("invalid_email");
    if (!login.password) errs.password = t("required_field");
    setFieldErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setServerError(null);
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: { email: login.email, password: login.password },
      });
      await finish(t("signed_in"));
    } catch (err) {
      setServerError(mapError(err));
    } finally {
      setBusy(false);
    }
  };

  const submitRegister = async () => {
    const errs: Record<string, string> = {};
    if (!reg.name.trim()) errs.name = t("required_field");
    if (!EMAIL_RE.test(reg.email)) errs.email = t("invalid_email");
    if (reg.password.length < 8) errs.password = t("password_min");
    if (reg.confirm !== reg.password) errs.confirm = t("passwords_mismatch");
    setFieldErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setServerError(null);
    try {
      await api("/api/auth/register", {
        method: "POST",
        body: {
          name: reg.name,
          email: reg.email,
          phone: reg.phone || undefined,
          password: reg.password,
        },
      });
      await finish(t("account_created"));
    } catch (err) {
      setServerError(mapError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && setOpenAuth(false)}>
      <DialogContent
        showCloseButton
        className="grid max-w-[calc(100%-2rem)] gap-0 overflow-hidden rounded-none border-border p-0 sm:max-w-4xl md:grid-cols-[1fr_1.15fr]"
      >
        <DialogTitle className="sr-only">LUXEVA — {t("nav_account")}</DialogTitle>

        {/* Left: editorial image panel */}
        <div className="relative hidden md:block">
          <div className="absolute inset-0">
            <LuxImage
              src={bannerImage}
              alt="LUXEVA"
              wrapperClassName="h-full w-full"
              className="img-cinema"
            />
          </div>
          <div className="absolute inset-0 bg-black/35" />
          <div className="absolute inset-x-0 bottom-0 p-8">
            <p className="text-[10px] uppercase tracking-luxe-wide text-ivory/80">
              EST. MMXIX — DHAKA · PARIS
            </p>
            <p className="mt-2 font-display text-3xl italic text-ivory">
              {lang === "bn" ? "কালের অতীত রূপের প্রতিধ্বনি" : "Elegance Beyond Time"}
            </p>
          </div>
        </div>

        {/* Right: forms */}
        <div className="flex flex-col px-6 py-8 sm:px-10 sm:py-10">
          <p className="text-[10px] uppercase tracking-luxe-wide text-gold">
            {lang === "bn" ? "মেজন লাক্সেভা" : "Maison LUXEVA"}
          </p>

          <div className="mt-3 grid grid-cols-2 border-b border-border">
            {(["login", "register"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setServerError(null);
                  setFieldErr({});
                }}
                className={cn(
                  "pb-3 text-[11px] uppercase tracking-luxe transition-colors",
                  mode === m
                    ? "border-b border-gold text-foreground"
                    : "border-b border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {m === "login" ? t("sign_in") : t("register")}
              </button>
            ))}
          </div>

          {mode === "login" ? (
            <form
              className="mt-6 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                submitLogin();
              }}
            >
              <div>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder={t("email")}
                  aria-label={t("email")}
                  value={login.email}
                  onChange={(e) => setLogin({ ...login, email: e.target.value })}
                  className={inputCls}
                />
                <FieldError msg={fieldErr.email} />
              </div>
              <div>
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder={t("password")}
                  aria-label={t("password")}
                  value={login.password}
                  onChange={(e) =>
                    setLogin({ ...login, password: e.target.value })
                  }
                  className={inputCls}
                />
                <FieldError msg={fieldErr.password} />
              </div>

              {serverError && <FieldError msg={serverError} />}

              <button
                type="submit"
                disabled={busy}
                className="mt-2 flex h-12 items-center justify-center bg-gold text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep disabled:opacity-50"
              >
                {busy ? t("loading") : t("sign_in")}
              </button>

              <p className="mt-2 text-center text-[12px] text-muted-foreground">
                {t("no_account")}{" "}
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className="link-sweep text-foreground hover:text-gold"
                >
                  {t("register")}
                </button>
              </p>
            </form>
          ) : (
            <form
              className="mt-6 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                submitRegister();
              }}
            >
              <div>
                <input
                  placeholder={t("full_name")}
                  aria-label={t("full_name")}
                  autoComplete="name"
                  value={reg.name}
                  onChange={(e) => setReg({ ...reg, name: e.target.value })}
                  className={inputCls}
                />
                <FieldError msg={fieldErr.name} />
              </div>
              <div>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder={t("email")}
                  aria-label={t("email")}
                  value={reg.email}
                  onChange={(e) => setReg({ ...reg, email: e.target.value })}
                  className={inputCls}
                />
                <FieldError msg={fieldErr.email} />
              </div>
              <div>
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder={`${t("phone")} (${t("optional")})`}
                  aria-label={t("phone")}
                  value={reg.phone}
                  onChange={(e) => setReg({ ...reg, phone: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder={t("password")}
                    aria-label={t("password")}
                    value={reg.password}
                    onChange={(e) => setReg({ ...reg, password: e.target.value })}
                    className={inputCls}
                  />
                  <FieldError msg={fieldErr.password} />
                </div>
                <div>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder={t("confirm_password")}
                    aria-label={t("confirm_password")}
                    value={reg.confirm}
                    onChange={(e) => setReg({ ...reg, confirm: e.target.value })}
                    className={inputCls}
                  />
                  <FieldError msg={fieldErr.confirm} />
                </div>
              </div>

              {serverError && <FieldError msg={serverError} />}

              <button
                type="submit"
                disabled={busy}
                className="mt-2 flex h-12 items-center justify-center bg-gold text-[11px] font-medium uppercase tracking-luxe text-white transition-colors hover:bg-gold-deep disabled:opacity-50"
              >
                {busy ? t("loading") : t("register")}
              </button>

              <p className="mt-2 text-center text-[12px] text-muted-foreground">
                {t("have_account")}{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="link-sweep text-foreground hover:text-gold"
                >
                  {t("sign_in")}
                </button>
              </p>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
