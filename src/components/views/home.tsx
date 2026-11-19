// ─────────────────────────────────────────────────────────────
// LUXEVA — Homepage (composes editorial sections)
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useState } from "react";
import HeroSection from "@/components/home/hero";
import MarqueeTicker from "@/components/home/marquee";
import NewSeasonSection from "@/components/home/new-season";
import MenWomenSection from "@/components/home/men-women";
import ProductRail from "@/components/home/product-rail";
import LimitedSection from "@/components/home/limited";
import StorySection from "@/components/home/story";
import LookbookPreview from "@/components/home/lookbook-preview";
import CampaignGallery from "@/components/home/campaign-gallery";
import ReviewsSection from "@/components/home/reviews";
import NewsletterSection from "@/components/home/newsletter";
import { useLangValue, useT } from "@/lib/stores";
import { api } from "@/lib/api-client";
import type { ProductListResult, ProductDTO } from "@/lib/types";

export default function HomeView() {
  const lang = useLangValue();
  const t = useT();
  const [best, setBest] = useState<ProductDTO[] | null>(null);
  const [trending, setTrending] = useState<ProductDTO[] | null>(null);
  const [accessories, setAccessories] = useState<ProductDTO[] | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      api<ProductListResult>("/api/products?best=1&pageSize=8"),
      api<ProductListResult>("/api/products?isNew=1&pageSize=8"),
      api<ProductListResult>("/api/products?cat=accessories,bags,watches&pageSize=8"),
    ])
      .then(([b, tr, acc]) => {
        if (!alive) return;
        setBest(b.products ?? []);
        setTrending(tr.products ?? []);
        setAccessories(acc.products ?? []);
      })
      .catch(() => {
        if (!alive) return;
        setBest([]);
        setTrending([]);
        setAccessories([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const loading = (v: ProductDTO[] | null) => v === null;
  const L = lang === "bn";

  return (
    <div className="bg-background">
      <HeroSection />
      <MarqueeTicker />

      <NewSeasonSection />
      <MenWomenSection />

      <ProductRail
        overline={L ? "মেজন আইকন" : "Maison Icons"}
        title={t("home_best")}
        linkHref="/shop?best=1"
        linkLabel={t("view_all")}
        products={best ?? []}
        loading={loading(best)}
        grid
      />

      <ProductRail
        overline={L ? "এইমাত্র এসেছে" : "Just Landed"}
        title={t("home_trending")}
        linkHref="/new"
        linkLabel={t("view_all")}
        products={trending ?? []}
        loading={loading(trending)}
        grid
      />

      <ProductRail
        overline={t("nav_accessories")}
        title={t("home_accessories")}
        linkHref="/accessories"
        linkLabel={t("view_all")}
        products={accessories ?? []}
        loading={loading(accessories)}
      />

      <LimitedSection />
      <StorySection />
      <LookbookPreview />
      <CampaignGallery />
      <ReviewsSection />
      <NewsletterSection />
    </div>
  );
}
