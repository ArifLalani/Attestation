"use client";

import Box from "@mui/material/Box";
import { ReviewsSection } from "@/variants/finale/components/reviews/ReviewsSection";
import { getAgency } from "@/data/agencies";
import { useEffect, useMemo, useState } from "react";
import { useScrollSpy } from "@/lib/hooks";
import { tokens } from "@/theme/theme";
import { AppHeader, contentColumnSx } from "./AppHeader";
import { BusinessCard } from "./BusinessCard";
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
import { buildCase, CaseProvider } from "@/variants/finale/cases";

const sectionSx = {
  display: "flex",
  flexDirection: "column",
  // The same space between every section: 16 px on phones, 24 px on desktop (as between the groups).
  gap: { xs: 2, md: 3 },
  // 16 px under the pinned bar, whatever its height (96 px on phones, 64 px on desktop).
  scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`,
} as const;

/**
 * Opened from a link to its reviews (2026-11-30, a group's agency sheet): #avis lands on the reviews;
 * #avis-controles lands on them with the controlled reviews only and the Avis Contrôlés score.
 */
function OpenFromLink() {
  const { setFilters, setScoreView, goToSection } = useCertificate();
  useEffect(() => {
    const hash = window.location.hash;
    if (hash !== "#avis" && hash !== "#avis-controles") return;
    if (hash === "#avis-controles") {
      setFilters({ ...emptyFilters, type: "controle" });
      setScoreView("controle");
    }
    // #avis-controles opens « Tous les avis » on them (2026-12-02: the page keeps its 3 latest reviews).
    const timer = window.setTimeout(() => (hash === "#avis-controles" ? window.dispatchEvent(new CustomEvent("open-all-reviews")) : goToSection("avis")), 300);
    return () => window.clearTimeout(timer);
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
      <AppHeader active={active as SectionId} onSelect={goToSection} />
      <Box component="main" sx={{ ...contentColumnSx, px: 1.5, pt: { xs: 2, md: 3 }, pb: 2 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 2, md: 3 }, minWidth: 0 }}>
          <Box id="synthese" sx={sectionSx}>
            <BusinessCard />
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
