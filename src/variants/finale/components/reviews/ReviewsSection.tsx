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
import { emptyFilters, sortReviews, type ReviewSort } from "@/lib/reviewFilters";
import { tokens } from "@/theme/theme";
import { FiltersSheet } from "./FiltersSheet";
import { ReportSheet } from "./ReportSheet";
import { ReviewCard } from "./ReviewCard";
import { AllReviewsSheet } from "./AllReviewsSheet";
import { formatCount } from "@/lib/format";
import { CardTitle } from "@/variants/finale/components/certificate/ReputationCard";
import { ActiveChip } from "@/variants/finale/components/ui/FilterChip";
import { StaffAvatar } from "@/variants/finale/components/ui/StaffAvatar";
import { AgencyAvatar } from "@/variants/finale/components/certificate/AgencyChooser";
import { useCaseData } from "@/variants/finale/cases";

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
  const { reviews, team, filters, setFilters, reviewSort, setReviewSort, panel, setPanel, panelAnchor } = useCertificate();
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
  // The page always shows the 3 latest reviews (2026-12-02): the filters and the sort only change « Tous les avis ». One
  // exception: the person chosen in Réputation (or a profile) — then their 3 latest, their name in the line and their chip.
  const person = team.find((member) => member.id === filters.collaboratorId);
  // A group's agency chosen in Réputation (2026-12-03) works like a person: its 3 latest reviews, its name in the line, its chip.
  const { agencyById, agencyName } = useCaseData();
  const placeId = filters.agencyId;
  const place = placeId ? agencyById(placeId) : undefined;
  const placeLabel = placeId ? agencyName(placeId) ?? placeId : undefined;
  const list = useMemo(
    () => sortReviews(reviews.filter((review) => (!person || review.collaboratorId === person.id) && (!placeId || review.agencyId === placeId)), "recent"),
    [reviews, person, placeId],
  );
  const total = formatCount(list.length);
  const ofName = (name: string) => `${/^[aeiouyhàâéèêîïôû]/i.test(name) ? "d’" : "de "}${name}`;
  const whose = [person?.name, placeLabel].filter(Boolean).join(" · ");
  const of = whose ? `${total} avis ${ofName(whose)}` : `${total} avis`;
  const lead = list.length > PAGE_SIZE ? `Les ${PAGE_SIZE} derniers des ${of}, du plus récent au plus ancien.` : list.length > 1 ? `Les ${of}, du plus récent au plus ancien.` : "";


  return (
    <Box component="section" aria-labelledby="reviews-heading" sx={{ ...cardSx, display: "flex", flexDirection: "column" }}>
      {/* One white Avis card (2026-12-02: a preview of the latest reviews): the title and a line saying which reviews these
          are, the 3 latest reviews, then « Voir tous les avis » and Déposer un avis. */}
      <Box sx={{ px: { xs: 1.5, md: 3 }, pt: { xs: 1.5, md: 3 }, display: "flex", flexDirection: "column", gap: 1 }}>
        {/* Desktop (2026-12-03): « Demander à déposer un avis » back at the top, on the right of the title. */}
        <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2 }}>
          <CardTitle id="reviews-heading" eyebrow={t("eyebrow")} heading="Ce que nos clients disent en ce moment" />
          <CtaButton onClick={() => setPanel("reviewRequest")} sx={{ display: { xs: "none", md: "inline-flex" }, width: "auto", flexShrink: 0, px: 2.5 }}>
            {t("leaveReview")}
          </CtaButton>
        </Box>
        {lead && <Typography sx={{ fontSize: 14, lineHeight: 1.5, color: tokens.gris }}>{lead}</Typography>}
        {(person || placeLabel) && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {/* The name opens their profile; the × goes back to every review (and to the whole team in Réputation). */}
            {person && (
            <ActiveChip
              label={person.name}
              avatar={<StaffAvatar person={person} size={24} />}
              onRemove={() => setFilters({ ...filters, collaboratorId: undefined })}
              removeLabel={`Retirer le filtre ${person.name}`}
              onOpen={() => window.dispatchEvent(new CustomEvent("open-collaborator", { detail: { id: person.id }, cancelable: true }))}
              openLabel={`Voir le profil de ${person.name}`}
            />
            )}
            {/* The agency: its name opens its sheet; the × goes back to every agency (in Réputation too). */}
            {placeLabel && (
              <ActiveChip
                label={placeLabel}
                avatar={<AgencyAvatar agency={place} network={!place} size={24} />}
                onRemove={() => setFilters({ ...filters, agencyId: undefined })}
                removeLabel={`Retirer le filtre ${placeLabel}`}
                onOpen={place ? () => window.dispatchEvent(new CustomEvent("open-agency", { detail: { id: place.id }, cancelable: true })) : undefined}
                openLabel={`Voir ${placeLabel}`}
              />
            )}
          </Box>
        )}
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

        {/* Every button at the foot (2026-12-02): side by side on the right from tablets, one under the other on phones. */}
        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "flex-end", gap: { xs: 1, sm: 1.5 }, mt: 0.5 }}>
          {list.length > PAGE_SIZE && (
            <CtaButton variant="secondary" onClick={() => setAllOpen(true)} aria-haspopup="dialog" sx={endButtonSx}>
              Voir tous les avis ({total})
            </CtaButton>
          )}
          {/* Phones and tablets: at the foot, with Voir tous les avis. */}
          <CtaButton onClick={() => setPanel("reviewRequest")} sx={{ display: { md: "none" }, width: { xs: "100%", sm: "auto" }, px: 2.5 }}>
            {t("leaveReview")}
          </CtaButton>
        </Box>
      </Box>

      <FiltersSheet />
      {/* Trier par: its own side sheet on desktop, a bottom sheet on phones, with chips like the filters. One tap applies and closes. */}
      <SortSheet<ReviewSort>
        side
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
