// ─────────────────────────────────────────────────────────────
// LUXEVA — Hash router (single-route sandbox requirement)
// All navigation lives under "/" using location.hash.
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState, useCallback, type ReactNode, type MouseEvent } from "react";

export interface RouteInfo {
  /** e.g. "" | "shop" | "product/x" */
  path: string;
  segments: string[];
  query: Record<string, string>;
}

function parseHash(hash: string): RouteInfo {
  let h = hash.replace(/^#/, "");
  if (!h.startsWith("/")) h = "/" + h;
  if (h === "/" || h === "") h = "/";
  const [pathPart, queryPart] = h.split("?");
  const path = pathPart.replace(/^\/+/, "").replace(/\/+$/, "");
  const query: Record<string, string> = {};
  if (queryPart) {
    for (const kv of queryPart.split("&")) {
      const [k, v] = kv.split("=");
      if (k) query[decodeURIComponent(k)] = decodeURIComponent(v ?? "");
    }
  }
  return { path, segments: path ? path.split("/") : [], query };
}

export function useHashRoute(): RouteInfo {
  const [route, setRoute] = useState<RouteInfo>(() =>
    typeof window === "undefined"
      ? { path: "", segments: [], query: {} }
      : parseHash(window.location.hash)
  );
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

/** Navigate programmatically; returns to top of page. */
export function navigate(to: string, opts?: { replace?: boolean; keepScroll?: boolean }) {
  const target = "#" + (to.startsWith("/") ? to : "/" + to);
  if (opts?.replace) {
    window.history.replaceState(null, "", target);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = target;
  }
  if (!opts?.keepScroll) {
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "auto" }));
  }
}

export function goBack() {
  if (window.history.length > 1) window.history.back();
  else navigate("/");
}

/** Elegant hash link that preserves default accessibility. */
export function Link({
  to,
  children,
  className,
  onClick,
  ariaLabel,
  title,
}: {
  to: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  title?: string;
}) {
  const handle = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      onClick?.();
      // default anchor behavior handles hashchange; also scroll top
      requestAnimationFrame(() => {
        if (!to.includes("#")) window.scrollTo({ top: 0, behavior: "auto" });
      });
    },
    [onClick, to]
  );
  return (
    <a
      href={"#" + (to.startsWith("/") ? to : "/" + to)}
      className={className}
      onClick={handle}
      aria-label={ariaLabel}
      title={title}
    >
      {children}
    </a>
  );
}
