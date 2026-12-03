"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";
import StarRounded from "@mui/icons-material/StarRounded";
import { FigmaIcon } from "@/variants/finale/components/ui/FigmaIcon";
import type { ReactNode } from "react";
import { formatCount, formatScore } from "@/lib/format";
import { displayScore } from "@/lib/scoring";
import { tokens } from "@/theme/theme";

/**
 * 2026-12-03 (option A): the profile card of an agency's sheet and of Profil du collaborateur.
 * The storefront across the top (an agency) or the portrait (a person); the name, a details line, one rating line (text,
 * not a link) and, for an agency, its open status; then round action buttons: under it on phones, on its right on desktop.
 * The only way to the agency's page is « Sa page »; a person's reviews open from « Voir tous ses avis » under the card.
 */

type Score = { average: number | null; count: number };

/** A grey details line under the name: an outlined 15 px icon, then the text. */
export const profileMetaSx = { display: "flex", alignItems: "flex-start", gap: "5px", fontSize: 13, color: tokens.gris, lineHeight: 1.4, "& svg": { fontSize: 15, flexShrink: 0, mt: "2px" } } as const;

/** One score of the rating summary: the review type's icon, the score, its stars, then what it counts. */
function SummaryLine({ score, controlled }: { score: Score; controlled: boolean }) {
  const color = controlled ? tokens.vertOs : tokens.bleuFonce;
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexShrink: 0, whiteSpace: "nowrap", color }}>
      <FigmaIcon name={controlled ? "rv-controle" : "rv-all"} size={18} />
      <Box component="span" sx={{ fontSize: 16, fontWeight: 700 }}>{score.average !== null ? formatScore(score.average) : "—"}</Box>
      {score.average !== null && (
        <Rating value={displayScore(score.average)} precision={0.1} readOnly aria-hidden icon={<StarRounded fontSize="inherit" />} emptyIcon={<StarRounded fontSize="inherit" />} sx={{ fontSize: 16, "& .MuiRating-iconFilled": { color: tokens.rating }, "& .MuiRating-iconEmpty": { color: "#8ea6ba", opacity: 0.48 } }} />
      )}
      <Box component="span" sx={{ fontWeight: controlled ? 500 : 400, color: controlled ? tokens.vertOs : tokens.gris }}>
        {controlled ? `${formatCount(score.count)} Avis Contrôlés` : `Tous les avis (${formatCount(score.count)})`}
      </Box>
    </Box>
  );
}

/**
 * « [icon] 4,9 ★★★★★ Tous les avis (385) » and « [seal] 5,0 ★★★★★ 126 Avis Contrôlés », the same build for both.
 * One under the other, on desktop and phones. Not a link.
 */
export function RatingSummary({ global, controle, centered = false }: { global: Score; controle: Score; centered?: boolean }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", alignSelf: centered ? { xs: "center", md: "flex-start" } : undefined, gap: 0.5, mt: 0.5, fontSize: 14, lineHeight: 1.3 }}>
      <SummaryLine score={global} controlled={false} />
      <SummaryLine score={controle} controlled />
    </Box>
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
        flex: { xs: 1, md: "none" }, minWidth: 64, maxWidth: 96, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75, py: 0.5, borderRadius: "10px", fontFamily: "inherit",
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
    <Box sx={{ borderRadius: "16px", overflow: "hidden", bgcolor: tokens.blanc, boxShadow: tokens.shadowCard }}>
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
