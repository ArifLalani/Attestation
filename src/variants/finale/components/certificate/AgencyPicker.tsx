"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import Check from "@mui/icons-material/Check";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import Image from "next/image";
import { useMemo } from "react";
import type { Agency } from "@/data/types";
import { formatCount } from "@/lib/format";
import { isPublic, reviewsForScore, summarize, type ScoreView } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { useCaseData } from "@/variants/finale/cases";
import { RatingChip } from "@/variants/finale/components/ui/RatingChip";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";

/** An agency's round tile: its storefront, or a shop icon for « Toutes les agences ». */
export function AgencyAvatar({ agency, size = 40 }: { agency?: Agency; size?: number }) {
  if (agency?.officePhoto) {
    return (
      <Box aria-hidden sx={{ position: "relative", width: size, height: size, borderRadius: "50%", overflow: "hidden", flexShrink: 0, bgcolor: tokens.grisClair2 }}>
        <Image src={agency.officePhoto} alt="" fill sizes={`${size}px`} style={{ objectFit: "cover" }} />
      </Box>
    );
  }
  return (
    <Box aria-hidden sx={{ width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", bgcolor: tokens.bleuFonce, color: tokens.blanc }}>
      <StorefrontOutlined sx={{ fontSize: size * 0.5 }} />
    </Box>
  );
}

const rowSx = (selected: boolean) => ({
  width: "100%",
  justifyContent: "flex-start",
  gap: 1.5,
  px: 2,
  py: 1.25,
  minHeight: 64,
  textAlign: "left" as const,
  bgcolor: selected ? tokens.bleu10 : "transparent",
  "&:hover": { bgcolor: selected ? tokens.bleu10 : tokens.bleu5 },
  "&.Mui-disabled": { opacity: 1 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: -2 },
});

/**
 * Réputation's « Agence » choice on a group's page (Case 10, 2026-11-30), where Collaborateur sits for a single company:
 * « Toutes les agences » (the whole group's reviews), then each agency with its storefront, address, score and count
 * for the view. An agency under the publication threshold stays listed, greyed, and can't be chosen.
 */
export function AgencyPicker({ open, onClose, selectedId, onSelect, view }: {
  open: boolean;
  onClose: () => void;
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
  view: ScoreView;
}) {
  const { agency, reviews } = useCertificate();
  const { agencyById, datasetFor } = useCaseData();
  const rows = useMemo(() => agency.sisterAgencyIds.map(agencyById).filter((item): item is Agency => Boolean(item)).map((location) => {
    const summary = summarize(reviewsForScore(datasetFor(location).reviews, view));
    return { location, summary, public: summary.average !== null && isPublic(summary.count, location.publicThreshold) };
  }), [agency, agencyById, datasetFor, view]);
  const all = useMemo(() => summarize(reviewsForScore(reviews, view)), [reviews, view]);
  const choose = (id: string | undefined) => {
    onSelect(id);
    onClose();
  };

  return (
    <ResponsiveSheet open={open} onClose={onClose} title="Choisir une agence" closeLabel="Fermer" side>
      <Box component="ul" role="listbox" aria-label="Agences" sx={{ listStyle: "none", m: 0, py: 1, px: 0 }}>
        <li>
          <ButtonBase role="option" aria-selected={!selectedId} onClick={() => choose(undefined)} sx={rowSx(!selectedId)}>
            <AgencyAvatar />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>Toutes les agences</Typography>
              <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>{formatCount(all.count)} avis · tout le groupe</Typography>
            </Box>
            {all.average !== null && <RatingChip value={all.average} />}
            {!selectedId && <Check sx={{ color: tokens.bleuFonce }} />}
          </ButtonBase>
        </li>
        {rows.map(({ location, summary, public: shown }) => {
          const selected = location.id === selectedId;
          return (
            <li key={location.id}>
              <ButtonBase role="option" aria-selected={selected} aria-disabled={!shown} disabled={!shown} onClick={() => choose(location.id)} sx={rowSx(selected)}>
                <AgencyAvatar agency={location} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: shown ? tokens.bleuFonce : tokens.gris }}>{location.name}</Typography>
                  <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {shown ? `${formatCount(summary.count)} avis · ${location.address.replace(/, France$/, "")}` : "Pas assez d’avis pour une note"}
                  </Typography>
                </Box>
                {shown && <RatingChip value={summary.average!} />}
                {selected && <Check sx={{ color: tokens.bleuFonce }} />}
              </ButtonBase>
            </li>
          );
        })}
      </Box>
    </ResponsiveSheet>
  );
}
