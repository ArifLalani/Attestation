"use client";

import Box from "@mui/material/Box";
import ButtonBase, { type ButtonBaseProps } from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { RatingChip } from "@/variants/finale/components/ui/RatingChip";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";
import { StaffAvatar, TeamAvatar, CheckAvatar } from "@/variants/finale/components/ui/StaffAvatar";
import { formatCount } from "@/lib/format";
import { isPublic, reviewsForScore, summarize, type ScoreView } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { ListSearchBar, type ListSort } from "@/variants/finale/components/ui/ListToolbar";
import { useCertificate } from "@/components/certificate/CertificateContext";
import type { Collaborator } from "@/data/types";

type StaffSort = ListSort;

const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const rowSx = (selected: boolean) => ({
  width: "100%",
  justifyContent: "flex-start",
  gap: 1.5,
  px: 2,
  py: 1.25,
  minHeight: 60,
  textAlign: "left" as const,
  bgcolor: selected ? tokens.bleu10 : "transparent",
  "&:hover": { bgcolor: selected ? tokens.bleu10 : tokens.bleu5 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: -2 },
});


/**
 * One person in a team list (2026-12-04): the same row in Réputation's picker and in the L'équipe sheet. The 40 px portrait
 * (a check when chosen), the name, « job · N avis », the score chip; `trailing` adds the chevron where a tap opens the profile.
 */
export function CollaboratorRow({ person, count, average, selected = false, trailing, ...button }: {
  person: Collaborator;
  count: number;
  average: number | null;
  selected?: boolean;
  trailing?: React.ReactNode;
} & Omit<ButtonBaseProps, "children">) {
  const tp = useTranslations("VarianteFinale.picker");
  const { agency } = useCertificate();
  return (
    <ButtonBase {...button} sx={rowSx(selected)}>
      {selected ? <CheckAvatar /> : <StaffAvatar person={person} size={40} />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>{person.name}</Typography>
        {/* One line at any width (2026-12-04): a long job ends in « … », the number of reviews is never cut. */}
        <Typography sx={{ display: "flex", fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>
          <Box component="span" sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{person.role}</Box>
          <Box component="span" sx={{ flexShrink: 0, whiteSpace: "pre" }}>{tp("count", { count: formatCount(count) })}</Box>
        </Typography>
      </Box>
      {average !== null && isPublic(count, agency.publicThreshold) && <RatingChip value={average} />}
      {trailing}
    </ButtonBase>
  );
}

/** The reviews of the chosen activités professionnelles (2026-12-02: Réputation picks the activity first), all of them without one. */
function useActivityReviews(activities?: string[]) {
  const { reviews } = useCertificate();
  const key = activities?.join("|") ?? "";
  return useMemo(() => key ? reviews.filter((review) => key.split("|").includes(review.activity)) : reviews, [reviews, key]);
}

/**
 * Who is listed: without an activity, those with a score (enough reviews to publish one); with an activity (2026-12-02),
 * everyone with at least one review in it, since each such review was handled by someone: those below the threshold show
 * their number of reviews without a score.
 */
const listed = (count: number, threshold: number, activity: boolean) => (activity ? count > 0 : isPublic(count, threshold));

/** How many people can be chosen (2026-11-30): those with enough reviews for a score, shown as « Toute l’équipe (20) ».
 *  With `activities`, only the people with enough reviews in them. */
export function useTeamCount(view: ScoreView, activities?: string[]) {
  const { team, agency } = useCertificate();
  const reviews = useActivityReviews(activities);
  const key = activities?.join("|") ?? "";
  return useMemo(() => team.filter((person) => listed(summarize(reviewsForScore(reviews, view, person.id)).count, agency.publicThreshold, Boolean(key))).length, [team, reviews, view, agency.publicThreshold, key]);
}

/**
 * The team list shared by every place that picks a collaborator: the search field and the sort chips (`header`, pinned),
 * then "Toute l'équipe" and the staff above the publication threshold (`list`, scrolls).
 * `allowAll={false}` leaves out "Toute l'équipe" (Déposer un avis): tapping the chosen person again clears the choice.
 */
export function useCollaboratorChooser({ selectedId, onChoose, view, allowAll = true, activities }: { selectedId?: string; onChoose: (id: string | undefined) => void; view: ScoreView; allowAll?: boolean; /** Only the people who do these activities, with their reviews in them. */ activities?: string[] }) {
  const t = useTranslations("Collaborators");
  const { team, agency } = useCertificate();
  const reviews = useActivityReviews(activities);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<StaffSort>("az");
  const teamCount = useTeamCount(view, activities);

  const people = useMemo(() => {
    const scored = team
      .map((person) => ({ person, summary: summarize(reviewsForScore(reviews, view, person.id)) }))
      .filter(({ summary }) => listed(summary.count, agency.publicThreshold, Boolean(activities?.length)));
    const byName = (a: (typeof scored)[number], b: (typeof scored)[number]) => a.person.name.localeCompare(b.person.name, "fr");
    if (sort === "az") scored.sort(byName);
    else if (sort === "za") scored.sort((a, b) => byName(b, a));
    else scored.sort((a, b) => (sort === "best" ? 1 : -1) * ((b.summary.average ?? 0) - (a.summary.average ?? 0)) || byName(a, b));
    const words = normalize(query).split(" ").filter(Boolean);
    return words.length ? scored.filter(({ person }) => words.every((word) => normalize(`${person.name} ${person.role}`).includes(word))) : scored;
  }, [team, reviews, view, agency.publicThreshold, sort, query, activities?.length]);

  const choose = onChoose;

  // 2026-11-30: the same search as the team sheet (the sort as an icon in the bar). No count chip (2026-12-02): « Tous les collaborateurs (N) » says it.
  const header = (
    <Box sx={{ px: 2, py: 1.5, display: "flex", flexDirection: "column", gap: 1, borderBottom: `1px solid ${tokens.grisMoyen1}`, flexShrink: 0 }}>
      <ListSearchBar compact value={query} onChange={setQuery} placeholder={t("searchPlaceholder")} label={t("searchLabel")} controls="collaborator-list" sort={sort} onSort={setSort} />
    </Box>
  );

  const list = (
    <Box component="ul" id="collaborator-list" role="listbox" aria-label={t("title")} sx={{ listStyle: "none", m: 0, py: 1, px: 0 }}>
      {allowAll && !query && (
        <li>
          <ButtonBase role="option" aria-selected={!selectedId} onClick={() => choose(undefined)} sx={rowSx(!selectedId)}>
            {!selectedId ? <CheckAvatar /> : <TeamAvatar size={40} color={tokens.bleuFonce} />}
            <Typography sx={{ flex: 1, fontSize: 16, fontWeight: 600, color: tokens.bleuFonce }}>{t("all")} ({teamCount})</Typography>
          </ButtonBase>
        </li>
      )}
      {people.map(({ person, summary }) => {
        const selected = person.id === selectedId;
        return (
          <li key={person.id}>
            <CollaboratorRow role="option" aria-selected={selected} person={person} count={summary.count} average={summary.average} selected={selected} onClick={() => {
              // The person already chosen (2026-11-30): their profile opens over the list (the team section listens).
              if (selected && allowAll && window.dispatchEvent(new CustomEvent("open-collaborator", { detail: { id: person.id }, cancelable: true })) === false) return;
              choose(selected && !allowAll ? undefined : person.id);
            }} />
          </li>
        );
      })}
      {query && !people.length && (
        <Typography component="li" sx={{ px: 2, py: 3, color: tokens.gris, fontSize: 14 }}>
          {t("noResult", { query })}
        </Typography>
      )}
    </Box>
  );

  return { header, list };
}

/** The team list in a window on desktop (or a side sheet from the right with `side`), a bottom sheet on phones (layout from option C). */
export function CollaboratorPicker({
  open,
  onClose,
  selectedId,
  onSelect,
  view,
  side = false,
  allowAll = true,
  title,
  activities,
}: {
  open: boolean;
  onClose: () => void;
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
  view: ScoreView;
  side?: boolean;
  allowAll?: boolean;
  /** Sheet title ("Sélectionner un collaborateur" by default). */
  title?: React.ReactNode;
  /** Only the people who do these activités professionnelles (Réputation, 2026-12-02). */
  activities?: string[];
}) {
  const t = useTranslations("Collaborators");
  const { header, list } = useCollaboratorChooser({
    selectedId,
    view,
    allowAll,
    activities,
    onChoose: (id) => {
      onSelect(id);
      onClose();
    },
  });
  return (
    <ResponsiveSheet open={open} onClose={onClose} title={title ?? t("title")} closeLabel={t("close")} header={header} side={side}>
      {list}
    </ResponsiveSheet>
  );
}
