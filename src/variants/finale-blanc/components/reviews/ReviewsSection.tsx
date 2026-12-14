"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import SearchOff from "@mui/icons-material/SearchOff";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { SortSheet } from "@/variants/finale-blanc/components/certificate/SortSheet";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import type { Review } from "@/data/types";
import { applyFilters, emptyFilters, sortReviews, type ReviewSort } from "@/lib/reviewFilters";
import { tokens } from "@/theme/theme";
import { FiltersSheet } from "./FiltersSheet";
import { ReportSheet } from "./ReportSheet";
import { ReviewCard } from "./ReviewCard";
import { AllReviewsSheet } from "./AllReviewsSheet";
import { formatCount } from "@/lib/format";
import { ReviewFilterSummary, ReviewSearchBar } from "./ReviewToolbar";
import { ReviewQuickChips } from "./ReviewQuickChips";
import { AskAiButton } from "@/variants/finale-blanc/components/certificate/AssistantSheet";

const endButtonSx = { width: { xs: "100%", sm: "auto" }, minWidth: { sm: 180 }, px: 2.5, bgcolor: tokens.blanc } as const;
const PAGE_SIZE = 3;
/** The sort choices by theme, as in the Trier par sheet. */
const sortGroups: { key: "date" | "note" | "other"; sorts: ReviewSort[] }[] = [
  { key: "date", sorts: ["recent", "oldest"] },
  { key: "note", sorts: ["best", "worst"] },
  { key: "other", sorts: ["useful", "verified"] },
];


/** Under the lowest stuck line of the reviews' top. */
const stuckShadow = "0px 6px 16px 0px rgba(4, 27, 68, 0.10)";

/**
 * Once stuck, a line of the reviews' top spreads its white across the whole width of the page, like the header above it
 * (a band behind it, from the left edge of the screen to the right one, measured: never wider, so no sideways scroll).
 * The shadow goes under the band. Switched by data attributes written during the scroll, so React never redraws the list
 * at that moment (that redraw is what made the sticking stutter).
 */
const stuckBandSx = {
  "&::before": {
    content: "\"\"",
    position: "absolute",
    // One pixel over each neighbour, so no seam shows between the bands with screen scaling.
    top: -1,
    bottom: -1,
    left: "var(--reviews-band-left, 0px)",
    width: "var(--reviews-band-width, 100%)",
    zIndex: -1,
    bgcolor: tokens.blanc,
    pointerEvents: "none",
    opacity: 0,
    transition: "opacity 120ms ease, box-shadow 120ms ease, transform 220ms cubic-bezier(0.2, 0, 0, 1)",
  },
  '&[data-band="on"]::before': { opacity: 1 },
  '&[data-shadow="on"]::before': { boxShadow: stuckShadow },
} as const;

/**
 * Reading down the reviews slides the stuck lines up under the tabs; the smallest scroll up brings them back.
 * The sticky boxes themselves never move (they are measured to know when they are stuck): their content and their
 * white band slide, and the box lets taps through while it is empty. `shift` is how far up they go.
 */
const slideAwaySx = (shift: string) =>
  ({
    "& > *": { transition: "transform 220ms cubic-bezier(0.2, 0, 0, 1)" },
    // Set on the line itself (not on the page or the section): only this line's style is recomputed when it toggles.
    '&[data-hide="on"]': {
      bgcolor: "transparent",
      pointerEvents: "none",
      "& > *, &::before": { transform: `translateY(calc(-1 * ${shift}))` },
    },
    "@media (prefers-reduced-motion: reduce)": { "& > *, &::before": { transition: "none" } },
  }) as const;

/** The white cards of the section: the header card and the empty state (the reviews use the same look). */
const cardSx = { bgcolor: tokens.blanc, borderRadius: tokens.radius.major, boxShadow: tokens.shadowCardSoft } as const;


/**
 * Avis (2026-12-04: the search back on the page): the title and Déposer un avis; the search with Filtres and the sort, sticky;
 * the suggested filters; the count with the active filters, sticky under the search; the first 3 reviews of that search,
 * then « Voir tous les avis », which opens all of them in the sheet (same search, filters and sort).
 */
export function ReviewsSection() {
  const t = useTranslations("Reviews");
  const tv = useTranslations("VarianteFinale.reviews");
  const { reviews, filters, setFilters, reviewSort, setReviewSort, panel, setPanel, panelAnchor } = useCertificate();
  const [reporting, setReporting] = useState<Review | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  // Opened from a sheet (2026-12-03, a profile's « Voir tous ses avis »): the back arrow returns to it, the × closes both.
  const [from, setFrom] = useState<{ onBack: () => void; onClose: () => void; backLabel: string } | null>(null);
  // « Tous les avis » opened from elsewhere (2026-12-02: a team profile's scores and « Voir plus d’avis »).
  useEffect(() => {
    const open = (event: Event) => {
      setFrom((event as CustomEvent).detail?.onBack ? (event as CustomEvent).detail : null);
      setAllOpen(true);
    };
    window.addEventListener("open-all-reviews", open);
    return () => window.removeEventListener("open-all-reviews", open);
  }, []);
  const list = useMemo(() => sortReviews(applyFilters(reviews, filters), reviewSort), [reviews, filters, reviewSort]);
  const total = formatCount(list.length);
  const sectionRef = useRef<HTMLElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  // Two sticky lines, plain CSS so they move exactly with the scroll: the search line stops under the header,
  // and the count with the active filters stops under the search line. Both leave with the end of the reviews.
  // The search line's height is handed to the second one as a CSS variable.
  useEffect(() => {
    const section = sectionRef.current;
    const toolbar = toolbarRef.current;
    if (!section || !toolbar) return;
    const write = () => {
      section.style.setProperty("--reviews-search-height", `${toolbar.offsetHeight}px`);
      // How far each stuck line slides up to hide under the tabs (its own height, the lines above it, and its shadow).
      const summaryHeight = summaryRef.current?.offsetHeight ?? 0;
      section.style.setProperty("--reviews-search-shift", `${toolbar.offsetHeight + 20}px`);
      section.style.setProperty("--reviews-summary-shift", `${toolbar.offsetHeight + summaryHeight + 20}px`);
      // The stuck lines' white band runs from the screen's left edge to its right edge (scrollbar excluded).
      section.style.setProperty("--reviews-band-left", `${-toolbar.getBoundingClientRect().left}px`);
      section.style.setProperty("--reviews-band-width", `${document.documentElement.clientWidth}px`);
    };
    const observer = new ResizeObserver(write);
    observer.observe(toolbar);
    if (summaryRef.current) observer.observe(summaryRef.current);
    observer.observe(document.documentElement);
    write();
    return () => observer.disconnect();
  }, []);

  // Notes which line is stuck, for the white band and the shadow under the lowest stuck one, and tells the header
  // (solid tabs). Written straight on the page as data attributes: no React state, so nothing redraws while scrolling.
  useEffect(() => {
    let frame = 0;
    // Hide after about 24 px down while stuck; show again after about 6 px up (so a small jitter does nothing).
    let lastY = window.scrollY;
    let travel = 0;
    let hidden = false;
    const update = () => {
      frame = 0;
      const toolbarEl = toolbarRef.current;
      const summaryEl = summaryRef.current;
      if (!toolbarEl || !summaryEl) return;
      const toolbar = toolbarEl.getBoundingClientRect();
      const summary = summaryEl.getBoundingClientRect();
      // Both read on screen (with any browser zoom or screen scaling), with a little slack for sub-pixel rounding.
      const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? tokens.headerHeight;
      const stuck = Math.abs(toolbar.top - headerBottom) <= 2;
      const summaryStuck = stuck && Math.abs(summary.top - toolbar.bottom) <= 2;
      const set = (el: HTMLElement, key: string, on: boolean) => {
        const value = on ? "on" : "off";
        if (el.dataset[key] !== value) el.dataset[key] = value;
      };
      set(toolbarEl, "band", stuck);
      set(toolbarEl, "shadow", stuck && !summaryStuck);
      set(summaryEl, "band", summaryStuck);
      set(summaryEl, "shadow", summaryStuck);
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      const typing = toolbarEl.contains(document.activeElement);
      if (!stuck || typing) hidden = false;
      else if (travel > 24) hidden = true;
      else if (travel < -6) hidden = false;
      set(toolbarEl, "hide", hidden);
      set(summaryEl, "hide", hidden && summaryStuck);
      // The tabs bar: solid while the search line is stuck under it, its own shadow back once the line has slid away.
      const nav = document.querySelector<HTMLElement>("header nav");
      if (nav) {
        set(nav, "reviewsStuck", stuck);
        set(nav, "reviewsSearchHidden", hidden);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
      const nav = document.querySelector<HTMLElement>("header nav");
      if (nav) {
        delete nav.dataset.reviewsStuck;
        delete nav.dataset.reviewsSearchHidden;
      }
    };
  }, []);

  return (
    <Box component="section" ref={sectionRef} aria-labelledby="reviews-heading" sx={{ ...cardSx, display: "flex", flexDirection: "column" }}>
      {/* One white Avis card: the title; the search line, sticky; the suggested filters; the count with the active filters; the reviews. */}
      <Box sx={{ px: { xs: 1.5, md: 3 }, pt: { xs: 1.5, md: 3 } }}>
        {/* Title, and on desktop « Résumer avec votre IA » on its right (2026-12-09; phones and tablets: at the foot). */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, minHeight: { md: 45 } }}>
          <Typography id="reviews-heading" component="h2" sx={{ fontSize: 16, fontWeight: 700, color: tokens.vertOs, letterSpacing: "0.8px", textTransform: "uppercase", lineHeight: "normal" }}>
            {t("eyebrow")}
          </Typography>
          <AskAiButton sx={{ display: { xs: "none", md: "inline-flex" }, width: "auto", flexShrink: 0 }} />
        </Box>
      </Box>

      {/* The search line scrolls with the page until it reaches the header, then stays there to the end of the reviews. */}
      <Box
        ref={toolbarRef}
        sx={{
          position: "sticky",
          top: "var(--certificate-header-height, 104px)",
          zIndex: 3,
          px: { xs: 1.5, md: 3 },
          pt: { xs: 1.25, md: 1.5 },
          pb: 0.5,
          bgcolor: tokens.blanc,
          ...stuckBandSx,
          ...slideAwaySx("var(--reviews-search-shift, 80px)"),
        }}
      >
        <ReviewSearchBar />
      </Box>

      {/* The suggested filters scroll on, under the search line. */}
      <Box sx={{ px: { xs: 1.5, md: 3 }, pt: 0.75, pb: { xs: 1.5, md: 2 } }}>
        <ReviewQuickChips page />
      </Box>

      {/* Under a thin line: the number of reviews found (opens them all) and every active filter as a removable chip
          (the person and the agency chosen in Réputation included). Sticky too: it stops right under the search line. */}
      <Box
        ref={summaryRef}
        sx={{
          position: "sticky",
          top: "calc(var(--certificate-header-height, 104px) + var(--reviews-search-height, 72px))",
          zIndex: 2,
          px: { xs: 1.5, md: 3 },
          pb: { xs: 1, md: 1.25 },
          bgcolor: tokens.blanc,
          ...stuckBandSx,
          ...slideAwaySx("var(--reviews-summary-shift, 140px)"),
        }}
      >
        <Box sx={{ borderTop: `1px solid ${tokens.grisMoyen1}`, pt: 1 }}>
          <ReviewFilterSummary onCount={() => setAllOpen(true)} />
        </Box>
      </Box>

      {/* Then the reviews, each an outlined card close to the edges (8 px on phones, 16 px on desktop), and Afficher plus / moins. */}
      <Box sx={{ p: { xs: 1.5, md: 2 }, display: "flex", flexDirection: "column", gap: { xs: 1, md: 1.5 } }}>
        {list.slice(0, PAGE_SIZE).map((review) => (
          <ReviewCard key={review.id} review={review} onReport={setReporting} outlined inlineDetails />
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

        {/* Every button at the foot (2026-12-02): side by side on the right from tablets, one under the other on phones.
            2026-12-09: phones and tablets start with « Résumer avec votre IA »; « Déposer un avis » is here on desktop too (2026-12-09: without « Demander à »). */}
        {/* 2026-12-14: tablets give « Résumer avec votre IA » its own full line (its logos need the room), the two CTAs under it. */}
        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, flexWrap: { sm: "wrap" }, justifyContent: "flex-end", gap: { xs: 1, sm: 1.5 }, mt: 0.5 }}>
          <AskAiButton sx={{ display: { md: "none" }, width: "100%" }} />
          {list.length > PAGE_SIZE && (
            <CtaButton variant="secondary" onClick={() => setAllOpen(true)} aria-haspopup="dialog" sx={endButtonSx}>
              Voir tous les avis ({total})
            </CtaButton>
          )}
          <CtaButton onClick={() => setPanel("reviewRequest")} sx={{ width: { xs: "100%", sm: "auto" }, px: 2.5 }}>
            {t("requestSurvey")}
          </CtaButton>
        </Box>
      </Box>

      <FiltersSheet />
      {/* Trier par: a dropdown under the sort button on desktop, a bottom sheet on phones, with chips like the filters. One tap applies and closes. */}
      <SortSheet<ReviewSort>
        open={panel === "sort"}
        onClose={() => setPanel(null)}
        anchorEl={panelAnchor}
        value={reviewSort}
        onChange={setReviewSort}
        groups={sortGroups.map((group) => ({ title: tv(`sortGroups.${group.key}`), options: group.sorts.map((value) => ({ value, label: tv(`sortShort.${value}`) })) }))}
      />
      <AllReviewsSheet
        open={allOpen}
        onClose={() => {
          setAllOpen(false);
          from?.onClose();
          setFrom(null);
        }}
        onBack={from ? () => {
          setAllOpen(false);
          from.onBack();
          setFrom(null);
        } : undefined}
        backLabel={from?.backLabel}
        onReport={setReporting}
      />
      <ReportSheet review={reporting} onClose={() => setReporting(null)} />
    </Box>
  );
}
