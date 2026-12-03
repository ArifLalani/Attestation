"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import StarRounded from "@mui/icons-material/StarRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Agency, Review } from "@/data/types";
import { normalize } from "@/lib/assistant";
import { formatCount, formatScore } from "@/lib/format";
import { isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import { useCaseData } from "@/variants/finale/cases";
import { ReportSheet } from "@/variants/finale/components/reviews/ReportSheet";
import { ReviewCard } from "@/variants/finale/components/reviews/ReviewCard";
import { CtaButton } from "@/variants/finale/components/ui/CtaButton";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";
import { closeAllSheets } from "@/variants/finale/components/ui/sheetStack";
import { HoursSheet } from "./HoursSheet";
import { OpenStatus, StatusClock } from "./OpenStatus";
import { InfoLine, ProfileCard, ProfileLines, ProfileName, RatingSummary, RoundAction, reviewsFootSx } from "./ProfileCard";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import { ChipRow, CountChip, ListSearchBar, LoadMore, OneLineTitle, SheetTitle, StickyListTop, sortList, useContinuousCount, type ListSort } from "@/variants/finale/components/ui/ListToolbar";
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
  const { agency, filters, setFilters, reviewSort, setReviewSort } = useCertificate();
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

  // « Voir tous ses avis » (2026-12-03): Tous les avis on this page, filtered to this agency (the head office: every review),
  // over the agency's sheet like a profile's. The back arrow returns to the agency and puts the filters back; the × closes all.
  const seeAllReviews = () => {
    if (!open) return;
    const before = { filters, reviewSort };
    setFilters({ ...emptyFilters, agencyId: isHeadOffice ? undefined : open.id });
    setReviewSort("recent");
    window.dispatchEvent(new CustomEvent("open-all-reviews", {
      detail: {
        backLabel: `Retour à ${open.name}`,
        onBack: () => {
          setFilters(before.filters);
          setReviewSort(before.reviewSort);
        },
        onClose: () => {
          setHoursOpen(false);
          setOpenId(undefined);
          closeList();
          closeAllSheets();
        },
      },
    }));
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

  const [hoursOpen, setHoursOpen] = useState(false);
  const closeSheet = () => {
    setHoursOpen(false);
    setOpenId(undefined);
    closeList();
  };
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
          {matches.slice(0, listCount).map((location) => {
            const stats = summaries.get(location.id)!;
            const headOffice = location.id === agency.id;
            const canPick = picking && !headOffice;
            return (
              <li key={location.id}>
                <ButtonBase
                  onClick={() => canPick ? pickAgency(location.id) : setOpenId(location.id)}
                  aria-haspopup={canPick ? undefined : "dialog"}
                  aria-pressed={canPick ? filters.agencyId === location.id : undefined}
                  aria-label={canPick ? `Sélectionner ${location.name}` : `Voir ${location.name}`}
                  sx={agencyRowSx}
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
        <LoadMore onMore={moreList} shown={Math.min(listCount, matches.length)} total={matches.length} noun="agences" allLabel="Toutes les agences sont affichées" />
    </>
  );
  const details = open && (
    <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
      {/* 2026-12-03 (option A): the profile card. The storefront across the top; the name, the sector and address, the
          rating line (text) and the status; the round actions (Sa page, Appeler, Itinéraire, Horaires) under it on phones,
          on its right on desktop. « Sa page » is the only way to the agency's page from the card. */}
      <ProfileCard
        cover={
          <>
            <Image src={open.officePhoto} alt={`Devanture de ${open.name}`} fill sizes="(min-width: 900px) 930px, 100vw" style={{ objectFit: "cover" }} />
            {isHeadOffice && <Box sx={{ position: "absolute", left: 12, top: 12 }}><HeadOfficeTag /></Box>}
          </>
        }
        actions={
          <>
            {page && <RoundAction primary href={page} icon={<OpenInNewRounded />} label="Sa page" ariaLabel={`Voir la page de ${open.name}`} />}
            <RoundAction href={`tel:${open.phone.replace(/\s/g, "")}`} icon={<PhoneOutlined />} label="Appeler" ariaLabel={`Appeler ${open.name} au ${open.phone}`} />
            <RoundAction href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(open.address)}`} external icon={<DirectionsOutlined />} label="Itinéraire" ariaLabel={`Itinéraire vers ${open.name} (Google Maps)`} />
            <RoundAction onClick={() => setHoursOpen(true)} haspopup icon={<ScheduleOutlined />} label="Horaires" ariaLabel={`Horaires de ${open.name}`} />
          </>
        }
      >
        <ProfileName>{open.name}</ProfileName>
        <ProfileLines>
          <InfoLine icon={<PlaceOutlined />}>{open.sector} · {open.address.replace(/, France$/, "")}</InfoLine>
          <RatingSummary global={openScores[0]} controle={openScores[1]} />
          <InfoLine icon={<StatusClock hours={open.hours} size={18} />}><OpenStatus hours={open.hours} split /></InfoLine>
        </ProfileLines>
      </ProfileCard>
            {/* 2026-12-03: no « Voir tous » beside the title here; the button under the reviews leads there. */}
            <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, color: tokens.bleuFonce }}>Avis récents</Typography>
            {recent.map((review) => <ReviewCard key={review.id} review={review} onReport={setReporting} outlined inlineDetails />)}
            {/* The foot (2026-12-03): every review of this agency (Tous les avis on this page, over the sheet), then its own
                page at the top. Side by side on the right on desktop, one under the other on phones. */}
            <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, justifyContent: "flex-end", gap: { xs: 1, md: 1.5 } }}>
              <CtaButton variant="secondary" onClick={seeAllReviews} aria-haspopup="dialog" sx={reviewsFootSx}>
                Voir tous ses avis ({formatCount(openReviews.length)})
              </CtaButton>
              {page && (
                <CtaButton href={page} sx={{ width: { xs: "100%", md: "auto" }, minWidth: { md: 180 }, px: { md: 2.5 } }}>
                  Voir sa page
                </CtaButton>
              )}
            </Box>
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

      {/* 2026-12-03: like L'équipe. The list in a side sheet; an agency (from the list, a card or a pin) in a wide sheet
          (960 px, like a profile and Tous les avis), over the list with a back arrow when opened from it.
          The hours open under their line and Appeler is a line: no Horaires or Contacter sheet over it. */}
      <ResponsiveSheet side open={allOpen} onClose={closeList} title={<SheetTitle title="Les agences" of={agency.name} />} closeLabel="Fermer" under header={listHeader}>
        {listBody}
      </ResponsiveSheet>
      <ResponsiveSheet
        side
        open={Boolean(open)}
        onClose={closeSheet}
        title={<OneLineTitle title="Agence" of={agency.name} />}
        closeLabel="Fermer"
        stacked={allOpen}
        onBack={allOpen ? () => setOpenId(undefined) : undefined}
        backLabel="Retour à la liste des agences"
        // 2026-12-03: over the list, the arrow goes back to it and the × closes everything, back to the page.
        keepClose
        onCloseAll={() => {
          closeSheet();
          closeAllSheets();
        }}
        dialogWidth={960}
      >
        {details}
      </ResponsiveSheet>
      {open && <HoursSheet agency={open} open={hoursOpen} onClose={() => setHoursOpen(false)} />}
      <ReportSheet review={reporting} onClose={() => setReporting(null)} />
    </Box>
  );
}
