"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import IconButton from "@mui/material/IconButton";
import useMediaQuery from "@mui/material/useMediaQuery";
import OpenInFullRounded from "@mui/icons-material/OpenInFullRounded";
import CloseFullscreenRounded from "@mui/icons-material/CloseFullscreenRounded";
import Typography from "@mui/material/Typography";
import SearchOff from "@mui/icons-material/SearchOff";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import type { Review } from "@/data/types";
import { applyFilters, sortReviews } from "@/lib/reviewFilters";
import { tokens } from "@/theme/theme";
import { LoadMore, useContinuousCount } from "@/variants/finale/components/ui/ListToolbar";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";
import { placeLabel, useCaseData } from "@/variants/finale/cases";
import { ReviewCard } from "./ReviewCard";
import { ReviewFilterSummary, ReviewSearchBar } from "./ReviewToolbar";

/**
 * « Tous les avis » (2026-11-30): every review in one sheet, under the same bar as the section (search, Filtres, the sort,
 * the count and the active filters, shared with the page), as a continuous list loading 20 at a time.
 * Desktop: a wide side sheet; phones: a sheet the whole height of the screen.
 */
export function AllReviewsSheet({ open, onClose, onReport }: { open: boolean; onClose: () => void; onReport: (review: Review) => void }) {
  const t = useTranslations("Reviews");
  const { reviews, filters, setFilters, reviewSort, agency, team } = useCertificate();
  const { agencyName, useCase } = useCaseData();
  // Whose reviews (2026-11-30): the company, or the person and/or the group's agency chosen in the filters.
  const person = team.find((member) => member.id === filters.collaboratorId)?.name;
  const place = filters.agencyId ? agencyName(filters.agencyId) : undefined;
  const whose = [person, place ?? placeLabel(agency, Boolean(useCase?.group))].filter(Boolean).join(" · ");
  const title = (
    <Box component="span" sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
      <span>Tous les avis</span>
      <Box component="span" sx={{ fontSize: 13, fontWeight: 500, lineHeight: 1.35, color: tokens.gris, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>de {whose}</Box>
    </Box>
  );
  const list = useMemo(() => sortReviews(applyFilters(reviews, filters), reviewSort), [reviews, filters, reviewSort]);
  // The reviews are drawn once the sheet has slid in (2026-11-30): drawing 20 cards at once would stop the slide.
  const [ready, setReady] = useState(false);
  const [wide, setWide] = useState(false);
  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(open), open ? 340 : 360);
    return () => window.clearTimeout(timer);
  }, [open]);
  const [count, more] = useContinuousCount(`${open}|${JSON.stringify(filters)}|${reviewSort}`);

  const header = (
    <Box sx={{ px: 2, pt: 1.5, pb: 1, display: "flex", flexDirection: "column", gap: 1, borderBottom: `1px solid ${tokens.grisMoyen1}`, flexShrink: 0 }}>
      <ReviewSearchBar compact defaultSort="best" />
      <ReviewFilterSummary plain />
    </Box>
  );

  return (
    <ResponsiveSheet open={open} onClose={onClose} title={title} closeLabel="Fermer" header={header} fullHeight under dialogWidth={wide ? 880 : 440} leading={desktop ? (
      // Desktop (2026-11-30): widen the sheet to read more at once; the sheets opened from it keep their size.
      <IconButton onClick={() => setWide(!wide)} aria-label={wide ? "Réduire le panneau" : "Agrandir le panneau"} aria-pressed={wide} sx={{ m: -1, mr: 0, color: tokens.bleuFonce, borderRadius: "8px", "&:hover": { bgcolor: tokens.bleu10 } }}>
        {wide ? <CloseFullscreenRounded sx={{ fontSize: 20 }} /> : <OpenInFullRounded sx={{ fontSize: 20 }} />}
      </IconButton>
    ) : undefined}>
      <Box sx={{ p: { xs: 1.5, md: 2 }, display: "flex", flexDirection: "column", gap: { xs: 1, md: 1.5 }, bgcolor: tokens.grisClair1, minHeight: "100%" }}>
        {ready ? list.slice(0, count).map((review) => (
          <ReviewCard key={review.id} review={review} onReport={onReport} outlined />
        )) : [0, 1, 2].map((item) => (
          <Box key={item} aria-hidden sx={{ height: 220, borderRadius: "16px", bgcolor: tokens.blanc, border: `1px solid ${tokens.grisMoyen1}` }} />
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
        {ready && <LoadMore onMore={more} shown={Math.min(count, list.length)} total={list.length} noun="avis" allLabel="Tous les avis sont affichés" />}
      </Box>
    </ResponsiveSheet>
  );
}
