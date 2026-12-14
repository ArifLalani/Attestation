"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import type { Collaborator } from "@/data/types";
import { tokens } from "@/theme/theme";
import { FigmaIcon } from "./FigmaIcon";
import { StaffAvatar, TeamAvatar } from "./StaffAvatar";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import ExpandMore from "@mui/icons-material/ExpandMore";

/**
 * The dropdown field of the page (Réputation's "Données affichées pour", Déposer un avis's conseiller and pays):
 * a round avatar, the label on the line (like the form fields) on a light grey field, and a chevron (or the "change" arrows once a person is chosen).
 * It only opens the list; the caller decides how (a side-sheet page or a bottom sheet).
 */
export function PickerField({
  label,
  person,
  valueText,
  leading,
  avatar = true,
  error = false,
  emptyText,
  emptyMuted = false,
  changeLabel,
  onClick,
  expanded,
  popupRole = "listbox",
  id,
  ref,
  readOnly = false,
  dense = false,
  opensSide = false,
}: {
  label: string;
  person?: Pick<Collaborator, "name" | "photo">;
  /** The chosen value when it is not a person (e.g. a country). */
  valueText?: string;
  /** Replaces the avatar (e.g. the country code in a circle). */
  leading?: React.ReactNode;
  /** false: no avatar, the label and value start at the left edge (Pays, Activité professionnelle). */
  avatar?: boolean;
  /** Red border and label (a required choice left empty). */
  error?: boolean;
  /** Shown when nobody is chosen ("Toute l'équipe", "Choisir un conseiller"). */
  emptyText: string;
  /** Grey value and avatar when nobody is chosen (a placeholder rather than a choice). */
  emptyMuted?: boolean;
  /** Alternative text of the arrows shown once someone is chosen. */
  changeLabel: string;
  onClick: () => void;
  /** Whether the list is open, for screen readers (leave out when the list replaces the content). */
  expanded?: boolean;
  popupRole?: "listbox" | "dialog";
  id?: string;
  ref?: React.Ref<HTMLButtonElement>;
  /** Nothing to choose (Case 3, a one-person company): the same field, showing the choice, but not a button and no chevron. */
  readOnly?: boolean;
  /** Réputation’s control row (2026-11-27): a little tighter, so two fields fit in half the card. */
  dense?: boolean;
  /** Opens a side sheet (Réputation, 2026-11-27): a right chevron, whatever is chosen. */
  opensSide?: boolean;
}) {
  const value = person?.name ?? valueText ?? emptyText;
  const muted = !person && !valueText && emptyMuted;
  // 2026-12-14: the label sits on the line like the form fields (MUI behaviour), with the picker look the user likes:
  // the light grey fill, the soft border and the semi-bold value. The label straddles the border: white above it, grey below.
  const frame = {
    position: "relative",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: dense ? 1 : 1.5,
    pl: avatar ? 1 : 2,
    pr: dense ? 1.5 : 2,
    minHeight: 56,
    bgcolor: tokens.grisClair1,
    border: `1px solid ${error ? tokens.errorMain : tokens.grisMoyen1}`,
    borderRadius: tokens.radius.ui,
    textAlign: "left",
  } as const;
  const labelEl = (
    <Typography component="span" sx={{ position: "absolute", top: -9, left: 10, maxWidth: "calc(100% - 24px)", px: 0.5, background: `linear-gradient(to bottom, ${tokens.blanc} 9px, ${tokens.grisClair1} 9px)`, fontSize: 12, fontWeight: 500, lineHeight: "16px", color: error ? tokens.errorMain : tokens.gris, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", pointerEvents: "none" }}>
      {label}
    </Typography>
  );
  const valueEl = (
    <Typography component="span" sx={{ flex: 1, minWidth: 0, display: "block", fontSize: dense ? 15 : 16, fontWeight: muted ? 500 : 600, color: muted ? tokens.gris : tokens.bleuFonce, lineHeight: 1.4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
      {value}
    </Typography>
  );
  if (readOnly) return (
    <Box id={id} sx={frame}>
      {labelEl}
      {avatar && (leading ?? (person ? <StaffAvatar person={person} size={40} /> : <TeamAvatar size={40} color={tokens.bleuFonce} />))}
      {valueEl}
    </Box>
  );
  return (
    <ButtonBase
      id={id}
      ref={ref}
      onClick={onClick}
      aria-haspopup={popupRole}
      aria-expanded={expanded}
      aria-label={`${label} : ${value}`}
      sx={{
        ...frame,
        transition: "border-color 150ms ease, box-shadow 150ms ease",
        "&:hover": { borderColor: error ? tokens.errorMain : tokens.bleu30 },
        // The same focus as a form field being typed in: light blue border and halo.
        "&.Mui-focusVisible": { borderColor: tokens.fieldFocus.borderColor, boxShadow: tokens.fieldFocus.boxShadow },
      }}
    >
      {labelEl}
      {avatar && (leading ?? (person ? <StaffAvatar person={person} size={40} /> : <TeamAvatar size={40} color={muted ? tokens.gris : tokens.bleuFonce} />))}
      {valueEl}
      {opensSide ? <Chevron /> : person ? <FigmaIcon name="arrows-clockwise" alt={changeLabel} /> : <ExpandMore aria-hidden sx={{ fontSize: 20, color: tokens.bleuFonce, flexShrink: 0 }} />}
    </ButtonBase>
  );
}
