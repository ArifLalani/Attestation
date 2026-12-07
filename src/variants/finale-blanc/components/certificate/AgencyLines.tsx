"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import ChevronRight from "@mui/icons-material/ChevronRight";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import type { Agency } from "@/data/types";
import { tokens } from "@/theme/theme";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { ContactSheet } from "./ContactSheet";
import { HoursDetails, HoursSheet } from "./HoursSheet";
import { OpenStatus } from "./OpenStatus";

/**
 * 2026-12-02: the agency's details as list lines, like the hero's on desktop: an icon, the label (a grey detail after it),
 * a chevron at the end, a thin divider between the lines instead of a box around them. Option A (2026-12-02): the text in the
 * secondary grey (only « Fermé » keeps its colour), a divider above every line, the address included.
 */
export const infoLineSx = {
  width: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: 1.25,
  py: 0.75,
  textAlign: "left",
  fontFamily: "inherit",
  fontSize: 15,
  lineHeight: 1.35,
  color: tokens.gris,
  textDecoration: "none",
  "& .line-label": { flex: 1, minWidth: 0, overflowWrap: "anywhere" },
  "& .line-icon": { fontSize: 20, flexShrink: 0, color: tokens.bleuFonce },
  "& .line-chevron": { flexShrink: 0, fontSize: 18, color: "#456379", transition: "transform 150ms ease" },
  "&:hover .line-label": { textDecoration: "underline", textUnderlineOffset: "3px" },
  "&:hover .line-chevron": { transform: "translateX(2px)" },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2, borderRadius: "4px" },
} as const;

export function LineChevron() {
  return <ChevronRight aria-hidden className="line-chevron" />;
}


/**
 * The open/closed line of an agency. It opens the Horaires sheet (today, the week, holidays and other exceptions), or with
 * `inline` (2026-12-03, the group's agency sheet: no sheet over a sheet) the week and the exceptions under the line.
 */
export function OpeningHours({ agency, inline = false }: { agency: Agency; inline?: boolean }) {
  const th = useTranslations("Hours");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const lineSx = { ...infoLineSx, "& > [role=status]": { flex: 1, minWidth: 0, gap: 1.25, fontSize: 15, lineHeight: 1.35, color: tokens.gris } };
  if (inline) {
    return (
      <>
        <ButtonBase onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={panelId} aria-label={th("open")} sx={lineSx}>
          <OpenStatus hours={agency.hours} split clock />
          <ExpandMore aria-hidden className="line-chevron" sx={{ transform: open ? "rotate(180deg) !important" : "none !important" }} />
        </ButtonBase>
        <Collapse in={open} timeout={250} unmountOnExit>
          <Box id={panelId} sx={{ mb: 1.5, p: 1.5, borderRadius: "12px", bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}` }}>
            <HoursDetails agency={agency} bare />
          </Box>
        </Collapse>
      </>
    );
  }
  return (
    <>
      <ButtonBase onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={th("open")} sx={lineSx}>
        <OpenStatus hours={agency.hours} split clock />
        <LineChevron />
      </ButtonBase>
      <HoursSheet agency={agency} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Address (not a link: Itinéraire opens the map), Horaires, Contacter l’agence, Itinéraire: the lines of Notre agence. */
export function AgencyInfoLines({ agency, inlineHours = false }: { agency: Agency; inlineHours?: boolean }) {
  return (
    <>
      <Box sx={{ ...infoLineSx, cursor: "default" }}>
        <PlaceOutlined aria-hidden className="line-icon" />
        <Box component="span" className="line-label" sx={{ textDecoration: "none !important" }}>{agency.address.replace(/, France$/, "")}</Box>
      </Box>
      <OpeningHours key={`hours-${agency.id}`} agency={agency} inline={inlineHours} />
    </>
  );
}

/**
 * Contacter l’agence and Itinéraire as two outlined buttons side by side, under the lines (2026-12-03, option E).
 * 2026-12-04 (JF’s review): « Appeler » became « Contacter l’agence »: it opens that agency’s Contacter sheet (call, e-mail,
 * WhatsApp, its networks) instead of dialling straight away. Phones: one under the other (the label needs the width).
 */
export function AgencyActionButtons({ agency }: { agency: Agency }) {
  const [contactOpen, setContactOpen] = useState(false);
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1, mt: 1.5 }}>
      <CtaButton variant="secondary" icon={null} href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(agency.address)}`} target="_blank" rel="noopener" aria-label={`Itinéraire vers ${agency.name} (Google Maps)`} startIcon={<DirectionsOutlined />} sx={{ gap: 0.25 }}>
        Itinéraire
      </CtaButton>
      {/* 2026-12-07: yellow « Contacter », after Itinéraire: under it on phones, on its right on desktop (the primary action last). */}
      <CtaButton variant="primary" icon={null} onClick={() => setContactOpen(true)} aria-haspopup="dialog" startIcon={<ChatBubbleOutlineRounded />} sx={{ gap: 0.25, whiteSpace: "nowrap" }}>
        Contacter
      </CtaButton>
      <ContactSheet agency={agency} open={contactOpen} onClose={() => setContactOpen(false)} />
    </Box>
  );
}
