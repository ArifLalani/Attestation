"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { Agency, Collaborator, Review } from "@/data/types";
import { companyActivities } from "@/data/activities";
import { isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { RatingChip } from "@/variants/finale-blanc/components/ui/RatingChip";
import { StaffAvatar } from "@/variants/finale-blanc/components/ui/StaffAvatar";

const AgencyMap = dynamic(() => import("./AgencyMap"), { ssr: false });

/** Street level: the agency's street and the ones around it. */
const STREET_ZOOM = 16;

const headSx = { fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce } as const;

/**
 * 2026-12-04 (JF, option A): an agency's sheet on a group page says where it is and who works there, instead of its reviews.
 * « Où nous trouver »: a street map with its pin (« Ouvrir le plan » opens Google Maps) and the address; « Ce que fait
 * l'agence »: its activités professionnelles; « L'équipe de l'agence (N) »: its people (3 on phones, 6 on desktop, then
 * « Voir toute l'équipe »). A person opens their profile on the agency's own page, when it has one.
 * Desktop: the map on the left, the activities and the address on the right, the team under them.
 */
export function AgencyWhereWho({ agency, team, reviews, page }: { agency: Agency; team: Collaborator[]; reviews: Review[]; page?: string }) {
  const [allTeam, setAllTeam] = useState(false);
  const [copied, setCopied] = useState(false);
  const address = agency.address.replace(/, France$/, "");
  const activities = companyActivities(agency);
  const scores = useMemo(() => {
    const stats = summarize(reviews);
    return { [agency.id]: isPublic(stats.count, agency.publicThreshold) ? stats.average : null };
  }, [agency, reviews]);
  const people = useMemo(() => team.map((person) => {
    const stats = summarize(reviewsForScore(reviews, "global", person.id));
    return { person, count: stats.count, average: isPublic(stats.count, agency.publicThreshold) ? stats.average : null };
  }), [team, reviews, agency.publicThreshold]);

  const copy = async () => {
    await navigator.clipboard?.writeText(address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const addressLine = (
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.25, fontSize: 15, lineHeight: 1.4, color: tokens.bleuFonce }}>
      <PlaceOutlined aria-hidden sx={{ fontSize: 20, mt: "1px", flexShrink: 0 }} />
      <span>{address}</span>
    </Box>
  );

  const map = (
    <Box role="region" aria-label={`Plan : ${agency.name}`} sx={{ position: "relative", height: { xs: 190, md: 230 }, borderRadius: "14px", overflow: "hidden", bgcolor: tokens.grisClair2, border: `1px solid ${tokens.grisMoyen1}` }}>
      <AgencyMap agencies={[agency]} selectedId={agency.id} onSelect={() => {}} scores={scores} letters={false} focusFirst focusZoom={STREET_ZOOM} controls={false} />
      <Link
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(agency.address)}`}
        target="_blank" rel="noopener noreferrer" underline="none"
        aria-label={`Ouvrir le plan de ${agency.name} (Google Maps)`}
        sx={{ position: "absolute", right: 10, top: 10, zIndex: 2, display: "inline-flex", alignItems: "center", gap: 0.5, px: 1.25, py: 0.75, borderRadius: "8px", bgcolor: tokens.blanc, color: tokens.bleuFonce, fontSize: 13, fontWeight: 600, boxShadow: "0 2px 8px rgba(4, 27, 68, 0.18)", "&:hover": { bgcolor: tokens.grisClair1 } }}
      >
        Ouvrir le plan <OpenInNewRounded aria-hidden sx={{ fontSize: 15 }} />
      </Link>
    </Box>
  );

  const activityChips = activities.length > 0 && (
    <Box component="ul" aria-label="Ce que fait l'agence" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexWrap: "wrap", gap: 1 }}>
      {activities.map((activity) => (
        <Box component="li" key={activity.id} sx={{ px: 1.5, py: 0.75, borderRadius: "8px", bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}`, fontSize: 14, lineHeight: 1.3, color: tokens.bleuFonce }}>
          {activity.label}
        </Box>
      ))}
    </Box>
  );

  // Phones show 3 people, desktop 6, before « Voir toute l'équipe ». Each: the photo, the name, the whole role, the score.
  const row = ({ person, average }: (typeof people)[number], index: number) => (
    <Box component="li" key={person.id} sx={{ display: allTeam || index < 3 ? "block" : { xs: "none", md: index < 6 ? "block" : "none" }, minWidth: 0, borderTop: { xs: index ? `1px solid ${tokens.grisMoyen1}` : "none", md: "none" } }}>
      <ButtonBase
        {...(page ? { component: "a", href: `${page}#collaborateur-${person.id}` } : { disabled: true })}
        aria-label={page ? `Voir le profil de ${person.name}` : undefined}
        sx={{ width: "100%", height: "100%", justifyContent: "flex-start", gap: 1.5, px: { xs: 0, md: 1.5 }, py: 1.25, textAlign: "left", fontFamily: "inherit", borderRadius: { md: "12px" }, border: { md: `1px solid ${tokens.grisMoyen1}` }, "&:hover": { bgcolor: tokens.bleu5 }, "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: 2 } }}
      >
        <StaffAvatar person={person} size={44} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>{person.name}</Typography>
          <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>{person.role}</Typography>
        </Box>
        {average !== null && <RatingChip value={average} />}
        {page && <Chevron />}
      </ButtonBase>
    </Box>
  );
  const more = (limit: number) => !allTeam && people.length > limit;

  return (
    // Phones: where, who, what (the mockup's order); desktop: the map beside the activities and the address, the team under them.
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.15fr) minmax(0, 1fr)" }, gridTemplateAreas: { xs: '"where" "team" "side"', md: '"where side" "team team"' }, columnGap: 3, rowGap: { xs: 3, md: 3.5 }, alignItems: "start", pt: 1 }}>
        <Box component="section" aria-labelledby="where-title" sx={{ gridArea: "where", display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography id="where-title" component="h3" sx={headSx}>Où nous trouver</Typography>
          {map}
          <Box sx={{ display: { md: "none" } }}>{addressLine}</Box>
        </Box>
        <Box sx={{ gridArea: "side", display: "flex", flexDirection: "column", gap: 3 }}>
          {activityChips && (
            <Box component="section" aria-labelledby="does-title" sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
              <Typography id="does-title" component="h3" sx={headSx}>Ce que fait l&apos;agence</Typography>
              {activityChips}
            </Box>
          )}
          {/* Desktop: the address and its copy button beside the map. */}
          <Box sx={{ display: { xs: "none", md: "flex" }, flexDirection: "column", gap: 1.5 }}>
            {addressLine}
            <CtaButton variant="secondary" icon={null} onClick={copy} startIcon={<ContentCopyRounded />} sx={{ gap: 0.25 }} aria-live="polite">
              {copied ? "Adresse copiée" : "Copier l’adresse"}
            </CtaButton>
          </Box>
        </Box>

      {people.length > 0 && (
        <Box component="section" aria-labelledby="agency-team-title" sx={{ gridArea: "team", display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography id="agency-team-title" component="h3" sx={headSx}>
            L&apos;équipe de l&apos;agence <Box component="span" sx={{ fontWeight: 500, color: tokens.gris }}>({people.length})</Box>
          </Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" }, gap: { xs: 0, md: 1.5 } }}>
            {people.map(row)}
          </Box>
          {(more(3) || more(6)) && (
            <Box sx={{ display: { xs: more(3) ? "block" : "none", md: more(6) ? "block" : "none" } }}>
              <CtaButton variant="secondary" icon={null} onClick={() => setAllTeam(true)} sx={{ width: "100%" }}>
                Voir toute l’équipe ({people.length})
              </CtaButton>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
