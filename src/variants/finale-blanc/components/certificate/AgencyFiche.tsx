"use client";

import Box from "@mui/material/Box";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import LanguageOutlined from "@mui/icons-material/LanguageOutlined";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import Image from "next/image";
import { useMemo, useState, type ReactNode } from "react";
import type { Agency, Collaborator, Review } from "@/data/types";
import { reviewsForScore, summarize } from "@/lib/scoring";
import type { GroupSummary } from "@/variants/finale-blanc/cases";
import { AgencyWhereWho } from "./AgencyWhereWho";
import { ContactSheet } from "./ContactSheet";
import { InfoLine, ProfileCard, ProfileLines, ProfileName, RatingSummary, RoundAction } from "./ProfileCard";

/**
 * An agency's sheet (2026-12-07): the profile card (storefront, name, address, scores, round actions), then where it is,
 * its hours, and either its team (on a group's page) or the groups it belongs to (« Nos groupes », on its own page).
 * The first, yellow round action: « Sa page » from a group's page, « Contacter » on the agency's own page.
 * 2026-12-09: from Notre agence, another location's sheet also has « Contacter » (plain, after « Sa page »).
 */
export function AgencyFiche({ agency, name, reviews, team = [], page, contact, groups, badge, onHours }: {
  agency: Agency;
  /** The name as the page shows it (« La Boîte Immo · Hyères »); the agency's name otherwise. */
  name?: string;
  reviews: Review[];
  team?: Collaborator[];
  page?: string;
  /** « primary »: « Contacter » first, in yellow (the agency's own page); « secondary »: after « Sa page »; none: no Contacter. */
  contact?: "primary" | "secondary";
  groups?: GroupSummary[];
  /** Over the storefront, top left (« Siège »). */
  badge?: ReactNode;
  onHours?: () => void;
}) {
  const [contactOpen, setContactOpen] = useState(false);
  const scores = useMemo(() => (["global", "controle"] as const).map((view) => ({ view, ...summarize(reviewsForScore(reviews, view)) })), [reviews]);
  return (
    <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
      <ProfileCard
        cover={
          <>
            {/* 2026-12-07: the storefront, as at the top of the agency's page (its cover photo); the office photo only without one. */}
            <Image src={agency.coverPhoto || agency.officePhoto} alt={`Devanture de ${agency.name}`} fill sizes="(min-width: 900px) 930px, 100vw" style={{ objectFit: "cover", objectPosition: agency.coverPhoto ? agency.coverPosition ?? "center" : "center" }} />
            {badge && <Box sx={{ position: "absolute", left: 12, top: 12 }}>{badge}</Box>}
          </>
        }
        actions={
          <>
            {contact === "primary"
              ? <RoundAction primary onClick={() => setContactOpen(true)} haspopup icon={<ChatBubbleOutlineRounded />} label="Contacter" ariaLabel={`Contacter ${agency.name}`} />
              : page && <RoundAction primary href={page} icon={<OpenInNewRounded />} label="Sa page" ariaLabel={`Voir la page de ${agency.name}`} />}
            {contact === "secondary" && <RoundAction onClick={() => setContactOpen(true)} haspopup icon={<ChatBubbleOutlineRounded />} label="Contacter" ariaLabel={`Contacter ${agency.name}`} />}
            <RoundAction href={`tel:${agency.phone.replace(/\s/g, "")}`} icon={<PhoneOutlined />} label="Appeler" ariaLabel={`Appeler ${agency.name} au ${agency.phone}`} />
            <RoundAction href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(agency.address)}`} external icon={<DirectionsOutlined />} label="Itinéraire" ariaLabel={`Itinéraire vers ${agency.name} (Google Maps)`} />
            {/* 2026-12-07: « Site web » instead of « Horaires » (the hours are beside the map below, « Horaires exceptionnels » opens that sheet). */}
            {agency.website && <RoundAction href={agency.website} external icon={<LanguageOutlined />} label="Site web" ariaLabel={`Site de l’agence ${agency.name} (nouvel onglet)`} />}
          </>
        }
      >
        <ProfileName>{name ?? agency.name}</ProfileName>
        <ProfileLines>
          <InfoLine icon={<PlaceOutlined />}>{agency.sector} · {agency.address.replace(/, France$/, "")}</InfoLine>
          <RatingSummary global={scores[0]} controle={scores[1]} />
        </ProfileLines>
      </ProfileCard>
      <AgencyWhereWho key={agency.id} agency={agency} team={team} reviews={reviews} page={page} groups={groups} onHours={onHours} />
      {contact && <ContactSheet agency={agency} open={contactOpen} onClose={() => setContactOpen(false)} />}
    </Box>
  );
}
