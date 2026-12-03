"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";
import StarRounded from "@mui/icons-material/StarRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Agency, Review } from "@/data/types";
import { normalize } from "@/lib/assistant";
import { formatCount, formatScore } from "@/lib/format";
import { displayScore, isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import { useCaseData } from "@/variants/finale/cases";
import { ReportSheet } from "@/variants/finale/components/reviews/ReportSheet";
import { ReviewCard } from "@/variants/finale/components/reviews/ReviewCard";
import { CtaButton } from "@/variants/finale/components/ui/CtaButton";
import { FigmaIcon } from "@/variants/finale/components/ui/FigmaIcon";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";
import { AgencyInfoLines } from "./AgencyLines";
import useMediaQuery from "@mui/material/useMediaQuery";
import { ChipRow, CountChip, ListSearchBar, LoadMore, SheetTitle, StickyListTop, sortList, useContinuousCount, type ListSort } from "@/variants/finale/components/ui/ListToolbar";
import { CardTitle } from "./ReputationCard";
import { Chevron } from "@/variants/finale/components/ui/Chevron";

const AgencyMap = dynamic(() => import("./AgencyMap"), { ssr: false });

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;
const cardBorder = "#d6e4f3";
/** A line of the « Nos agences » sheet: the storefront, the name, the address and the score. */
const agencyRowSx = {
  width: "100%",
  justifyContent: "flex-start",
  alignItems: "center",
  gap: 1.5,
  px: 2,
  py: 1.25,
  textAlign: "left",
  borderBottom: `1px solid ${tokens.grisMoyen1}`,
  "&:hover": { bgcolor: tokens.bleu5 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 },
} as const;
/** Two rows on desktop before « Voir toutes les agences ». */
const FIRST = 4;
const moreButtonSx = { width: { xs: "100%", sm: "auto" }, minWidth: { sm: 180 }, px: 2.5, bgcolor: tokens.blanc } as const;

/** The card of an agency: like a team card, its storefront on top instead of a portrait. Lifts on hover. */
const agencyCardSx = {
  width: "100%",
  height: "100%",
  flexDirection: "column",
  alignItems: "stretch",
  justifyContent: "flex-start",
  textAlign: "left",
  bgcolor: tokens.blanc,
  border: `1px solid ${cardBorder}`,
  borderRadius: "16px",
  overflow: "hidden",
  transition: "box-shadow 200ms ease, transform 200ms ease, border-color 200ms ease",
  "& img": { transition: "transform 400ms ease" },
  "@media (hover: hover)": {
    "&:hover": { boxShadow: "0px 10px 28px 0px rgba(4, 27, 68, 0.16)", transform: "translateY(-2px)", borderColor: "transparent" },
    "&:hover img": { transform: "scale(1.05)" },
  },
  "@media (prefers-reduced-motion: reduce)": { "&:hover": { transform: "none" } },
  ...focusSx,
} as const;

/** « 4,7 ★ · 152 avis », the chip of the team cards. */
function ScoreChip({ average, count }: { average: number | null; count: number }) {
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, height: 28, px: 1, borderRadius: "8px", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.grisClair2, color: tokens.bleuFonce, whiteSpace: "nowrap" }}>
      {average !== null && (
        <>
          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontSize: 14, fontWeight: 700, lineHeight: 1 }}>
            {formatScore(average)}
            <StarRounded aria-hidden sx={{ fontSize: 15, color: tokens.rating }} />
          </Box>
          <Box component="span" aria-hidden sx={{ fontSize: 12, opacity: 0.55 }}>·</Box>
        </>
      )}
      <Box component="span" sx={{ fontSize: 12, fontWeight: 600, lineHeight: 1 }}>{formatCount(count)} avis</Box>
    </Box>
  );
}

function HeadOfficeTag() {
  return <Box component="span" sx={{ display: "inline-block", px: 0.75, py: 0.25, borderRadius: "6px", bgcolor: tokens.bleuFonce, color: tokens.blanc, fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", lineHeight: 1.4 }}>Siège</Box>;
}


/**
 * « Voici où nous trouver » for a group (Case 10, 2026-11-30): the map of every location on top, then the head office
 * (« Siège ») and its agencies as cards, like the team. A card or a pin opens the agency's summary in a side sheet.
 * The links to each agency's own page are placeholders until those pages exist.
 */
export type AgencyListMode = "browse" | "reputation" | null;

export function GroupAgencies({ listMode, onListModeChange }: { listMode: AgencyListMode; onListModeChange: (mode: AgencyListMode) => void }) {
  const tr = useTranslations("Reputation");
  const { agency, filters, setFilters } = useCertificate();
  const { sector, agencyById, datasetFor, useCase } = useCaseData();
  const [query, setQuery] = useState("");
  const allOpen = listMode !== null;
  const picking = listMode === "reputation";
  const closeList = () => onListModeChange(null);
  const pickAgency = (agencyId: string | undefined) => {
    setFilters({ ...filters, agencyId });
    closeList();
  };
  const [sort, setSort] = useState<ListSort>("az");
  const [openId, setOpenId] = useState<string>();
  const [reporting, setReporting] = useState<Review | null>(null);
  const [mapVisible, setMapVisible] = useState(false);
  const mapContainer = useRef<HTMLDivElement>(null);

  const showHeadOffice = useCase?.showHeadOffice !== false;
  const locations = useMemo(() => {
    const branches = agency.sisterAgencyIds.map(agencyById).filter((item): item is Agency => Boolean(item));
    return showHeadOffice ? [agency, ...branches] : branches;
  }, [agency, agencyById, showHeadOffice]);
  // Choosing for Réputation (2026-12-02): only the agencies that do the chosen activité professionnelle, with their
  // score in it. Browsing: every agency, its whole score.
  const activityKey = picking ? (filters.activities ?? []).join("|") : "";
  const placeReviews = useMemo(() => new Map(locations.map((location) => {
    const all = datasetFor(location).reviews;
    return [location.id, activityKey ? all.filter((review) => activityKey.split("|").includes(review.activity)) : all];
  })), [locations, datasetFor, activityKey]);
  const summaries = useMemo(() => new Map(locations.map((location) => [location.id, summarize(placeReviews.get(location.id)!)])), [locations, placeReviews]);
  const pickable = useMemo(() => activityKey ? locations.filter((location) => placeReviews.get(location.id)!.length) : locations, [locations, placeReviews, activityKey]);
  const scores = useMemo(() => Object.fromEntries(locations.map((location) => {
    const stats = summaries.get(location.id)!;
    return [location.id, isPublic(stats.count, location.publicThreshold) ? stats.average : null];
  })), [locations, summaries]);
  const words = normalize(query).split(" ").filter(Boolean);
  const found = words.length ? pickable.filter((location) => words.every((word) => normalize(`${location.name} ${location.city} ${location.address}`).includes(word))) : pickable;
  // A → Z by default, the head office first in a name sort.
  const matches = sortList(found, sort, (location) => location.name, (location) => scores[location.id] ?? null, (location) => location.id === agency.id);
  // The section: Meilleures notes first (2026-11-30), no sort to choose; the sheet: A → Z by default, with the sort.
  const best = sortList(found, "best", (location) => location.name, (location) => scores[location.id] ?? null);
  // 4 cards in the section; the sheet shows them all, 20 at a time (a new search or sort starts again at 20).
  const shown = best.slice(0, FIRST);
  const [listCount, moreList] = useContinuousCount(`${allOpen}|${query}|${sort}`);

  const open = locations.find((location) => location.id === openId);
  const isHeadOffice = open?.id === agency.id;
  const openReviews = open ? datasetFor(open).reviews : [];
  const openScores = open ? (["global", "controle"] as const).map((view) => ({ view, ...summarize(reviewsForScore(openReviews, view)) })) : [];
  const recent = open ? openReviews.slice().sort((a, b) => a.daysAgo - b.daysAgo).slice(0, 3) : [];
  // An agency's own page (2026-11-30): « Voir la page » opens it at the top, the scores open it on its reviews.
  const page = open && !isHeadOffice ? useCase?.pageOf?.(open) : undefined;

  // Head office: its reviews are this page's. An agency: its own page (the score rows are links there).
  const seeReviews = (view: "global" | "controle") => {
    if (!isHeadOffice) return;
    setFilters({ ...emptyFilters, type: view === "controle" ? "controle" : undefined });
    setOpenId(undefined);
    closeList();
    // 2026-12-02: the page keeps its 3 latest reviews; these open in « Tous les avis ».
    window.dispatchEvent(new CustomEvent("open-all-reviews"));
  };

  // An agency's name in a review's details (2026-11-30) opens its sheet here.
  useEffect(() => {
    const open = (event: Event) => {
      const id = (event as CustomEvent<{ id: string }>).detail.id;
      if (!locations.some((location) => location.id === id)) return;
      event.preventDefault();
      setOpenId(id);
    };
    window.addEventListener("open-agency", open);
    return () => window.removeEventListener("open-agency", open);
  }, [locations]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setMapVisible(true); observer.disconnect(); }
    }, { rootMargin: "300px" });
    if (mapContainer.current) observer.observe(mapContainer.current);
    return () => observer.disconnect();
  }, []);

  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  // Desktop browsing: the list and the agency side by side. Choosing for Réputation keeps a single list.
  const split = desktop && !picking;
  const sheetOpen = allOpen || Boolean(open);
  // Phones: the list until an agency is chosen; desktop: always (the agency beside it).
  const showList = split || !open;
  const closeSheet = () => {
    setOpenId(undefined);
    closeList();
  };
  // Opened from a card or a pin (desktop): the chosen agency is drawn in the list and scrolled to.
  const openIndex = split && open ? matches.findIndex((location) => location.id === open.id) : -1;
  const listShown = Math.max(listCount, openIndex + 1);
  useEffect(() => {
    if (!split || !openId) return;
    const timer = window.setTimeout(() => {
      // Centred when it is out of sight (a card or a pin); a row clicked in the list is already in view and stays put.
      const row = document.querySelector<HTMLElement>('#all-agencies [aria-current="true"]');
      const list = row?.closest<HTMLElement>('[data-agency-list]');
      if (!row || !list) return;
      const r = row.getBoundingClientRect(), l = list.getBoundingClientRect();
      if (r.top < l.top || r.bottom > l.bottom) row.scrollIntoView({ block: "center" });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [split, openId]);
  const listHeader = (
    <Box sx={{ px: 2, pt: 1.5, pb: 1, display: "flex", flexDirection: "column", gap: 1, borderBottom: `1px solid ${tokens.grisMoyen1}`, flexShrink: 0 }}>
          <ListSearchBar value={query} onChange={setQuery} placeholder="Rechercher une ville, une adresse…" label={`Rechercher dans les ${locations.length} agences`} controls="all-agencies" sort={sort} onSort={setSort} compact />
          <ChipRow>
            <CountChip>{formatCount(matches.length)} {matches.length > 1 ? "agences" : "agence"}</CountChip>
          </ChipRow>
        </Box>
  );
  const listBody = (
    <>
      <Box id="all-agencies" component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {picking && !words.length && (
            <li>
              <ButtonBase onClick={() => pickAgency(undefined)} aria-pressed={!filters.agencyId} sx={agencyRowSx}>
                <Typography component="span" sx={{ flex: 1, fontSize: 15, fontWeight: 600, color: tokens.bleuFonce }}>
                  Toutes les agences ({formatCount(pickable.filter((location) => location.id !== agency.id).length)})
                </Typography>
                {!filters.agencyId && <CheckRounded sx={{ color: tokens.bleuFonce }} />}
              </ButtonBase>
            </li>
          )}
          {matches.slice(0, listShown).map((location) => {
            const stats = summaries.get(location.id)!;
            const headOffice = location.id === agency.id;
            const canPick = picking && !headOffice;
            return (
              <li key={location.id}>
                <ButtonBase
                  onClick={() => canPick ? pickAgency(location.id) : setOpenId(location.id)}
                  aria-haspopup={canPick || split ? undefined : "dialog"}
                  aria-current={split && openId === location.id ? "true" : undefined}
                  aria-pressed={canPick ? filters.agencyId === location.id : undefined}
                  aria-label={canPick ? `Sélectionner ${location.name}` : `Voir ${location.name}`}
                  sx={{ ...agencyRowSx, ...(split && openId === location.id && { bgcolor: tokens.bleu10, boxShadow: `inset 3px 0 0 ${tokens.bleuFonce}`, "&:hover": { bgcolor: tokens.bleu10 } }) }}
                >
                  <Box sx={{ position: "relative", width: 64, height: 64, borderRadius: "10px", overflow: "hidden", flexShrink: 0, bgcolor: tokens.grisClair2 }}>
                    <Image src={location.officePhoto} alt="" fill sizes="64px" style={{ objectFit: "cover" }} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5 }}>
                    <Typography component="h3" sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>
                      {location.name}{headOffice && <Box component="span" sx={{ ml: 0.75, verticalAlign: "middle" }}><HeadOfficeTag /></Box>}
                    </Typography>
                    <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: tokens.gris, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>{location.address.replace(/, France$/, "")}</Typography>
                    <ScoreChip average={scores[location.id] ?? null} count={stats.count} />
                  </Box>
                  {canPick && filters.agencyId === location.id ? <CheckRounded sx={{ color: tokens.bleuFonce }} /> : <Chevron />}
                </ButtonBase>
              </li>
            );
          })}
        </Box>
        {!matches.length && (
          <Box role="status" sx={{ py: 4, px: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, textAlign: "center" }}>
            <Typography sx={{ fontSize: 15, color: tokens.gris }}>Aucune agence ne correspond à « {query.trim()} ».</Typography>
            <Link component="button" onClick={() => setQuery("")} sx={{ fontSize: 14, fontWeight: 600, color: tokens.bleu600 }}>Effacer la recherche</Link>
          </Box>
        )}
        <LoadMore onMore={moreList} shown={Math.min(listShown, matches.length)} total={matches.length} noun="agences" allLabel="Toutes les agences sont affichées" />
    </>
  );
  const details = open && (
    <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
      {/* The summary card: the storefront, the name and the city; then the two scores, as in a team profile. */}
            <Box sx={{ borderRadius: "16px", overflow: "hidden", bgcolor: tokens.blanc, boxShadow: tokens.shadowCard }}>
              <Box sx={{ position: "relative", aspectRatio: split ? "16 / 7" : "16 / 9", bgcolor: tokens.grisClair2 }}>
                <Image src={open.officePhoto} alt={`Devanture de ${open.name}`} fill sizes="600px" style={{ objectFit: "cover" }} />
                {isHeadOffice && <Box sx={{ position: "absolute", left: 10, top: 10 }}><HeadOfficeTag /></Box>}
              </Box>
              <Box sx={{ p: 1.5, display: "grid", gridTemplateColumns: "minmax(0, 1fr) 1px minmax(max-content, 1fr)", columnGap: 1.5, alignItems: "center" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>{open.name}</Typography>
                  <Typography sx={{ mt: 0.25, fontSize: 12.5, color: tokens.gris }}>{open.sector}</Typography>
                </Box>
                <Box aria-hidden sx={{ alignSelf: "stretch", bgcolor: tokens.grisMoyen1 }} />
                <Box component="dl" sx={{ m: 0, display: "flex", flexDirection: "column", gap: 0.5 }}>
                  {openScores.map(({ view, average, count }) => {
                    const color = view === "controle" ? tokens.vertOs : tokens.bleuFonce;
                    return (
                      <Box key={view} sx={{ position: "relative", display: "flex", flexDirection: "column-reverse", py: 1, px: 1, pr: 3, borderRadius: "10px", "&:hover .chevron": { transform: "translateX(2px)" } }}>
                        <ButtonBase
                          {...(page ? { component: "a", href: `${page}#${view === "controle" ? "avis-controles" : "avis"}` } : { onClick: () => seeReviews(view) })}
                          aria-label={`Voir les ${tr(`views.${view}`)} (${formatCount(count)}) de ${open.name}`}
                          sx={{ position: "absolute", inset: 0, borderRadius: "8px", "&:hover": { bgcolor: "rgba(44, 149, 255, 0.06)" }, ...focusSx }}
                        />
                        <Chevron sx={{ position: "absolute", right: 2, top: "50%", mt: "-8px", pointerEvents: "none", transition: "transform 150ms ease" }} />
                        <Typography component="dt" sx={{ pointerEvents: "none", whiteSpace: "nowrap", fontSize: 12, fontWeight: 600, color: view === "controle" ? tokens.vertOs : tokens.gris }}>{`${tr(`views.${view}`)} (${formatCount(count)})`}</Typography>
                        <Box component="dd" sx={{ pointerEvents: "none", m: 0, display: "flex", alignItems: "center", gap: 0.25, fontSize: 20, fontWeight: 700, lineHeight: 1.2, color }}>
                          {average !== null ? <>{formatScore(average)}<Rating value={displayScore(average)} precision={0.1} readOnly aria-hidden icon={<StarRounded fontSize="inherit" />} emptyIcon={<StarRounded fontSize="inherit" />} sx={{ ml: 0.5, fontSize: 16, "& .MuiRating-iconFilled": { color: tokens.rating }, "& .MuiRating-iconEmpty": { color: "#8ea6ba", opacity: 0.48 } }} /></> : "—"}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            </Box>
      {/* Its own page (placeholder until the agency pages exist); the head office is this page. */}
            {page && <CtaButton href={page}>Voir la page de l’agence</CtaButton>}
      {/* The lines of Notre agence: the address, the hours (open under the line), Appeler, Itinéraire. */}
      <Box>
        <AgencyInfoLines agency={open} inlineHours />
      </Box>
      <Box sx={{ borderTop: `1px solid ${tokens.grisMoyen1}` }} />
            <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, color: tokens.bleuFonce }}>Avis récents</Typography>
            {recent.map((review) => <ReviewCard key={review.id} review={review} onReport={setReporting} outlined inlineDetails />)}
            {page && (
              <CtaButton variant="secondary" icon={null} href={`${page}#avis`} sx={{ gap: 1 }}>
                <FigmaIcon name="rv-all" size={20} />
                Tous les avis de l’agence ({formatCount(openReviews.length)})
              </CtaButton>
            )}
    </Box>
  );

  return (
    <Box component="section" id="nos-agences" aria-labelledby="agencies-title" sx={{ scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`, bgcolor: tokens.blanc, borderRadius: "20px", boxShadow: tokens.shadowCard, px: { xs: 1.5, md: 2 }, py: { xs: 1.5, md: 2 }, display: "flex", flexDirection: "column", gap: 2 }}>
      <CardTitle id="agencies-title" eyebrow={sector.ourPlaces} heading="Voici où nous trouver" />
      <Typography sx={{ fontSize: 14, color: tokens.gris }}>{`Trouvez l’agence ${agency.name} la plus proche de chez vous.`}</Typography>

      <Box ref={mapContainer} role="region" aria-label="Carte des agences" sx={{ height: { xs: 280, sm: 340, md: 380 }, borderRadius: { xs: "12px", sm: "16px" }, overflow: "hidden", bgcolor: tokens.grisClair2, border: `1px solid ${tokens.grisMoyen1}` }}>
        {mapVisible
          ? <AgencyMap agencies={locations} selectedId={openId ?? ""} onSelect={setOpenId} scores={scores} letters={false} cluster={locations.length > 5} />
          : <Box sx={{ height: "100%", display: "grid", placeItems: "center", fontSize: 14, color: tokens.gris }}>Chargement de la carte…</Box>}
      </Box>

      {/* The reviews' search bar with only the sort, and the count in a chip; both stay under the header while the cards scroll. */}
      <StickyListTop>
        <ListSearchBar value={query} onChange={setQuery} placeholder="Rechercher une ville, une adresse…" label={`Rechercher dans les ${locations.length} agences`} controls="group-agencies" />
        <CountChip onClick={() => onListModeChange("browse")} label={`Voir toutes les agences (${formatCount(matches.length)})`}>{formatCount(matches.length)} {matches.length > 1 ? "agences" : "agence"}</CountChip>
      </StickyListTop>

      <Box id="group-agencies" component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 1, md: 2 } }}>
        {shown.map((location) => {
          const stats = summaries.get(location.id)!;
          const headOffice = location.id === agency.id;
          return (
            <Box component="li" key={location.id} sx={{ minWidth: 0 }}>
              <ButtonBase onClick={() => setOpenId(location.id)} aria-haspopup="dialog" aria-label={`Voir ${location.name}`} sx={agencyCardSx}>
                <Box sx={{ position: "relative", aspectRatio: "4 / 3", overflow: "hidden", bgcolor: tokens.grisClair2 }}>
                  <Image src={location.officePhoto} alt="" fill sizes="(min-width: 900px) 260px, 50vw" style={{ objectFit: "cover" }} />
                  {/* Phones: the score takes the top, so « Siège » goes to the bottom left. */}
                  {headOffice && <Box sx={{ position: "absolute", left: 8, top: { xs: "auto", md: 8 }, bottom: { xs: 8, md: "auto" } }}><HeadOfficeTag /></Box>}
                  <Box sx={{ position: "absolute", right: 8, top: 8, borderRadius: "8px", boxShadow: "0 2px 8px rgba(0, 0, 0, 0.18)", "& > div": { bgcolor: "rgba(255, 255, 255, 0.7)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", borderColor: "rgba(255, 255, 255, 0.5)" } }}><ScoreChip average={scores[location.id] ?? null} count={stats.count} /></Box>
                </Box>
                <Box sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5, p: { xs: 1.25, md: 1.5 } }}>
                  <Typography component="h3" sx={{ fontSize: { xs: 14, md: 15 }, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>{headOffice ? `${location.name} · Siège` : location.name}</Typography>
                  <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: tokens.gris, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{location.address.replace(/, France$/, "")}</Typography>
                </Box>
              </ButtonBase>
            </Box>
          );
        })}
      </Box>
      {words.length > 0 && !matches.length && (
        <Box role="status" sx={{ py: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, textAlign: "center" }}>
          <Typography sx={{ fontSize: 15, color: tokens.gris }}>Aucune agence ne correspond à « {query.trim()} ».</Typography>
          <Link component="button" onClick={() => setQuery("")} sx={{ fontSize: 14, fontWeight: 600, color: tokens.bleu600 }}>Effacer la recherche</Link>
        </Box>
      )}
      {/* Toutes les agences (2026-11-30): the section keeps 4 cards; the button opens every agency in a sheet (search, sort, a continuous list). */}
      {matches.length > FIRST && (
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <CtaButton variant="secondary" onClick={() => onListModeChange("browse")} aria-haspopup="dialog" sx={moreButtonSx}>
            Voir toutes les agences ({formatCount(matches.length)})
          </CtaButton>
        </Box>
      )}

      {/* 2026-12-03 (option B): one sheet instead of four (list › agency › Horaires › Contacter). Desktop: the list on the left,
          the chosen agency on the right (960 px, like Tous les avis); a card or a pin opens it with that agency chosen.
          Phones, and choosing an agency for Réputation: the list, then the agency as its second page (back arrow).
          The hours open under their line, Appeler is a line: no Horaires or Contacter sheet. */}
      <ResponsiveSheet
        side
        open={sheetOpen}
        onClose={closeSheet}
        title={showList ? <SheetTitle title="Les agences" of={agency.name} /> : isHeadOffice ? "Siège" : "Agence"}
        closeLabel="Fermer"
        under={!open}
        dialogWidth={split && open ? 960 : 440}
        onBack={!split && open && allOpen ? () => setOpenId(undefined) : undefined}
        backLabel="Retour à la liste des agences"
        header={split || open ? undefined : listHeader}
      >
        {split ? (
          <Box sx={{ height: "100%", display: "grid", gridTemplateColumns: open ? "400px minmax(0, 1fr)" : "minmax(0, 1fr)" }}>
            <Box sx={{ minHeight: 0, display: "flex", flexDirection: "column", borderRight: open ? `1px solid ${tokens.grisMoyen1}` : "none" }}>
              {listHeader}
              <Box data-agency-list sx={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>{listBody}</Box>
            </Box>
            {open && <Box key={open.id} sx={{ minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>{details}</Box>}
          </Box>
        ) : open ? details : listBody}
      </ResponsiveSheet>
      <ReportSheet review={reporting} onClose={() => setReporting(null)} />
    </Box>
  );
}
