"use client";

import Box from "@mui/material/Box";
import { useTranslations } from "next-intl";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { categoryLabel } from "@/data/activities";
import { ChoiceChip } from "@/variants/finale-blanc/components/ui/FilterChip";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import { useQuickCategories } from "./ActiveFilterChips";

/**
 * Suggested filters under the search (in « Tous les avis » since 2026-12-02): tapping one moves it down to the active
 * filters; its × there brings it back up here. The row disappears when every suggestion is in use. One line that scrolls.
 */
export function ReviewQuickChips({ page = false }: { /** On the page (2026-12-04): shown on phones too, one line that scrolls; desktop wraps. */ page?: boolean } = {}) {
  const tv = useTranslations("VarianteFinale.reviews");
  const tvf = useTranslations("VarianteFinale.filters");
  const tf = useTranslations("Filters");
  const { filters, setFilters } = useCertificate();
  const quickCategories = useQuickCategories();
  const toggleProduct = (product: string) =>
    setFilters({ ...filters, products: filters.products.includes(product) ? filters.products.filter((item) => item !== product) : [...filters.products, product] });

  return (
    <Box
      role="group"
      aria-label={tv("quickFilters")}
      // Desktop only (2026-12-02): on phones the row took too much of the sheet; Filtres has them all.
      sx={{ display: page ? "flex" : { xs: "none", md: "flex" }, gap: 1, overflowX: page ? { xs: "auto", md: "visible" } : "auto", flexWrap: page ? { xs: "nowrap", md: "wrap" } : "nowrap", mx: page ? { xs: -1.5, md: 0 } : -2, px: page ? { xs: 1.5, md: 0 } : 2, py: 0.25, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" }, "&:empty": { display: "none !important" }, "& > *": { flexShrink: 0 } }}
    >
      {filters.type !== "controle" && (
        <ChoiceChip
          selected={false}
          onClick={() => setFilters({ ...filters, type: "controle" })}
          icon={<Box component="span" sx={{ ml: -0.25, display: "inline-flex" }}><FigmaIcon name="rv-controle" size={18} /></Box>}
        >
          {tvf("typeControle")}
        </ChoiceChip>
      )}
      {filters.period !== "year" && (
        <ChoiceChip selected={false} onClick={() => setFilters({ ...filters, period: "year" })}>
          {tf("periods.year")}
        </ChoiceChip>
      )}
      {quickCategories
        .filter((product) => !filters.products.includes(product))
        .map((product) => (
          <ChoiceChip key={product} selected={false} onClick={() => toggleProduct(product)}>
            {categoryLabel(product)}
          </ChoiceChip>
        ))}
    </Box>
  );
}
