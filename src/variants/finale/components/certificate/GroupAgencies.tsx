"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Link from "@mui/material/Link";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";
import ChevronRight from "@mui/icons-material/ChevronRight";
import CloseRounded from "@mui/icons-material/CloseRounded";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import SearchRounded from "@mui/icons-material/SearchRounded";
import StarRounded from "@mui/icons-material/StarRounded";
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
import { HoursSheet } from "./HoursSheet";
import { OpenStatus, StatusClock } from "./OpenStatus";
import { CardTitle } from "./ReputationCard";

const AgencyMap = dynamic(() => import("./AgencyMap"), { ssr: false });

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;
const cardBorder = "#d6e4f3";
/** Two rows on desktop before « Voir toutes les agences ». */
const FIRST = 8;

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

/** Search by name, city or address, drawn like the team's search. */
function AgencySearch({ value, onChange, count }: { value: string; onChange: (value: string) => void; count: number }) {
  return (
    <Box role="search" sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 48, pl: 2, pr: 0.5, borderRadius: "8px", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.grisClair1, color: tokens.gris, "&:focus-within": { borderColor: tokens.bleuFonce, bgcolor: tokens.blanc } }}>
      <SearchRounded aria-hidden sx={{ fontSize: 20, flexShrink: 0 }} />
      <InputBase
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Escape" && value) { event.preventDefault(); onChange(""); } }}
        placeholder="Rechercher une ville, une adresse…"
        inputProps={{ "aria-label": `Rechercher dans les ${count} agences`, "aria-controls": "group-agencies", enterKeyHint: "search" }}
        sx={{ flex: 1, minWidth: 0, fontSize: 16, color: tokens.bleuFonce, "& input::-webkit-search-cancel-button": { display: "none" }, "& input::placeholder": { opacity: 1, color: tokens.gris } }}
      />
      {value && <IconButton size="small" onClick={() => onChange("")} aria-label="Effacer la recherche" sx={{ color: "inherit" }}><CloseRounded fontSize="small" /></IconButton>}
    </Box>
  );
}

/** A line of the sheet: an outlined button with an icon, its text, and an arrow. */
const sheetActionSx = { textAlign: "left", justifyContent: "flex-start", "&:focus-visible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 } } as const;
const sheetIconSx = { fontSize: 20, flexShrink: 0, color: tokens.bleuFonce } as const;
const sheetLabelSx = { flex: 1, minWidth: 0, overflowWrap: "anywhere" } as const;

/**
 * « Voici où nous trouver » for a group (Case 10, 2026-11-30): the map of every location on top, then the head office
 * (« Siège ») and its agencies as cards, like the team. A card or a pin opens the agency's summary in a side sheet.
 * The links to each agency's own page are placeholders until those pages exist.
 */
export function GroupAgencies() {
  const th = useTranslations("Hours");
  const tr = useTranslations("Reputation");
  const { agency, goToSection, setFilters } = useCertificate();
  const { sector, agencyById, datasetFor, useCase } = useCaseData();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [hoursOpen, setHoursOpen] = useState(false);
  const [reporting, setReporting] = useState<Review | null>(null);
  const [mapVisible, setMapVisible] = useState(false);
  const mapContainer = useRef<HTMLDivElement>(null);

  const locations = useMemo(() => [agency, ...agency.sisterAgencyIds.map(agencyById).filter((item): item is Agency => Boolean(item))], [agency, agencyById]);
  const summaries = useMemo(() => new Map(locations.map((location) => [location.id, summarize(datasetFor(location).reviews)])), [locations, datasetFor]);
  const scores = useMemo(() => Object.fromEntries(locations.map((location) => {
    const stats = summaries.get(location.id)!;
    return [location.id, isPublic(stats.count, location.publicThreshold) ? stats.average : null];
  })), [locations, summaries]);
  const words = normalize(query).split(" ").filter(Boolean);
  const matches = words.length ? locations.filter((location) => words.every((word) => normalize(`${location.name} ${location.city} ${location.address}`).includes(word))) : locations;
  const shown = words.length || expanded ? matches : matches.slice(0, FIRST);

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
    window.setTimeout(() => goToSection("avis"), 350);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setMapVisible(true); observer.disconnect(); }
    }, { rootMargin: "300px" });
    if (mapContainer.current) observer.observe(mapContainer.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Box component="section" id="nos-agences" aria-labelledby="agencies-title" sx={{ scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`, bgcolor: tokens.blanc, borderRadius: "20px", boxShadow: tokens.shadowCard, px: { xs: 1.5, md: 2 }, py: { xs: 1.5, md: 2 }, display: "flex", flexDirection: "column", gap: 2 }}>
      <CardTitle id="agencies-title" eyebrow={sector.ourPlaces} heading="Voici où nous trouver" />
      <Typography sx={{ fontSize: 14, color: tokens.gris }}>{`Trouvez l’agence ${agency.name} la plus proche de chez vous.`}</Typography>

      <Box ref={mapContainer} role="region" aria-label="Carte des agences" sx={{ height: { xs: 280, sm: 340, md: 380 }, borderRadius: { xs: "12px", sm: "16px" }, overflow: "hidden", bgcolor: tokens.grisClair2, border: `1px solid ${tokens.grisMoyen1}` }}>
        {mapVisible
          ? <AgencyMap agencies={locations} selectedId={openId ?? ""} onSelect={setOpenId} scores={scores} letters={false} cluster={locations.length > 5} />
          : <Box sx={{ height: "100%", display: "grid", placeItems: "center", fontSize: 14, color: tokens.gris }}>Chargement de la carte…</Box>}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
        <Box sx={{ flex: "1 1 280px", maxWidth: { md: 480 } }}><AgencySearch value={query} onChange={setQuery} count={locations.length} /></Box>
        <Typography role="status" sx={{ fontSize: 13, color: tokens.gris }}>{words.length ? `${matches.length} sur ${locations.length} agences` : `${locations.length} agences`}</Typography>
      </Box>

      <Box id="group-agencies" component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 1, md: 2 } }}>
        {shown.map((location) => {
          const stats = summaries.get(location.id)!;
          const headOffice = location.id === agency.id;
          return (
            <Box component="li" key={location.id} sx={{ minWidth: 0 }}>
              <ButtonBase onClick={() => setOpenId(location.id)} aria-haspopup="dialog" aria-label={`Voir ${location.name}`} sx={agencyCardSx}>
                <Box sx={{ position: "relative", aspectRatio: "4 / 3", overflow: "hidden", bgcolor: tokens.grisClair2 }}>
                  <Image src={location.officePhoto} alt="" fill sizes="(min-width: 900px) 260px, 50vw" style={{ objectFit: "cover" }} />
                  {headOffice && <Box sx={{ position: "absolute", left: 8, top: 8 }}><HeadOfficeTag /></Box>}
                </Box>
                <Box sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5, p: { xs: 1.25, md: 1.5 } }}>
                  <Typography component="h3" sx={{ fontSize: { xs: 14, md: 15 }, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>{headOffice ? `${location.name} · Siège` : location.name}</Typography>
                  <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: tokens.gris, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{location.address.replace(/, France$/, "")}</Typography>
                  {/* Its own hours (2026-11-30): a group's hero has no status, each agency shows it here. */}
                  <Box sx={{ minWidth: 0, maxWidth: "100%", "& [role=status]": { flexWrap: "nowrap !important", alignItems: "flex-start !important" }, "& [role=status] > :not(svg)": { minWidth: 0 }, "& [role=status], & [role=status] *": { fontSize: "13px !important", whiteSpace: "normal !important" }, "& [role=status] svg": { fontSize: "16px !important", mt: "2px" } }}>
                    <OpenStatus hours={location.hours} />
                  </Box>
                  <Box sx={{ mt: "auto", pt: 0.5 }}><ScoreChip average={scores[location.id] ?? null} count={stats.count} /></Box>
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
      {!words.length && matches.length > FIRST && (
        <CtaButton variant="secondary" aria-expanded={expanded} aria-controls="group-agencies" onClick={() => setExpanded((value) => !value)} sx={{ width: { md: "auto" }, minWidth: { md: 180 }, px: { md: 2.5 }, alignSelf: { md: "flex-end" }, "& img": { transform: expanded ? "rotate(180deg)" : "none" } }}>
          {expanded ? "Voir moins d’agences" : `Voir les ${matches.length} agences`}
        </CtaButton>
      )}

      <ResponsiveSheet side open={Boolean(open)} onClose={() => { setOpenId(undefined); setHoursOpen(false); }} title={isHeadOffice ? "Siège" : "Agence"} closeLabel="Fermer">
        {open && (
          <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            {/* The summary card: the storefront, the name and the city; then the two scores, as in a team profile. */}
            <Box sx={{ borderRadius: "16px", overflow: "hidden", bgcolor: tokens.blanc, boxShadow: tokens.shadowCard }}>
              <Box sx={{ position: "relative", aspectRatio: "16 / 9", bgcolor: tokens.grisClair2 }}>
                <Image src={open.officePhoto} alt={`Devanture de ${open.name}`} fill sizes="420px" style={{ objectFit: "cover" }} />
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
                      <Box key={view} sx={{ position: "relative", display: "flex", flexDirection: "column-reverse", py: 1, px: 1, pr: 3, borderRadius: "10px", "&:hover .stat-chevron": { transform: "translateX(2px)" } }}>
                        <ButtonBase
                          {...(page ? { component: "a", href: `${page}#${view === "controle" ? "avis-controles" : "avis"}` } : { onClick: () => seeReviews(view) })}
                          aria-label={`Voir les ${tr(`views.${view}`)} (${formatCount(count)}) de ${open.name}`}
                          sx={{ position: "absolute", inset: 0, borderRadius: "8px", "&:hover": { bgcolor: "rgba(44, 149, 255, 0.06)" }, ...focusSx }}
                        />
                        <ChevronRight aria-hidden className="stat-chevron" sx={{ position: "absolute", right: 2, top: "50%", mt: "-10px", fontSize: 20, color: tokens.bleuFonce, pointerEvents: "none", transition: "transform 150ms ease" }} />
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

            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <CtaButton variant="secondary" icon="icon-right-arrow" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(open.address)}`} target="_blank" rel="noopener" sx={sheetActionSx}>
                <PlaceOutlined aria-hidden sx={sheetIconSx} />
                <Box component="span" sx={sheetLabelSx}>{open.address}</Box>
              </CtaButton>
              <CtaButton variant="secondary" icon="icon-right-arrow" href={`tel:${open.phone.replace(/\s/g, "")}`} sx={sheetActionSx}>
                <PhoneOutlined aria-hidden sx={sheetIconSx} />
                <Box component="span" sx={sheetLabelSx}>{open.phone}</Box>
              </CtaButton>
              <CtaButton variant="secondary" icon="icon-right-arrow" onClick={() => setHoursOpen(true)} aria-haspopup="dialog" aria-label={th("open")} sx={sheetActionSx}>
                <StatusClock hours={open.hours} />
                <Box sx={sheetLabelSx}><OpenStatus hours={open.hours} split /></Box>
              </CtaButton>
              <CtaButton variant="secondary" icon="icon-right-arrow" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(open.address)}`} target="_blank" rel="noopener" sx={sheetActionSx}>
                <DirectionsOutlined aria-hidden sx={sheetIconSx} />
                <Box component="span" sx={sheetLabelSx}>Itinéraire</Box>
              </CtaButton>
            </Box>

            <Box sx={{ borderTop: `1px solid ${tokens.grisMoyen1}` }} />
            <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, color: tokens.bleuFonce }}>Avis récents</Typography>
            {recent.map((review) => <ReviewCard key={review.id} review={review} onReport={setReporting} outlined />)}
            {page && (
              <CtaButton variant="secondary" icon={null} href={`${page}#avis`} sx={{ gap: 1 }}>
                <FigmaIcon name="rv-all" size={20} />
                Tous les avis de l’agence ({formatCount(openReviews.length)})
              </CtaButton>
            )}
          </Box>
        )}
      </ResponsiveSheet>
      {open && <HoursSheet agency={open} open={hoursOpen} onClose={() => setHoursOpen(false)} />}
      <ReportSheet review={reporting} onClose={() => setReporting(null)} />
    </Box>
  );
}
