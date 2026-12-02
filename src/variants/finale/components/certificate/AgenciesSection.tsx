"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import ChevronRight from "@mui/icons-material/ChevronRight";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { FigmaIcon } from "@/variants/finale/components/ui/FigmaIcon";
import { CtaButton } from "@/variants/finale/components/ui/CtaButton";
import type { Agency } from "@/data/types";
import { formatCount, formatScore } from "@/lib/format";
import { isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import { HoursSheet } from "./HoursSheet";
import { OpenStatus } from "./OpenStatus";
import { CardTitle } from "./ReputationCard";
import { useCaseData } from "@/variants/finale/cases";
import { GroupAgencies } from "./GroupAgencies";

/** Pins carry a letter for the first five agencies only (A to E). */
const LETTERS = 5;

const AgencyMap = dynamic(() => import("./AgencyMap"), { ssr: false });
/** The agency's letter, in the colours of its pin on the map: navy once selected, light blue otherwise. */
function AgencyLetter({ index, active, size = 28 }: { index: number; active?: boolean; size?: number }) {
  if (index >= LETTERS) return null;
  return <Box aria-hidden sx={{ width: size, height: size, display: "grid", placeItems: "center", borderRadius: "50%", bgcolor: active ? tokens.bleuFonce : tokens.bleu10, color: active ? tokens.blanc : tokens.bleuFonce, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{String.fromCharCode(65 + index)}</Box>;
}

/**
 * 2026-12-02: the agency's details as list lines, like the hero's on desktop: an icon, the label (a grey detail after it),
 * a chevron at the end, a thin divider under each line instead of a box around it.
 */
const infoLineSx = {
  width: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: 1.25,
  py: 1.5,
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: 15,
  lineHeight: 1.35,
  color: tokens.bleuFonce,
  textDecoration: "none",
  borderBottom: `1px solid ${tokens.grisMoyen1}`,
  "&:last-of-type": { borderBottom: "none" },
  "& .line-label": { flex: 1, minWidth: 0, overflowWrap: "anywhere" },
  "& .line-detail": { color: "#456379" },
  "& .line-icon": { fontSize: 20, flexShrink: 0, color: tokens.bleuFonce },
  "& .line-chevron": { flexShrink: 0, fontSize: 18, color: "#456379", transition: "transform 150ms ease" },
  "&:hover .line-label": { textDecoration: "underline", textUnderlineOffset: "3px" },
  "&:hover .line-chevron": { transform: "translateX(2px)" },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2, borderRadius: "4px" },
} as const;

function LineChevron() {
  return <ChevronRight aria-hidden className="line-chevron" />;
}

/** The open/closed line of the agency shown; it opens the Horaires sheet (today, the week, holidays and other exceptions). */
function OpeningHours({ agency }: { agency: Agency }) {
  const th = useTranslations("Hours");
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonBase onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={th("open")} sx={{ ...infoLineSx, "& > [role=status]": { flex: 1, minWidth: 0, gap: 1.25, fontSize: 15, lineHeight: 1.35 } }}>
        <OpenStatus hours={agency.hours} split clock />
        <LineChevron />
      </ButtonBase>
      <HoursSheet agency={agency} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** A group (Case 10): the list of its agencies right away. Otherwise one location shown beside the map. */
export function AgenciesSection(props: React.ComponentProps<typeof GroupAgencies>) {
  const { useCase } = useCaseData();
  return useCase?.group ? <GroupAgencies {...props} /> : <LocationAgencies />;
}

/**
 * Nos Agences on an agency's page. 2026-12-02: the network only on the map (no « Voir mon réseau », no list sheet, no agency
 * cards, no photos): the other locations are pins, and tapping one shows its details in the lines beside the map.
 */
function LocationAgencies() {
  const t = useTranslations("Agencies");
  const tv = useTranslations("VarianteFinale.agencies");
  const { agency, goToSection, setFilters } = useCertificate();
  const { sector, agencyById, datasetFor, useCase } = useCaseData();
  const [selectedId, setSelectedId] = useState(agency.id);
  const [mapVisible, setMapVisible] = useState(false);
  const mapContainer = useRef<HTMLDivElement>(null);
  const locations = useMemo(() => [agency, ...agency.sisterAgencyIds.map(agencyById).filter((item): item is Agency => Boolean(item))], [agency, agencyById]);
  const summaries = useMemo(() => new Map(locations.map((location) => [location.id, summarize(reviewsForScore(datasetFor(location).reviews, "controle"))])), [locations, datasetFor]);
  // Case 6: a single location. Case 9: more than 5.
  const single = locations.length === 1;
  const many = locations.length > LETTERS;
  // The score shown on each pin (hidden under the publication threshold).
  const scores = useMemo(() => Object.fromEntries(locations.map((location) => {
    const stats = summaries.get(location.id)!;
    return [location.id, isPublic(stats.count, location.publicThreshold) ? stats.average : null];
  })), [locations, summaries]);
  const selected = locations.find((location) => location.id === selectedId) ?? agency;
  const selectedIndex = locations.indexOf(selected);
  const globalSummary = useMemo(() => summarize(datasetFor(selected).reviews), [selected, datasetFor]);
  const isCurrent = selected.id === agency.id;
  const reviewLink = isCurrent ? undefined : {
    // A Nestenn agency (Case 10) has its own page; the demo agencies use the normal one.
    href: `${useCase?.pageOf?.(selected) ?? `/fr-fr/variantes/finale/${selected.id}`}#avis`,
    ...(!useCase?.pageOf?.(selected) && { target: "_blank", rel: "noopener" }),
  };

  // The WebGL map is below the reviews; load it only as the visitor approaches it.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setMapVisible(true); observer.disconnect(); }
    }, { rootMargin: "300px" });
    if (mapContainer.current) observer.observe(mapContainer.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Box component="section" id="nos-agences" aria-labelledby="agencies-title" sx={{ scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`, bgcolor: tokens.blanc, borderRadius: "20px", boxShadow: tokens.shadowCard, px: { xs: 1.5, md: 2 }, py: { xs: 1.5, md: 2 }, display: "flex", flexDirection: "column", gap: 2 }}>
      {/* An agency's page (2026-11-30): « Notre agence » (« Notre établissement »…), even with other agencies in its network. */}
      <CardTitle id="agencies-title" eyebrow={sector.ourPlace} heading={t("heading")} />
      <Typography sx={{ fontSize: 14, color: tokens.gris }}>
        {single
          ? "Retrouvez l’adresse, les horaires et l’itinéraire."
          : sector.place === "agence"
            ? `Trouvez l’agence ${agency.name} la plus proche de chez vous : touchez un point sur la carte.`
            : `Trouvez l’établissement ${agency.name} le plus proche de chez vous : touchez un point sur la carte.`}
      </Typography>
      {/* The map on the left, the agency's lines on the right (under the map on phones).
          From 1200 px the two columns match Démarche Qualité below (two equal halves, 32 px apart), so their edges line up. */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.35fr) minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" }, columnGap: { xs: 2, lg: 4 }, rowGap: 2, alignItems: "stretch" }}>
        <Box ref={mapContainer} role="region" aria-label={t("mapLabel")} sx={{ height: { xs: 300, sm: 360, md: "auto" }, position: { md: "relative" }, "& > *": { position: { md: "absolute !important" }, inset: { md: 0 } }, borderRadius: { xs: "12px", sm: "16px" }, overflow: "hidden", bgcolor: tokens.grisClair2, border: `1px solid ${tokens.grisMoyen1}` }}>
          {mapVisible ? <AgencyMap agencies={locations} selectedId={selected.id} onSelect={setSelectedId} scores={scores} letters={!single} cluster={many} /> : <Box sx={{ height: "100%", display: "grid", placeItems: "center", fontSize: 14, color: tokens.gris }}>{t("mapLoading")}</Box>}
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0, px: { xs: 0.5, md: 0 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, pb: 0.5 }}>
            {!single && <AgencyLetter index={selectedIndex} active size={32} />}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography component="h3" aria-live="polite" sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>{selected.name} · {selected.city}</Typography>
              {/* Another pin is chosen: a way back to this page's agency (phones: a link under the name). */}
              {!isCurrent && (
                <ButtonBase onClick={() => setSelectedId(agency.id)} sx={{ display: { xs: "inline-flex", md: "none" }, mt: 0.25, fontFamily: "inherit", fontSize: 13, fontWeight: 600, color: tokens.bleu600, "&:hover": { textDecoration: "underline" } }}>
                  Revenir à {agency.city}
                </ButtonBase>
              )}
            </Box>
            {/* Desktop (2026-12-02): a secondary button on the right of the name. */}
            {!isCurrent && (
              <CtaButton variant="secondary" icon={null} onClick={() => setSelectedId(agency.id)} sx={{ display: { xs: "none", md: "inline-flex" }, width: "auto", flexShrink: 0, px: 2 }}>
                Revenir à {agency.city}
              </CtaButton>
            )}
          </Box>

          <ButtonBase
            component="a"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selected.address)}`}
            target="_blank"
            rel="noopener"
            aria-label={t("addressMapsLink", { address: selected.address })}
            sx={infoLineSx}
          >
            <PlaceOutlined aria-hidden className="line-icon" />
            <Box component="span" className="line-label">{selected.address.replace(/, France$/, "")}</Box>
            <LineChevron />
          </ButtonBase>
          <OpeningHours key={`hours-${selected.id}`} agency={selected} />
          <ButtonBase component="a" href={`tel:${selected.phone.replace(/\s/g, "")}`} sx={infoLineSx}>
            <PhoneOutlined aria-hidden className="line-icon" />
            <Box component="span" className="line-label">Appeler<Box component="span" className="line-detail"> · {selected.phone}</Box></Box>
            <LineChevron />
          </ButtonBase>
          <ButtonBase component="a" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.address)}`} target="_blank" rel="noopener" sx={infoLineSx}>
            <DirectionsOutlined aria-hidden className="line-icon" />
            <Box component="span" className="line-label">Itinéraire<Box component="span" className="line-detail"> · Google Maps</Box></Box>
            <LineChevron />
          </ButtonBase>
          {/* No reviews yet (Case 3): no « Tous les avis (0) » line. */}
          {globalSummary.count > 0 && (
            <ButtonBase
              {...(reviewLink ? { component: "a" as const, ...reviewLink } : {})}
              onClick={isCurrent ? () => {
                setFilters(emptyFilters);
                goToSection("avis");
              } : undefined}
              sx={infoLineSx}
            >
              <Box component="span" className="line-icon" sx={{ display: "inline-flex" }}><FigmaIcon name="rv-all" size={20} /></Box>
              <Box component="span" className="line-label" sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0.75 }}>
                {isPublic(globalSummary.count, selected.publicThreshold) && globalSummary.average !== null && (
                  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontWeight: 600 }}>
                    {formatScore(globalSummary.average)}
                    <FigmaIcon name="star-small" />
                  </Box>
                )}
                {tv("globalReviews", { count: formatCount(globalSummary.count) })}
              </Box>
              <LineChevron />
            </ButtonBase>
          )}
        </Box>
      </Box>
    </Box>
  );
}
