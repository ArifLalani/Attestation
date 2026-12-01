"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import HubOutlined from "@mui/icons-material/HubOutlined";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { normalize } from "@/lib/assistant";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";
import { ChipRow, CountChip, ListSearchBar, LoadMore, SheetTitle, sortList, useContinuousCount, type ListSort } from "@/variants/finale/components/ui/ListToolbar";
import { CtaButton } from "@/variants/finale/components/ui/CtaButton";
import { FigmaIcon } from "@/variants/finale/components/ui/FigmaIcon";
import type { Agency } from "@/data/types";
import { formatCount, formatScore } from "@/lib/format";
import { isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import { AgencyPhotos } from "./AgencyPhotos";
import { HoursSheet } from "./HoursSheet";
import { OpenStatus, StatusClock } from "./OpenStatus";
import { CardTitle } from "./ReputationCard";
import { parentGroupFor, useCaseData } from "@/variants/finale/cases";
import { GroupAgencies } from "./GroupAgencies";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import { Chevron } from "@/variants/finale/components/ui/Chevron";

/** A line of the « Nos agences » sheet; the agency shown on the map has a light blue background. */
const locationRowSx = (active: boolean) => ({
  width: "100%",
  justifyContent: "flex-start",
  alignItems: "center",
  gap: 1.5,
  px: 2,
  py: 1.25,
  textAlign: "left" as const,
  borderBottom: `1px solid ${tokens.grisMoyen1}`,
  bgcolor: active ? tokens.bleu10 : "transparent",
  "&:hover": { bgcolor: active ? tokens.bleu10 : tokens.bleu5 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 },
});
/** Pins and cards carry a letter for the first five agencies only (A to E). */
const LETTERS = 5;

const AgencyMap = dynamic(() => import("./AgencyMap"), { ssr: false });
/** The agency's letter, in the colours of its pin on the map: navy once selected, light blue otherwise. */
function AgencyLetter({ index, active, size = 28 }: { index: number; active?: boolean; size?: number }) {
  if (index >= LETTERS) return null;
  return <Box aria-hidden sx={{ width: size, height: size, display: "grid", placeItems: "center", borderRadius: "50%", bgcolor: active ? tokens.bleuFonce : tokens.bleu10, color: active ? tokens.blanc : tokens.bleuFonce, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{String.fromCharCode(65 + index)}</Box>;
}


const agencyActionSx = {
  textAlign: "left",
  "&:focus-visible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 },
} as const;

/** The same icons as the hero card: outlined, 20 px, navy. */
const agencyIconSx = { fontSize: 20, flexShrink: 0, color: tokens.bleuFonce } as const;

const agencyActionLabelSx = { flex: 1, minWidth: 0, overflowWrap: "anywhere" } as const;

/** The open/closed line of the agency shown; it opens the Horaires sheet (today, the week, holidays and other exceptions). */
function OpeningHours({ agency }: { agency: Agency }) {
  const th = useTranslations("Hours");
  const [open, setOpen] = useState(false);
  return (
    <>
      <CtaButton variant="secondary" icon="icon-right-arrow" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={th("open")} sx={agencyActionSx}>
        <StatusClock hours={agency.hours} />
        <Box sx={agencyActionLabelSx}><OpenStatus hours={agency.hours} split /></Box>
      </CtaButton>
      <HoursSheet agency={agency} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** A group (Case 10): the list of its agencies right away. Otherwise one location shown beside the map. */
export function AgenciesSection(props: React.ComponentProps<typeof GroupAgencies>) {
  const { useCase } = useCaseData();
  return useCase?.group ? <GroupAgencies {...props} /> : <LocationAgencies />;
}

/** Nos Agences in option B's layout (map, agency card beside it, the agencies as photo cards) in H's look, with option C's score pins. */
function LocationAgencies() {
  const t = useTranslations("Agencies");
  const tv = useTranslations("VarianteFinale.agencies");
  const { agency, goToSection, setFilters } = useCertificate();
  const { sector, agencyById, datasetFor, useCase } = useCaseData();
  const parentGroup = parentGroupFor(agency, useCase);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ListSort>("az");
  const [selectedId, setSelectedId] = useState(agency.id);
  const [allOpen, setAllOpen] = useState(false);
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
  // The sheet: a search over the name, city and address; A → Z by default, this page's agency first in a name sort.
  const words = normalize(query).split(" ").filter(Boolean);
  const found = words.length ? locations.filter((location) => words.every((word) => normalize(`${location.name} ${location.city} ${location.address}`).includes(word))) : locations;
  const matches = sortList(found, sort, (location) => location.city, (location) => scores[location.id] ?? null, (location) => location.id === agency.id);
  const [listCount, moreList] = useContinuousCount(`${allOpen}|${query}|${sort}`);
  const selected = locations.find((location) => location.id === selectedId) ?? agency;
  const selectedIndex = locations.indexOf(selected);
  const globalSummary = useMemo(() => summarize(datasetFor(selected).reviews), [selected, datasetFor]);
  const isCurrent = selected.id === agency.id;
  const reviewLink = isCurrent ? undefined : {
    // A Nestenn agency (Case 10) has its own page; the demo agencies use the normal one.
    href: `${useCase?.pageOf?.(selected) ?? `/fr-fr/variantes/finale/${selected.id}`}#avis`,
    ...(!useCase?.pageOf?.(selected) && { target: "_blank", rel: "noopener" }),
  };

  const selectAgency = (id: string) => {
    setSelectedId(id);
  };
  // From the sheet: shown on the map and in the card, the sheet closes and the section comes into view.
  const pickFromList = (id: string) => {
    setSelectedId(id);
    setAllOpen(false);
    window.setTimeout(() => document.getElementById("nos-agences")?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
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
            ? `Trouvez l’agence ${agency.name} la plus proche de chez vous.`
            : `Trouvez l’établissement ${agency.name} le plus proche de chez vous.`}
      </Typography>
      {/* Option B's layout: the map on the left, the agency card on the right. The two share the row's height,
          so the map grows when the week of hours opens. On phones the card sits under the map.
          2026-11-27: the card hugs its content and the map takes the card's height (no 420 px floor, so a card without photos stays short). */}
      {/* From 1200 px the two columns match Démarche Qualité below (two equal halves, 32 px apart), so their edges line up. */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.35fr) minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" }, columnGap: { xs: 2, lg: 4 }, rowGap: 2, alignItems: "stretch" }}>
        <Box ref={mapContainer} role="region" aria-label={t("mapLabel")} sx={{ height: { xs: 300, sm: 360, md: "auto" }, minHeight: { md: 340 }, borderRadius: { xs: "12px", sm: "16px" }, overflow: "hidden", bgcolor: tokens.grisClair2, border: `1px solid ${tokens.grisMoyen1}` }}>
          {mapVisible ? <AgencyMap agencies={locations} selectedId={selected.id} onSelect={selectAgency} scores={scores} letters={!single} cluster={many} /> : <Box sx={{ height: "100%", display: "grid", placeItems: "center", fontSize: 14, color: tokens.gris }}>{t("mapLoading")}</Box>}
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25, minWidth: 0, bgcolor: tokens.blanc }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            {!single && <AgencyLetter index={selectedIndex} active size={32} />}
            <Typography component="h3" aria-live="polite" sx={{ flex: 1, minWidth: 0, fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>{selected.name} · {selected.city}</Typography>
          </Box>

          {/* Case 6: a single location, the phone and Itinéraire come first, side by side. */}
          {single && (
            <Box sx={{ display: "flex", gap: 1, "& > *": { flex: "1 1 0", minWidth: 0 } }}>
              <CtaButton icon={null} href={`tel:${selected.phone.replace(/\s/g, "")}`} sx={{ gap: 1 }}>
                <PhoneOutlined aria-hidden sx={{ fontSize: 20 }} />
                Appeler
              </CtaButton>
              <CtaButton variant="secondary" icon={null} href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(selected.address)}`} target="_blank" rel="noopener" sx={{ gap: 1 }}>
                <DirectionsOutlined aria-hidden sx={{ fontSize: 20 }} />
                Itinéraire
              </CtaButton>
            </Box>
          )}

          {/* Case 8: no photos, no strip. */}
          {selected.photos.length > 0 && <AgencyPhotos key={selected.id} agency={selected} />}

          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            <CtaButton
              variant="secondary"
              icon="icon-right-arrow"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selected.address)}`}
              target="_blank"
              rel="noopener"
              aria-label={t("addressMapsLink", { address: selected.address })}
              sx={agencyActionSx}
            >
              <PlaceOutlined aria-hidden sx={agencyIconSx} />
              <Box component="span" sx={agencyActionLabelSx}>{selected.address}</Box>
            </CtaButton>
            {!single && (
              <CtaButton variant="secondary" icon="icon-right-arrow" href={`tel:${selected.phone.replace(/\s/g, "")}`} sx={agencyActionSx}>
                <PhoneOutlined aria-hidden sx={agencyIconSx} />
                <Box component="span" sx={agencyActionLabelSx}>{selected.phone}</Box>
              </CtaButton>
            )}
            <OpeningHours key={`hours-${selected.id}`} agency={selected} />
            {/* No reviews yet (Case 3): no « Tous les avis (0) » line. */}
            {globalSummary.count > 0 && (
            <CtaButton
              variant="secondary"
              icon="icon-right-arrow"
              {...reviewLink}
              onClick={isCurrent ? () => {
                setFilters(emptyFilters);
                goToSection("avis");
              } : undefined}
              sx={agencyActionSx}
            >
              <FigmaIcon name="rv-all" size={20} />
              <Box component="span" sx={{ ...agencyActionLabelSx, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0.75 }}>
                {isPublic(globalSummary.count, selected.publicThreshold) && globalSummary.average !== null && (
                  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25 }}>
                    {formatScore(globalSummary.average)}
                    <FigmaIcon name="star-small" />
                  </Box>
                )}
                {tv("globalReviews", { count: formatCount(globalSummary.count) })}
              </Box>
            </CtaButton>
            )}
          </Box>

          {/* 2026-11-30: every agency in a side sheet, as on a group's page (search, sort, a continuous list). */}
          {!single && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1, mt: { md: "auto" }, pt: 0.5 }}>
              <CtaButton variant="secondary" onClick={() => setAllOpen(true)} aria-haspopup="dialog" sx={{ px: 2 }}>
                {`Voir mon réseau (${formatCount(locations.length)})`}
              </CtaButton>
            </Box>
          )}
        </Box>
      </Box>

      <ResponsiveSheet side open={allOpen} onClose={() => setAllOpen(false)} title={<SheetTitle title={`Les ${sector.places}`} of={agency.name} />} closeLabel="Fermer" under header={
        <Box sx={{ px: 2, pt: 1.5, pb: 1, display: "flex", flexDirection: "column", gap: 1, borderBottom: `1px solid ${tokens.grisMoyen1}`, flexShrink: 0 }}>
          <ListSearchBar compact value={query} onChange={setQuery} placeholder="Rechercher une ville, une adresse…" label={`Rechercher dans les ${locations.length} ${sector.places}`} controls="all-locations" sort={sort} onSort={setSort} />
          <ChipRow>
            <CountChip>{formatCount(matches.length)} {matches.length > 1 ? sector.places : sector.place}</CountChip>
          </ChipRow>
        </Box>
      }>
        <Box id="all-locations" component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {parentGroup && (
            <li>
              <ButtonBase href={parentGroup.href} sx={locationRowSx(false)}>
                <Box sx={{ width: 64, height: 64, display: "grid", placeItems: "center", borderRadius: "10px", flexShrink: 0, bgcolor: tokens.bleu10, color: tokens.bleuFonce }}>
                  <HubOutlined aria-hidden />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography component="h3" sx={{ fontSize: 15, fontWeight: 600, color: tokens.bleuFonce }}>{parentGroup.name}</Typography>
                  <Typography sx={{ fontSize: 12.5, color: tokens.gris }}>Voir la page du groupe</Typography>
                </Box>
                <Chevron />
              </ButtonBase>
            </li>
          )}
          {matches.slice(0, listCount).map((location) => {
            const index = locations.indexOf(location);
            const stats = summaries.get(location.id)!;
            const score = scores[location.id];
            const current = location.id === agency.id;
            const active = location.id === selected.id;
            return (
              <li key={location.id}>
                <ButtonBase onClick={() => pickFromList(location.id)} aria-pressed={active} aria-label={t("selectAgency", { city: location.city })} sx={locationRowSx(active)}>
                  <Box sx={{ position: "relative", width: 64, height: 64, borderRadius: "10px", overflow: "hidden", flexShrink: 0, bgcolor: tokens.grisClair2 }}>
                    {location.officePhoto && <Image src={location.officePhoto} alt="" fill sizes="64px" style={{ objectFit: "cover" }} />}
                    {index < LETTERS && <Box sx={{ position: "absolute", left: 4, top: 4, borderRadius: "50%", bgcolor: tokens.blanc, boxShadow: "0 1px 4px rgba(4, 27, 68, 0.25)" }}><AgencyLetter index={index} active={active} size={22} /></Box>}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5 }}>
                    <Typography component="h3" sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>
                      {location.city}
                      {current && <Box component="span" sx={{ ml: 0.75, px: 0.75, py: 0.25, borderRadius: "6px", bgcolor: tokens.bleuFonce, color: tokens.blanc, fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", verticalAlign: "middle" }}>Cette page</Box>}
                    </Typography>
                    <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: tokens.gris, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>{location.address.replace(/, France$/, "")}</Typography>
                    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, height: 26, px: 1, borderRadius: "8px", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.grisClair2, color: tokens.bleuFonce, whiteSpace: "nowrap" }}>
                      {score !== null && score !== undefined && (
                        <>
                          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontSize: 14, fontWeight: 700, lineHeight: 1 }}>{formatScore(score)}<FigmaIcon name="star-small" /></Box>
                          <Box component="span" aria-hidden sx={{ fontSize: 12, opacity: 0.55 }}>·</Box>
                        </>
                      )}
                      <Box component="span" sx={{ fontSize: 12, fontWeight: 600, lineHeight: 1 }}>{t("verifiedCount", { count: formatCount(stats.count) })}</Box>
                    </Box>
                    {active && <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: tokens.bleu600 }}>{tv("selected")}</Typography>}
                  </Box>
                  <Chevron />
                </ButtonBase>
              </li>
            );
          })}
        </Box>
        {!matches.length && (
          <Box role="status" sx={{ py: 4, px: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, textAlign: "center" }}>
            <Typography sx={{ fontSize: 15, color: tokens.gris }}>Aucune {sector.place} ne correspond à « {query.trim()} ».</Typography>
            <Link component="button" onClick={() => setQuery("")} sx={{ fontSize: 14, fontWeight: 600, color: tokens.bleu600 }}>Effacer la recherche</Link>
          </Box>
        )}
        <LoadMore onMore={moreList} shown={Math.min(listCount, matches.length)} total={matches.length} noun={sector.places} allLabel={`Toutes les ${sector.places} sont affichées`} />
      </ResponsiveSheet>
    </Box>
  );
}
