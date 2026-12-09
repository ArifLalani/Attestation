"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";
import StarRounded from "@mui/icons-material/StarRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import type { ReactNode } from "react";
import { formatCount, formatScore } from "@/lib/format";
import { displayScore } from "@/lib/scoring";
import { tokens } from "@/theme/theme";

/**
 * 2026-12-03 (option A): the profile card of an agency's sheet and of Profil du collaborateur.
 * The storefront across the top (an agency) or the portrait (a person); the name, a details line, one rating line (text,
 * not a link) and, for an agency, its open status; then round action buttons: under it on phones, on its right on desktop.
 * The only way to the agency's page is « Sa page »; a person's reviews open from « Voir tous les avis » under the card.
 */

type Score = { average: number | null; count: number };

/**
 * A line of the card under the name (2026-12-03): an 18 px icon, then 14 px text. Every line is built the same way
 * (details, the two scores, the status) so the icons sit in one column and the text in another.
 */
export function InfoLine({ icon, children, color = tokens.gris, nowrap = false }: { icon: ReactNode; children: ReactNode; color?: string; nowrap?: boolean }) {
  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, fontSize: 14, lineHeight: "20px", color, textAlign: "left", ...(nowrap && { whiteSpace: "nowrap" }) }}>
      <Box component="span" aria-hidden sx={{ width: 18, height: 20, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", "& svg": { fontSize: 18 } }}>{icon}</Box>
      <Box component="span" sx={{ minWidth: 0, display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 0.75 }}>{children}</Box>
    </Box>
  );
}

/** The lines under the name, together: left-aligned, and centred as a block on phones when the card is centred. */
export function ProfileLines({ children, centered = false }: { children: ReactNode; centered?: boolean }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.75, mt: 0.5, alignSelf: centered ? { xs: "center", md: "flex-start" } : "stretch" }}>
      {children}
    </Box>
  );
}

/** One score: the review type's icon, then the score, its stars and what it counts, all in the 14 px text. */
function ScoreLine({ score, controlled }: { score: Score; controlled: boolean }) {
  return (
    <InfoLine nowrap color={controlled ? tokens.vertOs : tokens.bleuFonce} icon={<FigmaIcon name={controlled ? "rv-controle" : "rv-all"} size={18} />}>
      <Box component="span" sx={{ fontWeight: 700 }}>{score.average !== null ? formatScore(score.average) : "—"}</Box>
      {score.average !== null && (
        <Rating value={displayScore(score.average)} precision={0.1} readOnly aria-hidden icon={<StarRounded fontSize="inherit" />} emptyIcon={<StarRounded fontSize="inherit" />} sx={{ fontSize: 16, "& .MuiRating-iconFilled": { color: tokens.rating }, "& .MuiRating-iconEmpty": { color: "#8ea6ba", opacity: 0.48 } }} />
      )}
      <Box component="span" sx={{ fontWeight: controlled ? 500 : 400, color: controlled ? tokens.vertOs : tokens.gris }}>
        {controlled ? `Avis Contrôlés (${formatCount(score.count)})` : `Tous les avis (${formatCount(score.count)})`}
      </Box>
    </InfoLine>
  );
}

/** « [icon] 4,9 ★★★★★ Tous les avis (385) » and « [seal] 5,0 ★★★★★ Avis Contrôlés (126) ». Text, not links. */
export function RatingSummary({ global, controle }: { global: Score; controle: Score }) {
  return (
    <>
      <ScoreLine score={global} controlled={false} />
      <ScoreLine score={controle} controlled />
    </>
  );
}

/** A round action: a 48 px circle with its icon, the label under it. « primary » is the yellow one. */
export function RoundAction({ icon, label, href, onClick, external = false, primary = false, ariaLabel, haspopup }: {
  icon: ReactNode; label: string; href?: string; onClick?: () => void; external?: boolean; primary?: boolean; ariaLabel?: string; haspopup?: boolean;
}) {
  return (
    <ButtonBase
      {...(href ? { component: "a", href, ...(external && { target: "_blank", rel: "noopener noreferrer" }) } : { onClick })}
      aria-label={ariaLabel}
      aria-haspopup={haspopup ? "dialog" : undefined}
      sx={{
        flex: { xs: 1, md: "none" }, minWidth: 64, maxWidth: 96, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75, py: 0.5, borderRadius: tokens.radius.ui, fontFamily: "inherit",
        "& .round": { width: 48, height: 48, borderRadius: "50%", display: "grid", placeItems: "center", color: tokens.bleuFonce, border: `1px solid ${primary ? tokens.jaune400 : tokens.grisMoyen1}`, bgcolor: primary ? tokens.jaune400 : tokens.blanc, transition: "background-color 150ms ease", "& svg": { fontSize: 21 } },
        "&:hover .round": { bgcolor: primary ? "#f5cc00" : tokens.grisClair1 },
        "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
      }}
    >
      <span className="round">{icon}</span>
      <Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: tokens.bleuFonce, lineHeight: 1.2, textAlign: "center" }}>{label}</Box>
    </ButtonBase>
  );
}

/**
 * The card. `cover` (an agency's storefront) goes across the top; `portrait` (a person) sits on the left on desktop and
 * centred on top on phones. `actions` are RoundActions.
 */
export function ProfileCard({ cover, portrait, children, actions }: { cover?: ReactNode; portrait?: ReactNode; children: ReactNode; actions: ReactNode }) {
  return (
    <Box sx={{ borderRadius: tokens.radius.ui, overflow: "hidden", bgcolor: tokens.blanc, boxShadow: tokens.shadowCard }}>
      {cover && <Box sx={{ position: "relative", height: { xs: 170, md: 200 }, bgcolor: tokens.grisClair2 }}>{cover}</Box>}
      <Box sx={{ p: { xs: 2, md: 2.75 }, display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { xs: portrait ? "center" : "stretch", md: "center" }, gap: { xs: 1.5, md: 3 } }}>
        {portrait && <Box sx={{ flexShrink: 0, borderRadius: "50%", boxShadow: `0 0 0 3px ${tokens.blanc}, 0 2px 10px rgba(4, 27, 68, 0.18)`, "& .MuiAvatar-root": { width: { xs: 104, md: 120 }, height: { xs: 104, md: 120 } } }}>{portrait}</Box>}
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 0.5, alignItems: { xs: portrait ? "center" : "flex-start", md: "flex-start" }, textAlign: { xs: portrait ? "center" : "left", md: "left" } }}>
          {children}
        </Box>
        <Box sx={{
          display: "flex", justifyContent: { xs: "space-around", md: "flex-end" }, alignItems: "center", gap: { xs: 1, md: 1.75 }, flexShrink: 0,
          width: { xs: "100%", md: "auto" }, mt: { xs: 0.5, md: 0 }, pl: { md: 3 }, alignSelf: { md: "stretch" }, borderLeft: { md: `1px solid ${tokens.grisMoyen1}` },
        }}>
          {actions}
        </Box>
      </Box>
    </Box>
  );
}

/** The name in the card. */
export function ProfileName({ children }: { children: ReactNode }) {
  return <Typography component="div" sx={{ fontSize: { xs: 19, md: 22 }, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce, overflowWrap: "anywhere" }}>{children}</Typography>;
}

/**
 * The reviews' title in a profile or agency sheet (2026-12-03), with « Voir tous les avis (N) › » on its right on desktop: the same place as
 * the button under the reviews, reachable without scrolling past them.
 */
export function ReviewsHead({ title, count, href, onClick }: { title: string; count: number; href?: string; onClick?: () => void }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
      <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, color: tokens.bleuFonce }}>{title}</Typography>
      {count > 0 && (
        <ButtonBase
          {...(href ? { component: "a", href } : { onClick, "aria-haspopup": "dialog" as const })}
          sx={{
            display: { xs: "none", md: "inline-flex" }, flexShrink: 0, gap: 0.25, px: 1, py: 0.75, mr: -1, borderRadius: "8px", fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, whiteSpace: "nowrap",
            "& svg": { fontSize: 18, transition: "transform 150ms ease" }, "&:hover": { bgcolor: tokens.grisClair1 }, "&:hover svg": { transform: "translateX(2px)" },
            "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
          }}
        >
          Voir tous les avis ({formatCount(count)})
          <ChevronRightRounded aria-hidden />
        </ButtonBase>
      )}
    </Box>
  );
}

/** The button under the reviews: on desktop its own width, on the right; on phones the full width. */
export const reviewsFootSx = { width: { xs: "100%", md: "auto" }, alignSelf: { md: "flex-end" }, minWidth: { md: 180 }, px: { md: 2.5 } } as const;
