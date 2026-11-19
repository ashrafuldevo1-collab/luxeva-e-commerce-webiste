// ─────────────────────────────────────────────────────────────
// LUXEVA — Product rail (SectionHead + rail or grid + skeletons)
// ─────────────────────────────────────────────────────────────
"use client";

import { motion } from "framer-motion";
import { SectionHead } from "@/components/shared/ui-lux";
import { ProductCard } from "@/components/shared/product-card";
import type { ProductDTO } from "@/lib/types";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function ProductRail({
  overline,
  title,
  linkHref,
  linkLabel,
  products,
  loading,
  grid = false,
}: {
  overline?: string;
  title: string;
  linkHref?: string;
  linkLabel?: string;
  products: ProductDTO[];
  loading?: boolean;
  grid?: boolean;
}) {
  // Empty & loaded → hide entirely
  if (!loading && products.length === 0) return null;

  const skeletons = [1, 2, 3, 4];

  return (
    <motion.section
      aria-label={title}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="bg-background py-16 md:py-24"
    >
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <SectionHead
          overline={overline}
          title={title}
          linkHref={linkHref}
          linkLabel={linkLabel}
        />

        {loading ? (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {skeletons.map((s) => (
              <div key={s}>
                <div className="shimmer aspect-[3/4] w-full" />
                <div className="shimmer mt-4 h-4 w-2/3" />
                <div className="shimmer mt-2 h-3 w-1/3" />
              </div>
            ))}
          </div>
        ) : grid ? (
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="no-scrollbar -mx-5 flex snap-x gap-6 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
            {products.map((p) => (
              <div
                key={p.id}
                className="w-[70vw] min-w-[260px] shrink-0 snap-start md:w-auto md:min-w-[300px]"
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.section>
  );
}
