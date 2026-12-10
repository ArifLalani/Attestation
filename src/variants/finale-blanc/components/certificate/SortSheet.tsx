"use client";

import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import CheckRounded from "@mui/icons-material/CheckRounded";
import { useTranslations } from "next-intl";
import { Fragment, useId } from "react";
import { ChoiceChip } from "@/variants/finale-blanc/components/ui/FilterChip";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { tokens } from "@/theme/theme";

export interface SortGroup<T extends string> {
  title: string;
  options: { value: T; label: string }[];
}

/** One theme of the sort (Date, Note, Autres): a 16 px title and its chips, laid out like a filters section. */
function Group<T extends string>({ group, value, onPick }: { group: SortGroup<T>; value: T; onPick: (value: T) => void }) {
  const titleId = useId();
  return (
    <Box role="group" aria-labelledby={titleId}>
      <Typography id={titleId} component="h3" sx={{ mb: 1, fontSize: 16, fontWeight: 600, lineHeight: "normal", color: tokens.bleuFonce }}>
        {group.title}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
        {group.options.map((option) => (
          <ChoiceChip key={option.value} radio selected={option.value === value} onClick={() => onPick(option.value)}>
            {option.label}
          </ChoiceChip>
        ))}
      </Box>
    </Box>
  );
}

/**
 * Desktop (2026-12-04): a plain dropdown menu under the sort button, the same for every sort (reviews, team, agencies):
 * the choices by theme under small grey titles, the current one with a check. Arrow keys move, Enter picks, Échap closes.
 */
function SortMenu<T extends string>({ open, onClose, groups, value, onPick, anchorEl, title }: { open: boolean; onClose: () => void; groups: SortGroup<T>[]; value: T; onPick: (value: T) => void; anchorEl: HTMLElement; title: string }) {
  return (
    <Menu
      open={open}
      onClose={onClose}
      anchorEl={anchorEl}
      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      transformOrigin={{ vertical: "top", horizontal: "right" }}
      slotProps={{
        list: { "aria-label": title, dense: true, sx: { py: 0.5 } },
        paper: { sx: { mt: 0.75, minWidth: 232, borderRadius: "8px", border: `1px solid ${tokens.grisMoyen1}`, boxShadow: "0 8px 24px rgba(4, 27, 68, 0.12)" } },
      }}
    >
      {groups.map((group, index) => (
        <Fragment key={group.title}>
          {index > 0 && <Divider sx={{ my: 0.5, borderColor: tokens.grisMoyen1 }} />}
          <ListSubheader disableSticky sx={{ px: 1.75, pt: 0.5, lineHeight: "28px", fontSize: 12, fontWeight: 600, color: tokens.gris, bgcolor: "transparent" }}>
            {group.title}
          </ListSubheader>
          {group.options.map((option) => {
            const selected = option.value === value;
            return (
              <MenuItem
                key={option.value}
                role="menuitemradio"
                aria-checked={selected}
                selected={selected}
                onClick={() => onPick(option.value)}
                sx={{
                  minHeight: 36, px: 1.75, gap: 1.5, justifyContent: "space-between", fontSize: 14, color: tokens.bleuFonce, fontWeight: selected ? 600 : 400,
                  "&:hover, &.Mui-focusVisible": { bgcolor: tokens.bleu5 },
                  "&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible": { bgcolor: "transparent" },
                  "&.Mui-selected:hover, &.Mui-selected.Mui-focusVisible": { bgcolor: tokens.bleu5 },
                }}
              >
                {option.label}
                <CheckRounded aria-hidden sx={{ fontSize: 18, color: tokens.bleuFonce, visibility: selected ? "visible" : "hidden" }} />
              </MenuItem>
            );
          })}
        </Fragment>
      ))}
    </Menu>
  );
}

/**
 * "Trier par". Phones and tablets: a sheet drawn like the filters (the choices as chips under 16 px theme titles, the current
 * one light blue with a check). Desktop: the dropdown menu above, under the button that opened it. One tap sorts and closes.
 */
export function SortSheet<T extends string>({
  open,
  onClose,
  groups,
  value,
  onChange,
  anchorEl,
  side,
}: {
  open: boolean;
  onClose: () => void;
  groups: SortGroup<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Desktop: the dropdown menu under this button. */
  anchorEl?: HTMLElement | null;
  /** Desktop, without `anchorEl`: a side sheet from the right. */
  side?: boolean;
}) {
  const t = useTranslations("Sort");
  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  const pick = (next: T) => {
    onChange(next);
    onClose();
  };
  if (desktop && anchorEl) return <SortMenu open={open} onClose={onClose} groups={groups} value={value} onPick={pick} anchorEl={anchorEl} title={t("title")} />;
  return (
    <ResponsiveSheet open={open} onClose={onClose} title={t("title")} closeLabel={t("close")} anchorEl={anchorEl} dropdownWidth={360} side={side}>
      <Box role="radiogroup" aria-label={t("title")} sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
        {groups.map((group) => (
          <Group key={group.title} group={group} value={value} onPick={pick} />
        ))}
      </Box>
    </ResponsiveSheet>
  );
}
