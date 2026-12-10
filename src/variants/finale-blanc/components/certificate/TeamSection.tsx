"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Link from "@mui/material/Link";
import WorkOutlineRounded from "@mui/icons-material/WorkOutlineRounded";
import StarRounded from "@mui/icons-material/StarRounded";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import Facebook from "@mui/icons-material/Facebook";
import Instagram from "@mui/icons-material/Instagram";
import LinkedIn from "@mui/icons-material/LinkedIn";
import { useTranslations } from "next-intl";
import { Fragment, useEffect, useMemo, useState } from "react";
import { closeAllSheets } from "@/variants/finale-blanc/components/ui/sheetStack";
import { ListSearchBar, LoadMore, SheetTitle, sortList, useContinuousCount, type ListSort } from "@/variants/finale-blanc/components/ui/ListToolbar";
import { ReportSheet } from "@/variants/finale-blanc/components/reviews/ReportSheet";
import { ReviewCard } from "@/variants/finale-blanc/components/reviews/ReviewCard";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { StaffAvatar } from "@/variants/finale-blanc/components/ui/StaffAvatar";
import { CollaboratorRow } from "./CollaboratorPicker";
import type { Collaborator, Review } from "@/data/types";
import { formatCount, formatScore } from "@/lib/format";
import { normalize } from "@/lib/assistant";
import { isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { useCaseData, placeLabel } from "@/variants/finale-blanc/cases";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import { CardTitle } from "./ReputationCard";
import { InfoLine, ProfileCard, ProfileLines, ProfileName, RatingSummary, ReviewsHead, RoundAction, reviewsFootSx } from "./ProfileCard";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";

const networks = [
  { key: "instagram", icon: <Instagram /> },
  { key: "facebook", icon: <Facebook /> },
  { key: "linkedin", icon: <LinkedIn /> },
] as const;

/** « collaboratrice » or « collaborateur »: the civility when known, else the job title (Négociatrice, Chargée…). */
const isWoman = (person: Collaborator) => (person.gender ? person.gender === "f" : /(trice|ée|ère|euse|ive|ante|ente)\b/i.test(person.role));

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;


/** Instagram, Facebook, LinkedIn in one dark blue (from option G). */
function SocialLinks({ person }: { person: Collaborator }) {
  const t = useTranslations("Team");
  return (
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.5 }}>
      {networks.map(({ key, icon }) => person.socials[key] ? (
        <IconButton
          key={key} component="a" href={person.socials[key]} target="_blank" rel="noopener noreferrer"
          aria-label={t("social", { network: t(`networks.${key}`), name: person.name })}
          sx={{ width: 40, height: 40, color: tokens.bleuFonce, "&:hover": { bgcolor: tokens.bleu10 }, "& svg": { fontSize: 20 }, ...focusSx }}
        >
          {icon}
        </IconButton>
      ) : null)}
    </Box>
  );
}

/**
 * Under the job, centred in a chip: « 4,8 ★ · 42 avis » in the type of the profile's scores (bold score, semibold count).
 * With Avis Contrôlés chosen in the Réputation tabs the writing turns green (the site's Avis Contrôlés green) and ends with the Contrôlé seal.
 */
function PersonScore({ average, count, controlled }: { average: number | null; count: number; controlled: boolean }) {
  const t = useTranslations("Team");
  const tr = useTranslations("Reputation.views");
  const color = controlled ? tokens.vertOs : tokens.bleuFonce;
  // 2026-12-04: below the publication threshold, no score and no count: « Pas encore de note ». 2026-12-09: the threshold is 1 review.
  if (average === null) {
    return (
      <Box sx={{ mt: 0.75, alignSelf: "center", display: "inline-flex", alignItems: "center", height: 30, px: 1.25, borderRadius: "8px", border: `1px dashed ${tokens.grisMoyen1}`, whiteSpace: "nowrap", fontSize: 12, fontWeight: 600, color: tokens.gris }}>
        {NO_SCORE}
      </Box>
    );
  }
  return (
    <Box
      sx={{
        mt: 0.75, alignSelf: "center", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 0.5,
        height: 30, px: 1.25, borderRadius: "8px", border: "1px solid", whiteSpace: "nowrap", color,
        // The light grey of the Réputation tabs' track; only the writing changes colour.
        bgcolor: tokens.grisClair2,
        borderColor: tokens.grisMoyen1,
        transition: "color 200ms ease",
      }}
    >
      {average !== null && (
        <>
          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontSize: 15, fontWeight: 700, lineHeight: 1 }}>
            {formatScore(average)}
            <StarRounded aria-hidden sx={{ fontSize: 16, color: tokens.rating }} />
          </Box>
          <Box component="span" aria-hidden sx={{ fontSize: 12, opacity: 0.55 }}>·</Box>
        </>
      )}
      <Box component="span" sx={{ fontSize: 12, fontWeight: 600, lineHeight: 1 }}>{t("reviewCount", { count: formatCount(count) })}</Box>
      {controlled && (
        <Box component="span" role="img" aria-label={tr("controle")} sx={{ display: "inline-flex" }}>
          <FigmaIcon name="rv-controle" size={16} />
        </Box>
      )}
    </Box>
  );
}

const NO_SCORE = "Pas encore de note";

/** A person: a white card with a thin border that lifts on hover, like the reviews in the Avis card. */
const personCardSx = {
  height: "100%",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 0.5,
  pt: 2.5,
  pb: 1,
  px: 1,
  bgcolor: tokens.blanc,
  border: "1px solid #d6e4f3",
  borderRadius: tokens.radius.ui,
  textAlign: "center",
  transition: "box-shadow 200ms ease, transform 200ms ease, border-color 200ms ease",
  "@media (hover: hover)": {
    "&:hover": { boxShadow: "0px 10px 28px 0px rgba(4, 27, 68, 0.16)", transform: "translateY(-2px)", borderColor: "transparent" },
  },
  "@media (prefers-reduced-motion: reduce)": { "&:hover": { transform: "none" } },
} as const;

/** A line of the « Toute l'équipe » sheet: the portrait, the name, the job and the score. */

/** Desktop: the same size and place as Afficher plus d’avis in the Avis card. */
const teamButtonSx = { width: { md: "auto" }, minWidth: { md: 180 }, px: { md: 2.5 }, alignSelf: { md: "flex-end" } } as const;

/**
 * L'équipe (cards and profile from option G, in H's look): the score sits beside the number of reviews under the job; a tap opens the profile,
 * a side sheet on desktop and a bottom sheet on phones.
 */
export function TeamSection() {
  const t = useTranslations("Team");
  const tv = useTranslations("VarianteFinale.team");
  const { team, reviews, agency, scoreView, scoreCollaboratorId, setScoreCollaboratorId, filters, setFilters, reviewSort, setReviewSort } = useCertificate();
  const { sector, useCase } = useCaseData();
  const [allOpen, setAllOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ListSort>("az");
  const [selectedId, setSelectedId] = useState<string>();
  const [reporting, setReporting] = useState<Review | null>(null);
  // 2026-12-04: everyone in the team is listed (the group page's agency sheet says « 147 collaborateurs »); a score shows only
  // from the publication threshold on, else « Pas encore de note ».
  const people = useMemo(() => team.map((person) => {
    const summary = summarize(reviewsForScore(reviews, scoreView, person.id));
    return { person, summary: { ...summary, average: isPublic(summary.count, agency.publicThreshold) ? summary.average : null } };
  }), [team, reviews, scoreView, agency.publicThreshold]);
  const selected = people.find(({ person }) => person.id === selectedId);
  // While searching, every match shows (no "Voir toute l'équipe"); each word must be in the name or the job, accents ignored.
  const words = normalize(query).split(" ").filter(Boolean);
  // A → Z by default (2026-11-30), or by score, from the sort in the search bar.
  // 2026-12-04: whatever the order, the people without a score yet come last, under « Pas encore de note (N) ».
  const sorted = (() => {
    const all = sortList(people, sort, ({ person }) => person.name, ({ summary }) => summary.average);
    return [...all.filter(({ summary }) => summary.average !== null), ...all.filter(({ summary }) => summary.average === null)];
  })();
  const matches = words.length ? sorted.filter(({ person }) => words.every((word) => normalize(`${person.name} ${person.role}`).includes(word))) : sorted;
  // 4 cards in the section; the sheet shows everyone, 20 at a time (a new search or sort starts again at 20).
  // The section: Meilleures notes first (2026-11-30), no sort to choose; the sheet: A → Z by default, with the sort.
  const shown = sortList(people, "best", ({ person }) => person.name, ({ summary }) => summary.average).slice(0, 4);
  // The sentence under the title (2026-12-03): who the 4 cards are, out of the whole team.
  const plural = sector.team === "Équipe" ? "collaborateurs" : sector.team.toLowerCase();
  const singular = plural.replace(/s$/, "");
  const lead = people.length > shown.length
    ? `Nos ${shown.length} ${plural} les mieux notés, parmi les ${formatCount(people.length)} membres de l’équipe.`
    : people.length > 1
      ? `Nos ${people.length} ${plural} et leurs avis clients.`
      : people.length === 1 ? `Notre ${singular} et ses avis clients.` : null;
  const [listCount, moreList] = useContinuousCount(`${allOpen}|${query}|${sort}`);
  // 2026-12-04: opened from a link (#equipe, « Voir toute l'équipe » in the group page's agency sheet).
  useEffect(() => {
    const open = () => setAllOpen(true);
    window.addEventListener("open-all-team", open);
    return () => window.removeEventListener("open-all-team", open);
  }, []);
  // The profile shows both scores with their number of reviews, whichever view the page is on.
  const scores = selected
    ? (["global", "controle"] as const).map((view) => ({ view, ...summarize(reviewsForScore(reviews, view, selected.person.id)) }))
    : [];
  const recent = selected ? reviewsForScore(reviews, scoreView, selected.person.id).slice().sort((a, b) => a.daysAgo - b.daysAgo).slice(0, 3) : [];

  // A person tapped again in a collaborator list (2026-11-30) opens their profile here.
  useEffect(() => {
    const open = (event: Event) => {
      const id = (event as CustomEvent<{ id: string }>).detail.id;
      if (!team.some((person) => person.id === id)) return;
      event.preventDefault();
      setSelectedId(id);
    };
    window.addEventListener("open-collaborator", open);
    return () => window.removeEventListener("open-collaborator", open);
  }, [team]);

  /** Each score opens « Tous les avis » on this person's reviews, in that view (all of them, or the controlled ones only). */
  const seeReviews = (view: "global" | "controle") => {
    if (!selected) return;
    // 2026-12-03: « Tous les avis » opens over the profile, on this person's reviews. Its back arrow returns to the profile
    // and puts the filters back as they were; its × closes everything (the person stays chosen, as before).
    const before = { filters, reviewSort, scoreCollaboratorId };
    setFilters({ ...emptyFilters, collaboratorId: selected.person.id, type: view === "controle" ? "controle" : undefined });
    setScoreCollaboratorId(selected.person.id);
    setReviewSort("recent");
    window.dispatchEvent(new CustomEvent("open-all-reviews", {
      detail: {
        backLabel: `Retour au profil de ${selected.person.name}`,
        onBack: () => {
          setFilters(before.filters);
          setReviewSort(before.reviewSort);
          setScoreCollaboratorId(before.scoreCollaboratorId);
        },
        onClose: () => {
          setSelectedId(undefined);
          setAllOpen(false);
          closeAllSheets();
        },
      },
    }));
  };

  return (
    <Box component="section" aria-labelledby="team-title" sx={{ bgcolor: tokens.blanc, borderRadius: tokens.radius.major, boxShadow: tokens.shadowCard, px: 1.5, py: { xs: 1.5, md: 2 }, display: "flex", flexDirection: "column", gap: 2 }}>
      {/* Case 4: the team as the trade calls it (Nos négociateurs, Nos conseillers, Nos moniteurs, L’équipe). */}
      <CardTitle id="team-title" eyebrow={sector.team === "Équipe" ? "L’équipe" : `Nos ${sector.team.toLowerCase()}`} heading={`L’équipe de ${placeLabel(agency, Boolean(useCase?.group))}`} />
      {lead && <Typography sx={{ fontSize: 14, color: tokens.gris }}>{lead}</Typography>}
      <Box id="team-grid" component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 1, md: 2 } }}>
        {shown.map(({ person, summary }) => (
          <li key={person.id}>
            <Box component="article" sx={personCardSx}>
              <ButtonBase onClick={() => setSelectedId(person.id)} aria-label={t("openProfile", { name: person.name })} aria-haspopup="dialog" sx={{ flex: "1 0 auto", flexDirection: "column", justifyContent: "flex-start", width: "100%", px: 0.5, borderRadius: tokens.radius.ui, ...focusSx }}>
                <Box sx={{ position: "relative", borderRadius: "50%", p: "3px", bgcolor: tokens.blanc, boxShadow: "0 0 0 1px #d6e4f3" }}>
                  <StaffAvatar person={person} size={80} />
                </Box>
                <Typography component="h3" sx={{ mt: 1, fontSize: 16, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce }}>{person.name}</Typography>
                <Typography sx={{ fontSize: 13, color: tokens.gris, lineHeight: 1.35 }}>{person.role}</Typography>
                <PersonScore average={summary.average} count={summary.count} controlled={scoreView === "controle"} />
              </ButtonBase>
              <SocialLinks person={person} />
            </Box>
          </li>
        ))}
      </Box>
      {!people.length && <Typography sx={{ fontSize: 14, color: tokens.gris }}>{t("empty")}</Typography>}
      {/* Full width on phones and tablets; on desktop the size of Afficher plus d’avis, on the right. */}
      {/* Toute l'équipe (2026-11-30): the section keeps 4 cards; the button opens everyone in a sheet (search, sort, a continuous list). */}
      {people.length > 4 && <CtaButton variant="secondary" onClick={() => setAllOpen(true)} aria-haspopup="dialog" sx={teamButtonSx}>Voir toute l’équipe ({formatCount(people.length)})</CtaButton>}

      <ResponsiveSheet side open={allOpen} onClose={() => setAllOpen(false)} title={<SheetTitle title="L’équipe" of={placeLabel(agency, Boolean(useCase?.group))} />} closeLabel={t("close")} fullHeight under header={
        // 2026-12-04: the same sheet as Réputation's picker (narrow, no count chip); only the tap differs (here it opens the profile).
        <Box sx={{ px: 2, py: 1.5, display: "flex", flexDirection: "column", gap: 1, borderBottom: `1px solid ${tokens.grisMoyen1}`, flexShrink: 0 }}>
          <ListSearchBar value={query} onChange={setQuery} placeholder={tv("searchPlaceholder")} label={tv("search")} controls="all-team" sort={sort} onSort={setSort} compact />
        </Box>
      }>
        <Box id="all-team" component="ul" sx={{ listStyle: "none", m: 0, py: 1, px: 0 }}>
          {matches.slice(0, listCount).map(({ person, summary }, index, list) => (
            <Fragment key={person.id}>
            {summary.average === null && (index === 0 || list[index - 1].summary.average !== null) && (
              <Box component="li" sx={{ px: 2, pt: index ? 2.5 : 1, pb: 1, mt: index ? 1 : 0, borderTop: index ? `1px solid ${tokens.grisMoyen1}` : "none" }}>
                <Typography component="h3" sx={{ fontSize: 15, fontWeight: 600, color: tokens.bleuFonce }}>
                  {NO_SCORE} <Box component="span" sx={{ fontWeight: 500, color: tokens.gris }}>({matches.filter((item) => item.summary.average === null).length})</Box>
                </Typography>
                <Typography sx={{ fontSize: 13, lineHeight: 1.4, color: tokens.gris }}>Aucun avis pour l’instant : {matches.filter((item) => item.summary.average === null).length > 1 ? "leur note s’affichera" : "sa note s’affichera"} dès le premier.</Typography>
              </Box>
            )}
            <li>
              {/* 2026-12-04: the row of Réputation's picker, with a chevron (a tap opens the profile). */}
              <CollaboratorRow
                onClick={() => setSelectedId(person.id)}
                aria-haspopup="dialog"
                aria-label={t("openProfile", { name: person.name })}
                person={person}
                count={summary.count}
                average={summary.average}
                trailing={<Chevron />}
              />
            </li>
            </Fragment>
          ))}
        </Box>
        {words.length > 0 && !matches.length && (
          <Box role="status" sx={{ py: 4, px: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, textAlign: "center" }}>
            <Typography sx={{ fontSize: 15, color: tokens.gris }}>{tv("noMatch", { query: query.trim() })}</Typography>
            <Link component="button" onClick={() => setQuery("")} sx={{ fontSize: 14, fontWeight: 600, color: tokens.bleu600 }}>{tv("searchClear")}</Link>
          </Box>
        )}
        <LoadMore onMore={moreList} shown={Math.min(listCount, matches.length)} total={matches.length} noun="collaborateurs" allLabel="Toute l’équipe est affichée" />
      </ResponsiveSheet>

      <ResponsiveSheet
        side
        open={Boolean(selected)}
        onClose={() => {
          setSelectedId(undefined);
          setAllOpen(false);
        }}
        stacked={allOpen}
        onBack={allOpen ? () => setSelectedId(undefined) : undefined}
        backLabel="Retour à l’équipe"
        // 2026-12-03: over a list, the arrow goes back to it and the × closes everything, back to the page.
        keepClose
        onCloseAll={() => {
          setSelectedId(undefined);
          setAllOpen(false);
          closeAllSheets();
        }}
        title={selected && isWoman(selected.person) ? "Profil de la collaboratrice" : "Profil du collaborateur"}
        closeLabel={t("close")}
        dialogWidth={960}
      >
        {selected && (
          <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2.5 }}>
            {/* 2026-12-03 (option A): the profile card, as in an agency's sheet. The portrait (left on desktop, centred on
                phones), the name, the job and agency, the rating line (text); the round actions (e-mail, the networks) under it on
                phones, on its right on desktop. Every review of theirs opens from « Voir tous les avis » under the latest ones. */}
            <ProfileCard
              portrait={<StaffAvatar person={selected.person} size={120} />}
              actions={
                <>
                  <RoundAction href={`mailto:${selected.person.email}`} icon={<MailOutlineRounded />} label="E-mail" ariaLabel={`Écrire à ${selected.person.name} (${selected.person.email})`} />
                  {networks.map(({ key, icon }) => selected.person.socials[key] ? (
                    <RoundAction key={key} href={selected.person.socials[key]} external icon={icon} label={t(`networks.${key}`)} ariaLabel={t("social", { network: t(`networks.${key}`), name: selected.person.name })} />
                  ) : null)}
                </>
              }
            >
              <ProfileName>{selected.person.name}</ProfileName>
              <ProfileLines centered>
                <InfoLine icon={<WorkOutlineRounded />}>{selected.person.role} · {tv("agency")} {agency.city}</InfoLine>
                {isPublic(scores[0].count, agency.publicThreshold) ? (
                  <RatingSummary global={scores[0]} controle={scores[1]} />
                ) : (
                  <InfoLine icon={<FigmaIcon name="rv-all" size={18} />}>
                    {scores[0].count ? `${NO_SCORE} · ${t("reviewCount", { count: formatCount(scores[0].count) })}` : "Pas encore d’avis"}
                  </InfoLine>
                )}
              </ProfileLines>
            </ProfileCard>
            <ReviewsHead title={t("recentReviews")} count={reviewsForScore(reviews, "global", selected.person.id).length} onClick={() => seeReviews("global")} />
            {!recent.length && (
              <Typography sx={{ fontSize: 14, lineHeight: 1.5, color: tokens.gris }}>
                Les premiers avis sur {selected.person.name.split(" ")[0]} apparaîtront ici dès qu’ils auront été contrôlés.
              </Typography>
            )}
            {recent.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                onReport={setReporting}
                outlined
                inlineDetails
                detailsBackLabel={tv("backToProfile")}
              />
            ))}
            {/* 2026-12-03: « Voir tous les avis » opens Tous les avis filtered to this person (every review of theirs). */}
            {(() => {
              const count = reviewsForScore(reviews, "global", selected.person.id).length;
              return count > 0 ? (
                <CtaButton variant="secondary" onClick={() => seeReviews("global")} aria-haspopup="dialog" sx={reviewsFootSx}>
                  Voir tous les avis ({formatCount(count)})
                </CtaButton>
              ) : null;
            })()}
          </Box>
        )}
      </ResponsiveSheet>
      <ReportSheet review={reporting} onClose={() => setReporting(null)} />
    </Box>
  );
}
