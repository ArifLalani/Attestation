"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import StarRounded from "@mui/icons-material/StarRounded";
import type { ReactNode } from "react";
import { formatCount, formatScore } from "@/lib/format";
import { tokens } from "@/theme/theme";

/** « 4,6 ★ · 70 000 avis » in a small outlined chip (only « 12 avis » when the score is not public yet). */
export function ScoreChip({ average, count }: { average: number | null; count: number }) {
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, height: 30, px: 1.1, borderRadius: "8px", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.blanc, color: tokens.bleuFonce, whiteSpace: "nowrap", flexShrink: 0 }}>
      {average !== null && (
        <>
          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontSize: 14, fontWeight: 700, lineHeight: 1 }}>
            {formatScore(average)}
            <StarRounded aria-hidden sx={{ fontSize: 15, color: tokens.rating }} />
          </Box>
          <Box component="span" aria-hidden sx={{ fontSize: 12, color: tokens.gris }}>·</Box>
        </>
      )}
      <Box component="span" sx={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1 }}>{formatCount(count)} avis</Box>
    </Box>
  );
}

export const listRowSx = {
  width: "100%", justifyContent: "flex-start", alignItems: "center", gap: 2, px: { xs: 2, md: 2.75 }, py: 1.5, textAlign: "left",
  borderBottom: `1px solid ${tokens.grisClair2}`, "&:hover": { bgcolor: tokens.bleu5 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 },
} as const;

/**
 * 2026-12-03 (option A): one row for Les agences and L'équipe. A 56 px picture (the storefront in a rounded square, a person
 * in a circle), the name, one grey line (the address or the job), the score chip, and the chevron (or a check when chosen).
 * Desktop: the chip on the right of the row; phones: under the grey line.
 */
export function ListRow({ picture, name, detail, average, count, trailing, onClick, ariaLabel, haspopup, pressed }: {
  picture: ReactNode; name: ReactNode; detail: string; average: number | null; count: number; trailing: ReactNode;
  onClick: () => void; ariaLabel: string; haspopup?: boolean; pressed?: boolean;
}) {
  return (
    <ButtonBase onClick={onClick} aria-label={ariaLabel} aria-haspopup={haspopup ? "dialog" : undefined} aria-pressed={pressed} sx={listRowSx}>
      <Box sx={{ flexShrink: 0, "& .MuiAvatar-root": { width: 56, height: 56, fontSize: 18 } }}>{picture}</Box>
      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.25 }}>
        <Typography component="h3" sx={{ fontSize: { xs: 15, md: 15.5 }, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>{name}</Typography>
        <Typography sx={{ maxWidth: "100%", fontSize: 13, lineHeight: 1.35, color: tokens.gris, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{detail}</Typography>
        <Box sx={{ display: { xs: "block", md: "none" }, mt: 0.5 }}><ScoreChip average={average} count={count} /></Box>
      </Box>
      <Box sx={{ display: { xs: "none", md: "block" } }}><ScoreChip average={average} count={count} /></Box>
      {trailing}
    </ButtonBase>
  );
}

/** The storefront of an agency in a 56 px rounded square. */
export function StorefrontThumb({ children }: { children: ReactNode }) {
  return <Box sx={{ position: "relative", width: 56, height: 56, borderRadius: "12px", overflow: "hidden", bgcolor: tokens.grisClair2 }}>{children}</Box>;
}
