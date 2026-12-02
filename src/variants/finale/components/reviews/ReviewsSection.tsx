"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import SearchOff from "@mui/icons-material/SearchOff";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { SortSheet } from "@/variants/finale/components/certificate/SortSheet";
import { CtaButton } from "@/variants/finale/components/ui/CtaButton";
import type { Review } from "@/data/types";
import { applyFilters, emptyFilters, sortReviews, type ReviewSort } from "@/lib/reviewFilters";
import { tokens } from "@/theme/theme";
import { FiltersSheet } from "./FiltersSheet";
import { ReportSheet } from "./ReportSheet";
import { ReviewCard } from "./ReviewCard";
import { AllReviewsSheet } from "./AllReviewsSheet";
import { formatCount } from "@/lib/format";
import { markReviewSortPicked, ReviewFilterSummary } from "./ReviewToolbar";

const endButtonSx = { width: { xs: "100%", sm: "auto" }, minWidth: { sm: 180 }, px: 2.5, bgcolor: tokens.blanc } as const;
const PAGE_SIZE = 3;
/** The sort choices by theme, as in the Trier par sheet. */
const sortGroups: { key: "date" | "note" | "other"; sorts: ReviewSort[] }[] = [
  { key: "date", sorts: ["recent", "oldest"] },
  { key: "note", sorts: ["best", "worst"] },
  { key: "other", sorts: ["useful", "verified"] },
];


/** The white cards of the section: the header card and the empty state (the reviews use the same look). */
const cardSx = { bgcolor: tokens.blanc, borderRadius: "20px", boxShadow: tokens.shadowCardSoft } as const;


/**
 * Avis (2026-12-02: a preview): the title and Déposer un avis, the number of reviews with any active filters, the first 3
 * reviews and « Voir tous les avis », which opens every review with the search, the suggested filters, Filtres and the sort.
 */
export function ReviewsSection() {
  const t = useTranslations("Reviews");
  const tv = useTranslations("VarianteFinale.reviews");
  const { reviews, filters, setFilters, reviewSort, setReviewSort, panel, setPanel, panelAnchor } = useCertificate();
  const [reporting, setReporting] = useState<Review | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  // « Tous les avis » opened from elsewhere (2026-12-02: a team profile's scores and « Voir plus d’avis »).
  useEffect(() => {
    const open = () => setAllOpen(true);
    window.addEventListener("open-all-reviews", open);
    return () => window.removeEventListener("open-all-reviews", open);
  }, []);
  const list = useMemo(() => sortReviews(applyFilters(reviews, filters), reviewSort), [reviews, filters, reviewSort]);


  return (
    <Box component="section" aria-labelledby="reviews-heading" sx={{ ...cardSx, display: "flex", flexDirection: "column" }}>
      {/* One white Avis card: the title; the count with the active filters; the first reviews. */}
      <Box sx={{ px: { xs: 1.5, md: 3 }, pt: { xs: 1.5, md: 3 } }}>
        {/* Title and the yellow Déposer un avis. */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, minHeight: { sm: 45 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
            <Typography id="reviews-heading" component="h2" sx={{ fontSize: 16, fontWeight: 700, color: tokens.vertOs, letterSpacing: "0.8px", textTransform: "uppercase", lineHeight: "normal" }}>
              {t("eyebrow")}
            </Typography>
          </Box>
          {/* Tablet and desktop only: on phones it sits under Afficher plus d’avis. */}
          <CtaButton onClick={() => setPanel("reviewRequest")} sx={{ display: { xs: "none", sm: "inline-flex" }, width: "auto", flexShrink: 0, px: 2.5 }}>
            {t("leaveReview")}
          </CtaButton>
        </Box>
      </Box>

      {/* 2026-12-02: no search, sort or suggested filters here: they are in « Tous les avis ». The section shows the number of
          reviews with any active filters (from Réputation, a profile…), the first 3, and the button to every review. */}
      <Box sx={{ px: { xs: 1.5, md: 3 }, pt: { xs: 1.5, md: 2 } }}>
        <ReviewFilterSummary onCount={() => setAllOpen(true)} />
      </Box>

      {/* Then the reviews, each an outlined card close to the edges (8 px on phones, 16 px on desktop), and Afficher plus / moins. */}
      <Box sx={{ p: { xs: 1.5, md: 2 }, display: "flex", flexDirection: "column", gap: { xs: 1, md: 1.5 } }}>
        {list.slice(0, PAGE_SIZE).map((review) => (
          <ReviewCard key={review.id} review={review} onReport={setReporting} outlined />
        ))}
        {!list.length && (
          <Box sx={{ py: 5, px: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5, textAlign: "center" }}>
            <Box sx={{ width: 56, height: 56, borderRadius: "50%", bgcolor: tokens.bleu10, color: tokens.bleu600, display: "grid", placeItems: "center" }}>
              <SearchOff />
            </Box>
            <Typography sx={{ fontSize: 15, color: tokens.gris }}>{t("empty")}</Typography>
            <Link component="button" onClick={() => setFilters(emptyFilters)} sx={{ fontSize: 14, fontWeight: 600, color: tokens.bleu600 }}>
              {t("clearFilters")}
            </Link>
          </Box>
        )}

        {/* Tous les avis (2026-11-30): the section keeps its first 3; the button opens every review in a sheet, 20 at a time. */}
        {list.length > PAGE_SIZE && (
          <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 0.5 }}>
            <CtaButton variant="secondary" onClick={() => setAllOpen(true)} aria-haspopup="dialog" sx={endButtonSx}>
              Voir tous les avis ({formatCount(list.length)})
            </CtaButton>
          </Box>
        )}

        {/* Phones: Déposer un avis, full width, under Afficher plus / moins. */}
        <CtaButton onClick={() => setPanel("reviewRequest")} sx={{ display: { xs: "inline-flex", sm: "none" } }}>
          {t("leaveReview")}
        </CtaButton>
      </Box>

      <FiltersSheet />
      {/* Trier par: its own side sheet on desktop, a bottom sheet on phones, with chips like the filters. One tap applies and closes. */}
      <SortSheet<ReviewSort>
        side
        open={panel === "sort"}
        onClose={() => setPanel(null)}
        anchorEl={panelAnchor}
        value={reviewSort}
        onChange={(next) => { markReviewSortPicked(); setReviewSort(next); }}
        groups={sortGroups.map((group) => ({ title: tv(`sortGroups.${group.key}`), options: group.sorts.map((value) => ({ value, label: tv(`sortShort.${value}`) })) }))}
      />
      <AllReviewsSheet open={allOpen} onClose={() => setAllOpen(false)} onReport={setReporting} />
      <ReportSheet review={reporting} onClose={() => setReporting(null)} />
    </Box>
  );
}
