"use client";

import Box from "@mui/material/Box";
import { ReviewsSection } from "@/variants/finale-blanc/components/reviews/ReviewsSection";
import { getAgency } from "@/data/agencies";
import { useEffect, useMemo, useState } from "react";
import { useScrollSpy } from "@/lib/hooks";
import { tokens } from "@/theme/theme";
import { AppHeader, contentColumnSx } from "./AppHeader";
import { HeroBand } from "./HeroBand";
import GlobalStyles from "@mui/material/GlobalStyles";
import { CertificateProvider, emptyFilters, sectionIds, useCertificate, type SectionId } from "@/components/certificate/CertificateContext";
import { ReputationCard } from "./ReputationCard";
import { TeamSection } from "./TeamSection";
import { AgenciesSection } from "./AgenciesSection";
import type { AgencyListMode } from "./GroupAgencies";
import { QualitySection } from "./QualitySection";
import { BusinessPitch } from "./BusinessPitch";
import { AskYourAi } from "./AskYourAi";
import { NoReviewsCard } from "./NoReviewsCard";
import { CaseShortcuts } from "./CaseShortcuts";
import { CertificateFooter } from "./CertificateFooter";
import { CertificateActions } from "./CertificateActions";
import { buildCase, CaseProvider } from "@/variants/finale-blanc/cases";

/**
 * Version blanche (2026-12-03): the page on white, without cards. Each block of a section loses its card (background, shadow,
 * corners and side padding) and is set apart by generous spacing and a thin line above it; the section titles (eyebrow and
 * heading) are the only markers. The hero is a band across the whole width, above the column.
 */
const flatSx = {
  "& #synthese > *, & #avis > *, & #agences > *, & #qualite > *": {
    bgcolor: "transparent !important", boxShadow: "none !important", borderRadius: "0 !important",
    px: "0 !important", pt: { xs: "32px !important", md: "56px !important" }, pb: "0 !important",
    borderTop: `1px solid ${tokens.grisMoyen1}`,
  },
  // « Vous êtes une entreprise ? »: a banner, it keeps its corners; the space and the line go above it, outside.
  "& #qualite > section[aria-labelledby='business-pitch-title']": { borderRadius: "20px !important", pt: "0 !important", borderTop: "none", mt: { xs: 1, md: 2 } },
  // The first block under the hero needs no line.
  "& #synthese > *:first-of-type": { borderTop: "none", pt: { xs: "24px !important", md: "24px !important" } },
} as const;

const sectionSx = {
  display: "flex",
  flexDirection: "column",
  // The same space between every section: 16 px on phones, 24 px on desktop (as between the groups).
  gap: { xs: 4, md: 7 },
  // 16 px under the pinned bar, whatever its height (96 px on phones, 64 px on desktop).
  scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`,
} as const;

/**
 * Opened from a link to its reviews (2026-11-30, a group's agency sheet): #avis lands on the reviews;
 * #avis-controles lands on them with the controlled reviews only and the Avis Contrôlés score.
 */
function OpenFromLink() {
  const { setFilters, setScoreView } = useCertificate();
  useEffect(() => {
    const hash = window.location.hash;
    if (hash !== "#avis" && hash !== "#avis-controles") return;
    if (hash === "#avis-controles") {
      setFilters({ ...emptyFilters, type: "controle" });
      setScoreView("controle");
    }
    // #avis-controles opens « Tous les avis » on them (2026-12-02: the page keeps its 3 latest reviews).
    if (hash === "#avis-controles") {
      const timer = window.setTimeout(() => window.dispatchEvent(new CustomEvent("open-all-reviews")), 300);
      return () => window.clearTimeout(timer);
    }
    // #avis (« Voir sa page » from another agency, 2026-12-02): land on Les avis and stay there while the page settles. The fonts
    // and the hero photo change the heights above after the first jump, and a tab opened in the background cannot run a smooth
    // scroll; so the jump waits until the tab is visible and is redone for 2 s, until the visitor scrolls themselves.
    let stopped = false;
    const stop = () => { stopped = true; };
    const land = () => {
      const target = document.getElementById("avis");
      if (stopped || !target || document.hidden) return;
      // The section's own scroll margin keeps it under the pinned bar, as with the tabs.
      target.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const timers = [100, 400, 900, 1500, 2000].map((delay) => window.setTimeout(land, delay));
    const onVisible = () => { if (!document.hidden) window.setTimeout(land, 50); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export function CertificatePage({ agencyId, caseSlug }: { agencyId: string; caseSlug?: string }) {
  // A use case (/finale/cas/<slug>) swaps in its demo client and data.
  const useCase = useMemo(() => (caseSlug ? buildCase(caseSlug) : null), [caseSlug]);
  const agency = useCase?.agency ?? getAgency(agencyId)!;
  // The scroll spy and the jumps to a section follow the real height of the pinned bar.
  const [headerHeight, setHeaderHeight] = useState<number>(tokens.headerHeight);
  const [agencyListMode, setAgencyListMode] = useState<AgencyListMode>(null);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const observer = new ResizeObserver(() => setHeaderHeight(header.offsetHeight));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  const dataset = useCase?.dataset;
  // Case 5 (no team) and Case 3 (a one-person company, 2026-11-27): no Team section.
  const hasTeam = !dataset || dataset.team.length > 1;
  const hasReviews = !dataset || dataset.reviews.length > 0;
  const { active, goTo } = useScrollSpy(sectionIds, headerHeight + 16);
  const goToSection = goTo as (id: SectionId) => void;

  return (
    <CaseProvider value={useCase}>
    <CertificateProvider agency={agency} goToSection={goToSection} dataset={useCase?.dataset} initialSort="recent">
      <CaseShortcuts />
      <OpenFromLink />
      <GlobalStyles styles={{ body: { backgroundColor: tokens.blanc } }} />
      <AppHeader active={active as SectionId} onSelect={goToSection} />
      {/* The hero: a band across the whole width (2026-12-03), the storefront photo edge to edge. */}
      <HeroBand />
      <Box component="main" sx={{ ...contentColumnSx, px: { xs: 2, md: 3 }, pt: 0, pb: { xs: 4, md: 7 }, ...flatSx }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 4, md: 7 }, minWidth: 0 }}>
          <Box id="synthese" sx={sectionSx}>
            {/* No reviews yet (Case 7): one card explains the label instead of Réputation and the reviews. */}
            {hasReviews ? <ReputationCard agencyOpen={agencyListMode === "reputation"} onOpenAgencies={() => setAgencyListMode("reputation")} /> : <NoReviewsCard />}
          </Box>
          <Box id="avis" sx={sectionSx}>
            {hasReviews && <ReviewsSection />}
          </Box>
          <Box id="agences" sx={sectionSx}>
            <AgenciesSection listMode={agencyListMode} onListModeChange={setAgencyListMode} />
            {/* Case 5 (no team) and Case 3 (one person): no Team section. */}
            {hasTeam && <TeamSection />}
          </Box>
          <Box id="qualite" sx={sectionSx}>
            <QualitySection />
            {/* 2026-12-02: ask an AI about this agency, after Démarche Qualité and before Vous êtes une entreprise ?. */}
            <AskYourAi />
            <BusinessPitch />
          </Box>
        </Box>
      </Box>
      <CertificateFooter />
      <CertificateActions />
    </CertificateProvider>
    </CaseProvider>
  );
}
