"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { tokens } from "@/theme/theme";

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;

/** A job, sector or place line under the name: grey text with a 15 px outlined icon before it. */
export const headerMetaSx = { display: "flex", alignItems: "flex-start", gap: "4px", textAlign: "left", fontSize: 12.5, color: tokens.gris, lineHeight: 1.3, "& svg": { fontSize: 15, flexShrink: 0, mt: "1px" } } as const;

/** A contact written out in a light blue pill (the e-mail, the phone number, Itinéraire), so it can be read without tapping. */
export function ContactPill({ href, icon, label, external = false }: { href: string; icon: ReactNode; label: string; external?: boolean }) {
  return (
    <ButtonBase
      component="a"
      href={href}
      {...(external && { target: "_blank", rel: "noopener" })}
      sx={{ maxWidth: "100%", height: 40, gap: 1, px: 1.75, borderRadius: "8px", bgcolor: tokens.bleu10, color: tokens.bleuFonce, fontFamily: "inherit", fontSize: 14, fontWeight: 600, "&:hover": { bgcolor: tokens.bleu20 }, "& svg": { fontSize: 20, flexShrink: 0 }, ...focusSx }}
    >
      {icon}
      <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</Box>
    </ButtonBase>
  );
}

/**
 * 2026-12-03 (option B): the top card of Profil du collaborateur and of an agency's sheet, the same for both.
 * The portrait (round) or the storefront (rounded square), with the name, two grey lines and the contact beside it;
 * a divider; the two scores (links to the reviews). Desktop: the scores on the right. Phones: the contact under the
 * picture at full width, then the scores under a line.
 */
export function HeaderCard({ media, round, name, meta, contact, scores }: { media: ReactNode; round: boolean; name: ReactNode; meta: ReactNode; contact?: ReactNode; scores: ReactNode }) {
  // An agency (2026-12-03): the storefront fills the card's whole height on its left edge, wider than a portrait.
  // Phones: it fills the left of the top part (name, sector, address); the contact, then the scores, under it.
  if (!round) {
    return (
      <Box sx={{
        borderRadius: "16px", overflow: "hidden", bgcolor: tokens.blanc, boxShadow: tokens.shadowCard,
        display: "grid", alignItems: "center",
        gridTemplateColumns: { xs: "112px minmax(0, 1fr)", md: "200px minmax(0, 1fr) 1px minmax(max-content, 230px)" },
        gridTemplateAreas: {
          xs: `"media who" "contact contact" "div div" "scores scores"`,
          md: `"media who div scores" "media contact div scores"`,
        },
        columnGap: { xs: 1.75, md: 2.5 },
      }}>
        <Box sx={{ gridArea: "media", alignSelf: "stretch", position: "relative", minHeight: { xs: 112, md: 160 }, bgcolor: tokens.grisClair2 }}>{media}</Box>
        <Box sx={{ gridArea: "who", alignSelf: { xs: "center", md: contact ? "end" : "center" }, minWidth: 0, display: "flex", flexDirection: "column", gap: 0.25, py: { xs: 1.5, md: 0 }, pt: { md: 2 }, pr: { xs: 1.5, md: 0 } }}>
          <Typography component="div" sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce, overflowWrap: "anywhere" }}>{name}</Typography>
          {meta}
        </Box>
        {contact && <Box sx={{ gridArea: "contact", alignSelf: { md: "start" }, minWidth: 0, px: { xs: 1.5, md: 0 }, pt: { xs: 1.5, md: 1.25 }, pb: { md: 2 } }}>{contact}</Box>}
        <Box aria-hidden sx={{ gridArea: "div", alignSelf: "stretch", bgcolor: tokens.grisMoyen1, height: { xs: "1px", md: "auto" }, mx: { xs: 1.5, md: 0 }, mt: { xs: 1.5, md: 0 }, my: { md: 2 } }} />
        <Box sx={{ gridArea: "scores", minWidth: 0, p: { xs: 1.5, md: 0 }, pt: { xs: 1, md: 0 }, pr: { md: 2 } }}>{scores}</Box>
      </Box>
    );
  }
  return (
    <Box sx={{
      p: { xs: 1.5, md: 2 }, borderRadius: "16px", bgcolor: tokens.blanc, boxShadow: tokens.shadowCard,
      display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 1px minmax(max-content, 230px)" },
      columnGap: 2.5, rowGap: 1, alignItems: "center",
    }}>
      <Box sx={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: { xs: 1.75, md: 2 }, rowGap: { xs: 1.5, md: 1.25 }, alignItems: "center", minWidth: 0 }}>
        <Box sx={{
          gridRow: { md: contact ? "1 / span 2" : "auto" }, alignSelf: { xs: "start", md: "center" },
          position: "relative", width: { xs: 72, md: 96 }, height: { xs: 72, md: 96 }, flexShrink: 0,
          borderRadius: round ? "50%" : "14px", overflow: "hidden", border: `3px solid ${tokens.blanc}`, boxShadow: "0 2px 8px rgba(4, 27, 68, 0.16)",
          bgcolor: tokens.grisClair2, "& .MuiAvatar-root": { width: "100%", height: "100%" },
        }}>
          {media}
        </Box>
        <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 0.25, alignSelf: { md: contact ? "end" : "center" } }}>
          <Typography component="div" sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: tokens.bleuFonce, overflowWrap: "anywhere" }}>{name}</Typography>
          {meta}
        </Box>
        {contact && <Box sx={{ gridColumn: { xs: "1 / -1", md: "2" }, alignSelf: { md: "start" }, minWidth: 0 }}>{contact}</Box>}
      </Box>
      <Box aria-hidden sx={{ alignSelf: "stretch", bgcolor: tokens.grisMoyen1, height: { xs: "1px", md: "auto" }, mt: { xs: 0.5, md: 0 } }} />
      {scores}
    </Box>
  );
}
