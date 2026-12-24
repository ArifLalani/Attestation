"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import { Laurel } from "@/variants/finale-blanc/components/ui/Laurel";
import { PickerField } from "@/variants/finale-blanc/components/ui/PickerField";
import { formatCount, formatScore } from "@/lib/format";
import { useCountUp } from "@/lib/hooks";
import { displayScore, headingFor, isPublic, reviewsForScore, summarize, type ScoreView, type StarBucket } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import { CollaboratorPicker, useTeamCount } from "./CollaboratorPicker";
import { ActivityPicker } from "./ActivityPicker";
import { activitiesWithReviews, activityLabel } from "@/data/activities";
import { withCollaborator } from "@/lib/reviewFilters";
import { DefinitionsSheet } from "./DefinitionsSheet";
import { useCaseData, placeLabel } from "@/variants/finale-blanc/cases";
import { SheetTitle } from "@/variants/finale-blanc/components/ui/ListToolbar";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import StarRounded from "@mui/icons-material/StarRounded";
import StarBorderRounded from "@mui/icons-material/StarBorderRounded";

const cardSx = {
  bgcolor: tokens.blanc,
  borderRadius: tokens.radius.major,
  boxShadow: tokens.shadowCardSoft,
  px: 1.5,
  py: { xs: 1.5, md: 2 },
  display: "flex",
  flexDirection: "column",
  gap: 2,
} as const;

/** Figma "Card Title": green eyebrow + heading. Shared by every section card. */
export function CardTitle({ eyebrow, heading, id }: { eyebrow: string; heading: string; id?: string }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
      <Typography sx={{ fontSize: 14, fontWeight: 700, color: tokens.vertOs, letterSpacing: "0.8px", textTransform: "uppercase", lineHeight: "normal" }}>
        {eyebrow}
      </Typography>
      <Typography id={id} component="h2" sx={{ fontSize: 20, fontWeight: 600, lineHeight: "22.8px", letterSpacing: "-0.475px", color: tokens.bleuFonce }}>
        {heading}
      </Typography>
    </Box>
  );
}

function ViewToggle({ view, counts, onChange }: { view: ScoreView; counts: Record<ScoreView, number>; onChange: (view: ScoreView) => void }) {
  const t = useTranslations("Reputation.views");
  const tr = useTranslations("Reputation");
  const segments: { value: ScoreView; icon: React.ReactNode; iconBox: number }[] = [
    { value: "global", icon: <FigmaIcon name={view === "global" ? "rv-all-white" : "rv-all"} size={20} />, iconBox: 2 },
    { value: "controle", icon: <FigmaIcon name="rv-controle" size={20} />, iconBox: 2 },
  ];
  return (
    <Box
      role="radiogroup"
      sx={{
        position: "relative",
        display: "flex",
        p: "2px",
        bgcolor: tokens.grisClair2,
        border: `1px solid ${tokens.grisMoyen1}`,
        borderRadius: tokens.radius.ui,
      }}
    >
      {/* Sliding navy pill behind the active segment. */}
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          top: 2,
          bottom: 2,
          left: 2,
          width: "calc(50% - 2px)",
          borderRadius: "6px",
          bgcolor: tokens.bleuFonce,
          filter: "drop-shadow(0px 2px 3px rgba(4,27,68,0.18))",
          transform: view === "global" ? "translateX(0)" : "translateX(100%)",
          transition: "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
        }}
      />
      {segments.map((segment) => {
        const active = segment.value === view;
        return (
          <ButtonBase
            key={segment.value}
            role="radio"
            aria-checked={active}
            aria-label={tr("viewCountAria", { view: t(segment.value), count: formatCount(counts[segment.value]) })}
            onClick={() => onChange(segment.value)}
            sx={{
              position: "relative",
              flex: "1 1 0",
              minWidth: 0,
              minHeight: 44,
              px: { xs: 0.75, sm: 1.5 },
              borderRadius: "6px",
              gap: 0,
              color: active ? tokens.blanc : tokens.bleuFonce,
              transition: "color 200ms ease",
            }}
          >
            <Box sx={{ p: `${segment.iconBox}px`, display: "flex", flexShrink: 0 }}>{segment.icon}</Box>
            {/* The count is smaller than the name, so the name still leads; on narrow phones it drops under the name. */}
            <Typography component="span" sx={{ minWidth: 0, display: "inline-flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: 0.5, fontSize: 14, lineHeight: "normal", fontWeight: active || segment.value === "global" ? 600 : 500, whiteSpace: "nowrap" }}>
              <span>{t(segment.value)}</span>
              <Box component="span" sx={{ fontSize: 12, fontWeight: 400 }}>({formatCount(counts[segment.value])})</Box>
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

function ScoreNumber({ value, color, slashColor = tokens.gris }: { value: number; color: string; slashColor?: string }) {
  const animated = useCountUp(value);
  const [whole, decimal] = displayScore(animated).toFixed(1).split(".");
  return (
    <Box component="p" sx={{ m: 0, fontWeight: 700, color, whiteSpace: "nowrap", lineHeight: 0.74, display: "flex", alignItems: "flex-end", transition: "color 250ms ease" }}>
      <Box component="span" sx={{ fontSize: 68 }}>{whole}</Box>
      <Box component="span" sx={{ fontSize: 32, lineHeight: 0.6 }}>,</Box>
      <Box component="span" sx={{ fontSize: 68 }}>{decimal}</Box>
      <Box component="span" sx={{ fontSize: 24, color: slashColor, lineHeight: 0.8 }}>/5</Box>
    </Box>
  );
}

/**
 * Réputation, rebuilt from option F2 in the prototype's style: the advisor selector (label inside) above the switch,
 * the score in its tinted box between two laurels with the verdict under it, the star rows on the right (desktop),
 * and the explanation in an info box whose "En savoir plus" opens a window (desktop) or a sheet (phones).
 */
export function ReputationCard({ agencyOpen, onOpenAgencies }: { agencyOpen: boolean; onOpenAgencies: () => void }) {
  const t = useTranslations("Reputation");
  const tf = useTranslations("VarianteFinale.reputation");
  const { agency, team, reviews, scoreView, setScoreView, scoreCollaboratorId, filters, setFilters, goToSection } = useCertificate();
  const { useCase, agencyName } = useCaseData();
  const showAgency = Boolean(useCase?.group);
  const scoreAgencyId = showAgency ? filters.agencyId : undefined;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  // 2026-11-27: the score also follows the activité professionnelle. It is the filters’ « Activité professionnelle »
  // (one setting, like the person and Collaborateur): one chosen here, or the ones chosen in the filters.
  const agencyReviews = useMemo(() => scoreAgencyId ? reviews.filter((review) => review.agencyId === scoreAgencyId) : reviews, [reviews, scoreAgencyId]);
  // 2026-12-02: the activité professionnelle comes first. It lists every activity of the page (or of the chosen agency);
  // the person or the agency is then chosen among those who do it.
  const offered = useMemo(() => activitiesWithReviews(agency, reviews), [agency, reviews]);
  const activityIds = useMemo(() => filters.activities ?? [], [filters.activities]);
  const teamCount = useTeamCount(scoreView, activityIds);
  // The group's agencies that have reviews in the chosen activity (all of them without one).
  const agencyCount = useMemo(() => {
    if (!activityIds.length) return agency.sisterAgencyIds.length;
    const branches = new Set(agency.sisterAgencyIds);
    return new Set(reviews.filter((review) => review.agencyId && branches.has(review.agencyId) && activityIds.includes(review.activity)).map((review) => review.agencyId)).size;
  }, [agency.sisterAgencyIds, reviews, activityIds]);
  const scoreActivityId = activityIds.length === 1 ? activityIds[0] : undefined;
  const scoped = useMemo(() => (activityIds.length ? agencyReviews.filter((review) => activityIds.includes(review.activity)) : agencyReviews), [agencyReviews, activityIds]);
  const setScoreActivity = (id: string | undefined) => {
    const keep = id ? offered.find((activity) => activity.id === id)?.categories.map((item) => item.id) ?? [] : null;
    const next = { ...filters, activities: id ? [id] : [], products: keep ? filters.products.filter((item) => keep.includes(item)) : filters.products };
    // A person or an agency who doesn't do the new activity no longer fits: back to the whole team / every agency.
    if (id) {
      const inActivity = reviews.filter((review) => review.activity === id);
      if (next.collaboratorId && !inActivity.some((review) => review.collaboratorId === next.collaboratorId)) next.collaboratorId = undefined;
      if (next.agencyId && !inActivity.some((review) => review.agencyId === next.agencyId)) next.agencyId = undefined;
    }
    setFilters(next);
  };
  const singleActivity = offered.length === 1 ? offered[0] : undefined;
  const activityText = singleActivity?.label ?? (scoreActivityId ? activityLabel(scoreActivityId) : activityIds.length > 1 ? `${activityIds.length} activités` : `Toutes les activités (${offered.length})`);
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);

  const summary = useMemo(
    () => summarize(reviewsForScore(scoped, scoreView, scoreCollaboratorId)),
    [scoped, scoreView, scoreCollaboratorId],
  );
  const counts = useMemo(
    () => ({
      global: reviewsForScore(scoped, "global", scoreCollaboratorId).length,
      controle: reviewsForScore(scoped, "controle", scoreCollaboratorId).length,
    }),
    [scoped, scoreCollaboratorId],
  );
  // A one-person company (Case 3): the scores are that person’s, shown as chosen, with nothing else to pick.
  const solo = team.length === 1;
  const person = solo ? team[0] : team.find((member) => member.id === scoreCollaboratorId);
  // No team (Cases 5 and 10, 2026-11-30): no Collaborateur field. With one field left, it takes the whole right half.
  const showPerson = !showAgency && team.length > 0;
  const showActivity = showAgency || offered.length > 0;
  const pair = (showPerson || showAgency) && showActivity;
  const visible = summary.average !== null && isPublic(summary.count, agency.publicThreshold);
  const controle = scoreView === "controle";
  const accent = controle ? tokens.vertOs : tokens.bleu400;
  const ink = controle ? tokens.vertOs : tokens.bleuFonce;
  // 2026-12-24 (JD finds the grey box dull): two looks to try, chosen with ?score=1 (navy medal) or ?score=2 (gold award)
  // in the address. Without it, the box stays as before.
  const [scoreStyle, setScoreStyle] = useState<"" | "navy" | "gold">("");
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("score");
    setScoreStyle(value === "1" ? "navy" : value === "2" ? "gold" : "");
  }, []);
  const look = scoreStyle === "navy"
    ? {
        background: controle
          ? "radial-gradient(120% 130% at 50% 0%, #1F8A78 0%, #0E5A4E 45%, #073A33 100%)"
          : "radial-gradient(120% 130% at 50% 0%, #14498F 0%, #062A5E 45%, #041B44 100%)",
        border: "none", shadow: controle ? "0 10px 30px rgba(7, 58, 51, 0.25)" : "0 10px 30px rgba(4, 27, 68, 0.25)", bar: "",
        number: tokens.blanc, slash: "rgba(255, 255, 255, 0.6)", laurel: "#FFC93C", emptyStar: "rgba(255, 255, 255, 0.4)",
        verdict: tokens.blanc, caption: "rgba(255, 255, 255, 0.72)", starSize: 24,
      }
    : scoreStyle === "gold"
    ? {
        background: controle
          ? "linear-gradient(165deg, #F1FBF8 0%, #D9F3EC 60%, #BFE9DE 100%)"
          : "linear-gradient(165deg, #FFFBEA 0%, #FFF1C2 60%, #FFE39A 100%)",
        border: `1px solid ${controle ? "#9ED9CB" : "#F3D27C"}`, shadow: "none",
        bar: controle ? "linear-gradient(90deg, #2E9C89, #7FD9C7, #2E9C89)" : "linear-gradient(90deg, #FFB400, #FFD84D, #FFB400)",
        number: controle ? "#1F7F6F" : tokens.bleuFonce, slash: controle ? "#4E8F84" : "#9A7B2E", laurel: controle ? "#2E9C89" : "#D49A00",
        emptyStar: controle ? "#8CCFC1" : "#E2B44A", verdict: tokens.bleuFonce, caption: controle ? "#3F6B63" : "#7A6431", starSize: 28,
      }
    : null;

  const openBucket = (stars: StarBucket) => {
    setFilters({
      ...emptyFilters,
      agencyId: scoreAgencyId,
      activities: activityIds,
      note: { stars, exact: true },
      type: controle ? "controle" : undefined,
      collaboratorId: scoreCollaboratorId,
    });
    // 2026-12-04: no sheet any more: the page goes down to Avis, which shows the first 3 reviews of that note (with its chip
    // to clear it). Only « Voir tous les avis » opens the sheet.
    goToSection("avis");
  };
  // 2026-12-08: the shine of the hero's score box (Version Cartes) on this one too, phones included: a light sweeps across
  // (2.1 s), rests 2.9 s, again and again; only while the box is on screen, never for people who turn animations off.
  const scoreBoxRef = useRef<HTMLDivElement>(null);
  const shineRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = scoreBoxRef.current;
    const shine = shineRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!box || !shine || reducedMotion.matches) return;
    let animation: Animation | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      if (entry.intersectionRatio < 0.4) { animation?.pause(); return; }
      if (animation) { animation.play(); return; }
      animation = shine.animate([
        { opacity: 0, transform: "translateX(-78%)", easing: "cubic-bezier(.25,.6,.45,1)" },
        { opacity: 1, transform: "translateX(-40%)", offset: 0.1 },
        { opacity: 0.9, transform: "translateX(31%)", offset: 0.29 },
        { opacity: 0, transform: "translateX(78%)", offset: 0.42 },
        { opacity: 0, transform: "translateX(78%)" },
      ], { duration: 5000, iterations: Infinity });
    }, { threshold: [0, 0.4] });
    observer.observe(box);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }, [visible, scoreView]);
  const scoreBoxBackground = controle
    ? "linear-gradient(120deg, rgba(67, 182, 163, 0.01) 0%, rgba(38, 128, 112, 0.10) 100%)"
    : "linear-gradient(120deg, rgba(44, 149, 255, 0.01) 0%, rgba(26, 89, 153, 0.10) 100%)";

  return (
    <Box component="section" id="note" aria-labelledby="reputation-heading" sx={{ ...cardSx, scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`, px: { xs: 1.5, md: 2 }, gap: { xs: 2, md: 3 } }}>
      <Typography id="reputation-heading" component="h2" sx={{ fontSize: 14, fontWeight: 700, color: tokens.vertOs, letterSpacing: "0.8px", textTransform: "uppercase", lineHeight: "normal" }}>
        {t("eyebrow")}
      </Typography>

      {/* 2026-11-27: the controls in one row across the top (phones: one under the other): the Tous / Contrôlés tabs first,
          then the person and the activité professionnelle, each opening its sheet. Under a line, the score and the star rows
          side by side, so the two columns weigh the same. */}
      {/* Desktop: the same columns as the score and the stars below, so the tabs fill the left half (to the centre line)
          and the two fields share the right half. All three are 56 px tall. */}
      {/* 900–1199 px: the tabs on their own row, the two fields under them, one under each half. */}
      <Box sx={{ display: "grid", rowGap: 1.5, columnGap: { xs: 1.5, md: 3 }, alignItems: "stretch", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 1px minmax(0, 1fr)" } }}>
        <Box sx={{ gridColumn: { md: "1 / -1", lg: "auto" }, display: "flex", "& > *": { flex: 1, minHeight: 56, boxSizing: "border-box" } }}>
          <ViewToggle view={scoreView} counts={counts} onChange={(view) => {
            setScoreView(view);
            // 2026-12-04: desktop stays where it is (the whole card is on screen); phones still bring Réputation to the top.
            if (window.matchMedia("(min-width: 900px)").matches) return;
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            document.getElementById("note")?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
          }} />
        </Box>
        <Box aria-hidden sx={{ display: { xs: "none", lg: "block" } }} />
        {(showAgency || showPerson || showActivity) && <Box sx={{ display: "grid", gap: 1.5, "& > *": { minHeight: 56, height: "100%" },
          gridTemplateColumns: pair
            ? { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) minmax(0, 1fr)", md: "minmax(0, 1fr) 1px minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" }
            : "minmax(0, 1fr)",
          gridColumn: { md: "1 / -1", lg: "auto" }, columnGap: { md: 3, lg: 1.5 },
          "& > :nth-of-type(2)": { gridColumn: { md: 3, lg: "auto" } } }}>
          {/* 2026-12-02: the activity first; the agency or the person is then chosen among those who do it. */}
          {showActivity && (
            <PickerField
              label="Activité professionnelle"
              dense
              opensSide
              // No icon (2026-11-27): the label says what it is, and the longest activities fit in a quarter of the card.
              avatar={false}
              valueText={activityText}
              emptyText={`Toutes les activités (${offered.length})`}
              changeLabel="Changer d’activité"
              onClick={() => setActivityOpen(true)}
              expanded={activityOpen}
              popupRole={singleActivity ? "dialog" : "listbox"}
            />
          )}
          {showAgency && <PickerField
            label="Agence"
            avatar={false}
            valueText={agencyName(scoreAgencyId)}
            emptyText={`Toutes les agences (${formatCount(agencyCount)})`}
            changeLabel="Changer d’agence"
            onClick={onOpenAgencies}
            expanded={agencyOpen}
            dense
            opensSide
          />}
          {showPerson && <PickerField
            label="Données affichées pour"
            person={person}
            avatar={Boolean(person)}
            emptyText={`${t("wholeTeam")} (${teamCount})`}
            changeLabel={t("changeCollaborator")}
            onClick={() => setPickerOpen(true)}
            expanded={pickerOpen}
            readOnly={solo}
            dense
            opensSide
          />}
        </Box>}
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1fr)" }, gap: { xs: 2, md: 3 } }}>
        <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          {visible ? (
            <Box
              ref={scoreBoxRef}
              sx={{
                position: "relative",
                overflow: "hidden",
                isolation: "isolate",
                flex: { md: 1 },
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                px: 1.5,
                py: 2.5,
                borderRadius: tokens.radius.ui,
                border: look ? look.border : `1px solid ${tokens.grisMoyen1}`,
                background: look ? look.background : scoreBoxBackground,
                boxShadow: look?.shadow,
                // The gold look's coloured top edge.
                "&::before": look?.bar ? { content: '""', position: "absolute", left: 0, right: 0, top: 0, height: 5, background: look.bar } : undefined,
                textAlign: "center",
              }}
            >
              {/* The shine: a white light with a tint of the view's colour at its edges, under the score and the text. */}
              <Box ref={shineRef} component="span" aria-hidden sx={{
                position: "absolute", inset: "-55%", zIndex: -1, pointerEvents: "none", opacity: 0,
                background: controle
                  ? "linear-gradient(108deg, transparent 28%, rgba(67,182,163,0.16) 40%, rgba(255,255,255,0.95) 48%, rgba(67,182,163,0.14) 56%, transparent 70%)"
                  : "linear-gradient(108deg, transparent 28%, rgba(44,149,255,0.16) 40%, rgba(255,255,255,0.95) 48%, rgba(44,149,255,0.14) 56%, transparent 70%)",
              }} />
              <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 2 } }}>
                <Laurel side="left" color={look ? look.laurel : ink} height={96} />
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5 }}>
                  <ScoreNumber value={summary.average!} color={look ? look.number : ink} slashColor={look?.slash} />
                  <Rating value={summary.average} precision={0.1} readOnly aria-label={t("scoreAria", { score: formatScore(summary.average!) })} icon={<StarRounded fontSize="inherit" />} emptyIcon={<StarBorderRounded fontSize="inherit" />} sx={{ fontSize: look ? look.starSize : 24, ...(look && { "& .MuiRating-iconEmpty": { color: look.emptyStar } }) }} />
                </Box>
                <Laurel side="right" color={look ? look.laurel : ink} height={96} />
              </Box>
              <Typography component="p" sx={{ mt: 0.5, fontSize: { xs: 20, md: 22 }, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em", color: look ? look.verdict : tokens.bleuFonce }}>
                {t(`heading.${headingFor(summary.average!)}`)}
              </Typography>
              <Typography sx={{ fontSize: 14, color: look ? look.caption : tokens.gris, lineHeight: 1.4 }}>
                {t(`scoreCaption.${scoreView}`, { count: formatCount(summary.count) })}
              </Typography>
            </Box>
          ) : (
            <Typography sx={{ fontSize: 14, color: tokens.gris }}>{t("notPublic")}</Typography>
          )}
        </Box>

        {visible && (
          <>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
              {/* No visible title: the star rows speak for themselves; screen readers still hear "Répartition des notes". */}
              <Box component="ul" aria-label={tf("distribution")} sx={{ listStyle: "none", m: 0, p: 0, flex: { md: 1 }, display: "flex", flexDirection: "column", justifyContent: "center", gap: 0.25 }}>
                {([5, 4, 3, 2, 1] as StarBucket[]).map((stars) => {
                  const count = summary.buckets[stars];
                  // Each note's share of all the reviews of the view, under its count.
                  // A few reviews out of many still show as "< 1 %", not "0 %".
                  const percent = summary.count ? (count / summary.count) * 100 : 0;
                  const share = count > 0 && percent < 0.5 ? "< 1" : String(Math.round(percent));
                  return (
                    <li key={stars}>
                      <ButtonBase
                        onClick={() => openBucket(stars)}
                        aria-label={t("bucketLabel", { stars, count: formatCount(count) })}
                        sx={{ width: "100%", minHeight: 40, gap: 1.25, px: 0.5, mx: -0.5, borderRadius: "8px", "&:hover": { bgcolor: tokens.grisClair1 }, "&:hover .bucket-count": { textDecoration: "underline" } }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", fontWeight: 600, lineHeight: "normal", whiteSpace: "nowrap" }}>
                          <Box component="span" sx={{ fontSize: 15, fontWeight: 700, color: tokens.bleuFonce }}>{stars}</Box>
                          <StarRounded aria-hidden sx={{ fontSize: 16, color: tokens.rating, ml: "1px" }} />
                        </Box>
                        {/* 2026-12-03: the share is written in the bar (white at the end of the fill, or just after a short fill),
                            so each row is one line: the stars, the bar, the count. */}
                        <Box sx={{ position: "relative", flex: 1, minWidth: 0, height: 22, borderRadius: "11px", bgcolor: tokens.grisMoyen1, overflow: "hidden", display: "flex", alignItems: "center" }}>
                          <Box
                            sx={{
                              height: "100%",
                              flexShrink: 0,
                              borderRadius: "11px",
                              // 2026-12-04: Tous les avis in the stars' yellow (Avis Contrôlés keeps its green).
                              bgcolor: controle ? accent : tokens.rating,
                              display: "flex", alignItems: "center", justifyContent: "flex-end",
                              // The bar fills to the note's share of all the reviews (74 % = three quarters full).
                              width: `${Math.max(count ? 3 : 0, percent)}%`,
                              transition: "width 500ms cubic-bezier(0.2, 0, 0, 1), background-color 200ms ease",
                            }}
                          >
                            {percent >= 16 && <Box component="span" sx={{ pr: 1, fontSize: 12, fontWeight: 700, lineHeight: 1, color: controle ? tokens.blanc : tokens.bleuFonce, whiteSpace: "nowrap" }}>{share}&nbsp;%</Box>}
                          </Box>
                          {percent < 16 && <Box component="span" sx={{ pl: 0.75, fontSize: 12, fontWeight: 600, lineHeight: 1, color: "#5d7387", whiteSpace: "nowrap" }}>{share}&nbsp;%</Box>}
                        </Box>
                        <Typography className="bucket-count" component="span" sx={{ width: 52, flexShrink: 0, textAlign: "right", fontSize: 15, fontWeight: 700, lineHeight: 1.2, color: tokens.bleuFonce, whiteSpace: "nowrap" }}>
                          {formatCount(count)}
                        </Typography>
                        <Chevron color={tokens.gris} />
                      </ButtonBase>
                    </li>
                  );
                })}
              </Box>
            </Box>
          </>
        )}
      </Box>

      {/* The explanation stands out in an info box; "En savoir plus" opens a window on desktop, a sheet on phones. */}
      <Box
        sx={{
          display: "flex",
          gap: 1.5,
          alignItems: "flex-start",
          p: 2,
          borderRadius: tokens.radius.ui,
          // Information blue in both views; only the badge turns green for Avis Contrôlés.
          bgcolor: tokens.bleu5,
          border: `1px solid ${tokens.bleu20}`,
        }}
      >
        <Box sx={{ mt: "2px", flexShrink: 0 }}><FigmaIcon name={controle ? "rv-controle" : "rv-all"} size={22} /></Box>
        <Typography sx={{ fontSize: 14, lineHeight: 1.6, color: tokens.bleuFonce }}>
          {controle ? t("explainControle", { since: agency.memberSince }) : t("explainGlobal")}{" "}
          <Link
            component="button"
            onClick={() => setLearnMoreOpen(true)}
            aria-haspopup="dialog"
            sx={{ fontSize: 14, fontWeight: 700, lineHeight: 1.6, color: tokens.bleu600, textDecorationColor: "currentColor", verticalAlign: "baseline" }}
          >
            {t("learnMore")}
          </Link>
        </Typography>
      </Box>

      {/* Desktop: a side sheet from the right, like the filters and the sort. Phones: a bottom sheet. */}
      <CollaboratorPicker
        side
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selectedId={scoreCollaboratorId}
        onSelect={(id) => setFilters(withCollaborator(filters, id, agency, reviews))}
        view={scoreView}
        activities={activityIds}
        // 2026-12-04: the same sheet as « Voir toute l’équipe », with its title; only the tap differs (here it chooses).
        title={<SheetTitle title="L’équipe" of={placeLabel(agency, Boolean(useCase?.group))} />}
      />
      <ActivityPicker open={activityOpen} onClose={() => setActivityOpen(false)} selectedId={scoreActivityId} onSelect={setScoreActivity} view={scoreView} reviews={reviews} />
      <DefinitionsSheet open={learnMoreOpen} onClose={() => setLearnMoreOpen(false)} initial={scoreView} view={scoreView} />
    </Box>
  );
}
