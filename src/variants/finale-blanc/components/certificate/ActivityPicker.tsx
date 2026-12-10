"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import CheckRounded from "@mui/icons-material/CheckRounded";
import WorkOutlineRounded from "@mui/icons-material/WorkOutlineRounded";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { activitiesWithReviews } from "@/data/activities";
import type { Review } from "@/data/types";
import { formatCount } from "@/lib/format";
import { isPublic, reviewsForScore, summarize, type ScoreView } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { RatingChip } from "@/variants/finale-blanc/components/ui/RatingChip";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";

/** The case icon in a round tile, the activity's counterpart of the team avatar. */
export function ActivityAvatar({ size = 40, muted = false, checked = false }: { size?: number; muted?: boolean; /** The chosen one (2026-11-30): a check in navy instead of the case. */ checked?: boolean }) {
  if (checked) {
    return (
      <Box aria-hidden sx={{ width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", bgcolor: tokens.bleuFonce, color: tokens.blanc }}>
        <CheckRounded sx={{ fontSize: size * 0.5 }} />
      </Box>
    );
  }
  return (
    <Box aria-hidden sx={{ width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", bgcolor: muted ? tokens.grisClair2 : tokens.bleu10, color: muted ? tokens.gris : tokens.bleuFonce }}>
      <WorkOutlineRounded sx={{ fontSize: size * 0.5 }} />
    </Box>
  );
}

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
  "&.Mui-disabled": { opacity: 1 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: -2 },
});

/**
 * Réputation's « Activité professionnelle » choice (2026-11-27): « Toutes les activités », then each of the company's
 * activities with reviews in the current scope. Activities below the publication threshold show their count without a score. A side sheet on desktop, a bottom sheet on phones.
 */
export function ActivityPicker({ open, onClose, selectedId, onSelect, view, reviews }: {
  open: boolean;
  onClose: () => void;
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
  view: ScoreView;
  reviews: Review[];
}) {
  const { agency } = useCertificate();
  const viewReviews = useMemo(() => reviewsForScore(reviews, view), [reviews, view]);
  const th = useTranslations("VarianteFinale.help");
  const rows = useMemo(() => activitiesWithReviews(agency, reviews).map((activity) => {
    const summary = summarize(viewReviews.filter((review) => review.activity === activity.id));
    return { activity, summary, public: summary.average !== null && isPublic(summary.count, agency.publicThreshold) };
  }), [agency, reviews, viewReviews]);
  const all = useMemo(() => summarize(viewReviews), [viewReviews]);
  const singleActivity = rows.length === 1;
  const choose = (id: string | undefined) => {
    onSelect(id);
    onClose();
  };

  return (
    <ResponsiveSheet open={open} onClose={onClose} title="Choisir une activité" closeLabel="Fermer" side>
      <Box component="ul" role={singleActivity ? undefined : "listbox"} aria-label="Activités professionnelles" sx={{ listStyle: "none", m: 0, py: 1, px: 0 }}>
        {!singleActivity && <li>
          <ButtonBase role="option" aria-selected={!selectedId} onClick={() => choose(undefined)} sx={rowSx(!selectedId)}>
            <ActivityAvatar checked={!selectedId} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>Toutes les activités ({rows.length})</Typography>
              <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>{formatCount(all.count)} avis</Typography>
            </Box>
            {all.average !== null && <RatingChip value={all.average} />}
          </ButtonBase>
        </li>}
        {rows.map(({ activity, summary, public: shown }) => {
          const selected = activity.id === selectedId;
          const content = (
            <>
              <ActivityAvatar muted={!singleActivity && !shown} checked={!singleActivity && selected} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: singleActivity || shown ? tokens.bleuFonce : tokens.gris }}>{activity.label}</Typography>
                <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>
                  {formatCount(summary.count)} avis
                </Typography>
              </Box>
              {shown && <RatingChip value={summary.average!} />}
            </>
          );
          return (
            <li key={activity.id}>
              {singleActivity ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 1.25, minHeight: 60 }}>
                  {content}
                </Box>
              ) : (
                <ButtonBase role="option" aria-selected={selected} aria-disabled={!shown} disabled={!shown} onClick={() => choose(activity.id)} sx={rowSx(selected)}>
                  {content}
                </ButtonBase>
              )}
            </li>
          );
        })}
      </Box>
      {/* 2026-11-30: what an activité professionnelle is, under the list (a short list leaves the room for it). */}
      <Box sx={{ mx: 2, mt: 1, mb: 2, pt: 2, borderTop: `1px solid ${tokens.grisMoyen1}` }}>
        <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600, color: tokens.bleuFonce, mb: 0.75 }}>Activité professionnelle</Typography>
        <Typography sx={{ fontSize: 14, lineHeight: 1.6, color: tokens.bleuFonce }}>{th("activity")}</Typography>
      </Box>
    </ResponsiveSheet>
  );
}
