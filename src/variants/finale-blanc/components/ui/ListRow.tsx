"use client";

import Box from "@mui/material/Box";
import ButtonBase, { type ButtonBaseProps } from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { formatCount } from "@/lib/format";
import { tokens } from "@/theme/theme";
import { RatingChip } from "@/variants/finale-blanc/components/ui/RatingChip";
import { CheckAvatar } from "@/variants/finale-blanc/components/ui/StaffAvatar";

/** A row of the compact lists (L'équipe, Les agences, the pickers): light blue once chosen. */
export const compactRowSx = (selected: boolean) => ({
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
 * 2026-12-04: one row for L'équipe and Les agences, in their sheets and in Réputation's pickers. The 40 px picture (a check
 * once chosen), the name, « detail · N avis » on one line (a long detail ends in « … », the number is never cut), the score
 * chip, and `trailing` (the chevron where a tap opens the profile or the agency).
 */
export function CompactRow({ picture, name, detail, badge, count, average, selected = false, trailing, ...button }: {
  picture: ReactNode;
  name: ReactNode;
  detail: string;
  /** Before the grey line (the head office's SIÈGE tag), so the name keeps one line. */
  badge?: ReactNode;
  count: number;
  /** null: no chip (no public score yet). */
  average: number | null;
  selected?: boolean;
  trailing?: ReactNode;
} & Omit<ButtonBaseProps, "children" | "name">) {
  return (
    <ButtonBase {...button} sx={compactRowSx(selected)}>
      {selected ? <CheckAvatar /> : picture}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>{name}</Typography>
        <Typography sx={{ display: "flex", alignItems: "center", fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>
          {badge && <Box component="span" sx={{ flexShrink: 0, display: "inline-flex", mr: 0.75 }}>{badge}</Box>}
          <Box component="span" sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{detail}</Box>
          <Box component="span" sx={{ flexShrink: 0, whiteSpace: "pre" }}>{` · ${formatCount(count)} avis`}</Box>
        </Typography>
      </Box>
      {average !== null && <RatingChip value={average} />}
      {trailing}
    </ButtonBase>
  );
}
