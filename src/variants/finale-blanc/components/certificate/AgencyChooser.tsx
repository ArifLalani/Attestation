"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";
import HubOutlined from "@mui/icons-material/HubOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { Agency } from "@/data/types";
import { normalize } from "@/lib/assistant";
import { formatCount } from "@/lib/format";
import { tokens } from "@/theme/theme";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { useCaseData } from "@/variants/finale-blanc/cases";
import { CheckAvatar } from "@/variants/finale-blanc/components/ui/StaffAvatar";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import SearchRounded from "@mui/icons-material/SearchRounded";

/** An agency's round tile: its storefront; a shop for the whole group; a network icon for the network's other agencies. */
export function AgencyAvatar({ agency, network = false, size = 40 }: { agency?: Agency; network?: boolean; size?: number }) {
  if (agency?.officePhoto) {
    return (
      <Box aria-hidden sx={{ position: "relative", width: size, height: size, borderRadius: "50%", overflow: "hidden", flexShrink: 0, bgcolor: tokens.grisClair2 }}>
        <Image src={agency.officePhoto} alt="" fill sizes={`${size}px`} style={{ objectFit: "cover" }} />
      </Box>
    );
  }
  const Icon = network ? HubOutlined : StorefrontOutlined;
  return (
    <Box aria-hidden sx={{ width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", bgcolor: network ? tokens.bleu10 : tokens.bleuFonce, color: network ? tokens.bleuFonce : tokens.blanc }}>
      <Icon sx={{ fontSize: size * 0.5 }} />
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
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: -2 },
});

/** The group's agencies with reviews on this page (the listed ones, then « Autres agences du réseau »), with their counts. */
export function useGroupAgencies() {
  const { agency, reviews } = useCertificate();
  const { agencyById, useCase } = useCaseData();
  return useMemo(() => {
    const counts = new Map<string, number>();
    for (const review of reviews) if (review.agencyId) counts.set(review.agencyId, (counts.get(review.agencyId) ?? 0) + 1);
    const listed = agency.sisterAgencyIds.map(agencyById).filter((item): item is Agency => Boolean(item && counts.get(item.id)));
    const rows: { id: string; name: string; detail: string; agency?: Agency; network: boolean; count: number }[] = listed.map((item) => ({ id: item.id, name: item.name, detail: item.address.replace(/, France$/, ""), agency: item, network: false, count: counts.get(item.id)! }));
    const network = useCase?.network;
    if (network && counts.get(network.id)) rows.push({ id: network.id, name: network.label, detail: `Les autres agences ${agency.name}`, network: true, count: counts.get(network.id)! });
    return { rows, total: reviews.length };
  }, [agency, reviews, agencyById, useCase]);
}

/**
 * Choosing an agency of the group (Case 10, 2026-11-30): a search over the name, city and address, then the list,
 * « Toutes les agences du groupe » first. Used as the filters' second page (desktop) and as a sheet (phones).
 */
export function useAgencyChooser({ selectedId, onChoose }: { selectedId?: string; onChoose: (id: string | undefined) => void }) {
  const { rows, total } = useGroupAgencies();
  const [query, setQuery] = useState("");
  const words = normalize(query).split(" ").filter(Boolean);
  const shown = words.length ? rows.filter((row) => words.every((word) => normalize(`${row.name} ${row.detail}`).includes(word))) : rows;

  const header = (
    <Box sx={{ px: 2, pt: 2, pb: 1.5, borderBottom: `1px solid ${tokens.grisMoyen1}`, flexShrink: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, height: 48, borderRadius: "8px", bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}`, "&:focus-within": { ...tokens.fieldFocus, bgcolor: tokens.blanc } }}>
        <SearchRounded aria-hidden sx={{ fontSize: 20, color: tokens.gris, flexShrink: 0 }} />
        <InputBase
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher une ville, une adresse…"
          inputProps={{ "aria-label": `Rechercher parmi les ${rows.length} agences` }}
          sx={{ flex: 1, fontSize: 16, color: tokens.bleuFonce, "& input::placeholder": { color: tokens.gris, opacity: 1 }, "& input::-webkit-search-cancel-button": { display: "none" } }}
        />
      </Box>
    </Box>
  );

  const list = (
    <Box component="ul" role="listbox" aria-label="Nos agences" sx={{ listStyle: "none", m: 0, py: 1, px: 0 }}>
      {!words.length && (
        <li>
          <ButtonBase role="option" aria-selected={!selectedId} onClick={() => onChoose(undefined)} sx={rowSx(!selectedId)}>
            {!selectedId ? <CheckAvatar /> : <AgencyAvatar />}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>Toutes les agences du groupe</Typography>
              <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>{formatCount(total)} avis</Typography>
            </Box>
          </ButtonBase>
        </li>
      )}
      {shown.map((row) => {
        const selected = row.id === selectedId;
        return (
          <li key={row.id}>
            <ButtonBase role="option" aria-selected={selected} onClick={() => onChoose(row.id)} sx={rowSx(selected)}>
              {selected ? <CheckAvatar /> : <AgencyAvatar agency={row.network ? undefined : row.agency} network={row.network} />}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>{row.name}</Typography>
                <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{formatCount(row.count)} avis · {row.detail}</Typography>
              </Box>
            </ButtonBase>
          </li>
        );
      })}
      {words.length > 0 && !shown.length && (
        <Typography component="li" role="status" sx={{ px: 2, py: 3, fontSize: 15, color: tokens.gris, textAlign: "center" }}>Aucune agence ne correspond à « {query.trim()} ».</Typography>
      )}
    </Box>
  );

  return { header, list };
}

/** Phones: the agency list as a sheet over the filters. */
export function AgencyChooserSheet({ open, onClose, selectedId, onSelect }: { open: boolean; onClose: () => void; selectedId?: string; onSelect: (id: string | undefined) => void }) {
  const { header, list } = useAgencyChooser({ selectedId, onChoose: (id) => { onSelect(id); onClose(); } });
  return (
    <ResponsiveSheet open={open} onClose={onClose} title="Nos agences" closeLabel="Fermer" header={header}>
      {list}
    </ResponsiveSheet>
  );
}
