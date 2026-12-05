"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { Agency, Collaborator, Review } from "@/data/types";
import { companyActivities } from "@/data/activities";
import { formatCount } from "@/lib/format";
import { isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { RatingChip } from "@/variants/finale-blanc/components/ui/RatingChip";
import { StaffAvatar } from "@/variants/finale-blanc/components/ui/StaffAvatar";
import { UsualWeek } from "./HoursSheet";
import { OpenStatus, StatusClock } from "./OpenStatus";

const AgencyMap = dynamic(() => import("./AgencyMap"), { ssr: false });

/** Street level: the agency's street and the ones around it. */
const STREET_ZOOM = 16;

/** How many people the sheet shows before « Voir toute l'équipe ». */
const FEW = 3;

const headSx = { fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce } as const;

/**
 * What the agency does (2026-12-04): its activités professionnelles as small chips, under its name in the sheet's card.
 */
export function ActivityChips({ agency }: { agency: Agency }) {
  const activities = companyActivities(agency);
  if (!activities.length) return null;
  return (
    <Box component="ul" aria-label="Ce que fait l'agence" sx={{ listStyle: "none", m: 0, mt: 0.75, p: 0, display: "flex", flexWrap: "wrap", gap: 0.75 }}>
      {activities.map((activity) => (
        <Box component="li" key={activity.id} sx={{ px: 1.25, py: 0.5, borderRadius: "8px", bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}`, fontSize: 13, lineHeight: 1.3, color: tokens.bleuFonce }}>
          {activity.label}
        </Box>
      ))}
    </Box>
  );
}

/**
 * 2026-12-04 (JF, option A): an agency's sheet on a group page says where it is and who works there, instead of its reviews.
 * « Où nous trouver »: a street map with its pin (« Ouvrir le plan » opens Google Maps) and the address; « Horaires »: whether
 * it is open now and its usual week (« Horaires exceptionnels » opens the Horaires sheet); « L'équipe de l'agence »: how many work there and a few of them (3), then
 * « Voir toute l'équipe » (the agency's page, its team sheet open) and « Site de l'agence ». A person opens their profile on
 * the agency's own page, when it has one.
 * Desktop: the map on the left, the hours on the right, the team under them. Phones: where, when, who.
 * Its activités are chips under the agency's name in the card above (ActivityChips).
 */
export function AgencyWhereWho({ agency, team, reviews, page, onHours }: { agency: Agency; team: Collaborator[]; reviews: Review[]; page?: string; onHours?: () => void }) {
  const [allTeam, setAllTeam] = useState(false);
  const address = agency.address.replace(/, France$/, "");
  const scores = useMemo(() => {
    const stats = summarize(reviews);
    return { [agency.id]: isPublic(stats.count, agency.publicThreshold) ? stats.average : null };
  }, [agency, reviews]);
  const people = useMemo(() => team.map((person) => {
    const stats = summarize(reviewsForScore(reviews, "global", person.id));
    return { person, count: stats.count, average: isPublic(stats.count, agency.publicThreshold) ? stats.average : null };
  }), [team, reviews, agency.publicThreshold]);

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

  // Phones show 3 people, desktop 6, before « Voir toute l'équipe ». Each: the photo, the name, the whole role, the score.
  const row = ({ person, average }: (typeof people)[number], index: number) => (
    <Box component="li" key={person.id} sx={{ display: allTeam || index < FEW ? "block" : "none", minWidth: 0, borderTop: { xs: index ? `1px solid ${tokens.grisMoyen1}` : "none", md: "none" } }}>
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
  // Not on the agency's page here: the others open in place.
  const others = people.length - FEW;

  return (
    // Phones: where, when, who; desktop: the map beside the hours, the team under them.
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.15fr) minmax(0, 1fr)" }, gridTemplateAreas: { xs: '"where" "side" "team"', md: '"where side" "team team"' }, columnGap: 3, rowGap: { xs: 3, md: 3.5 }, alignItems: "start", pt: 1 }}>
        <Box component="section" aria-labelledby="where-title" sx={{ gridArea: "where", display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography id="where-title" component="h3" sx={headSx}>Où nous trouver</Typography>
          {map}
          {addressLine}
        </Box>
        {/* 2026-12-04: the hours beside the map (no « Copier l'adresse »): open now or not, then the usual week. */}
        <Box component="section" aria-labelledby="hours-title" sx={{ gridArea: "side", display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Box>
            <Typography id="hours-title" component="h3" sx={headSx}>Horaires</Typography>
            <Box sx={{ mt: 0.5, display: "flex", alignItems: "center", gap: 1, fontSize: 14 }}>
              <StatusClock hours={agency.hours} size={18} />
              <OpenStatus hours={agency.hours} split />
            </Box>
          </Box>
          <UsualWeek agency={agency} />
          {onHours && (
            <Link component="button" type="button" onClick={onHours} aria-haspopup="dialog" sx={{ alignSelf: "flex-start", fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, textUnderlineOffset: "3px" }}>
              Horaires exceptionnels
            </Link>
          )}
        </Box>

      {people.length > 0 && (
        <Box component="section" aria-labelledby="agency-team-title" sx={{ gridArea: "team", display: "flex", flexDirection: "column", gap: 1.25 }}>
          {/* 2026-12-04: the size of the team first (« 214 collaborateurs »), then a few of them, then where to see everyone. */}
          <Box>
            <Typography id="agency-team-title" component="h3" sx={headSx}>L&apos;équipe de l&apos;agence</Typography>
            <Typography sx={{ mt: 0.25, fontSize: 14, lineHeight: 1.4, color: tokens.gris }}>
              <Box component="span" sx={{ fontWeight: 600, color: tokens.bleuFonce }}>{formatCount(people.length)} {people.length > 1 ? "collaborateurs" : "collaborateur"}</Box>
              {others > 0 && !allTeam && " · en voici quelques-uns"}
            </Typography>
          </Box>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" }, gap: { xs: 0, md: 1.5 } }}>
            {people.map(row)}
          </Box>
          {others > 0 && !allTeam && (
            <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { md: "center" }, gap: { xs: 1.5, md: 2 }, p: { xs: 1.5, md: 2 }, borderRadius: "12px", bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}` }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flex: 1, minWidth: 0 }}>
                <Box aria-hidden sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: tokens.blanc, border: `1px solid ${tokens.grisMoyen1}`, color: tokens.bleuFonce }}>
                  <GroupsOutlined sx={{ fontSize: 24 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>
                    Et {formatCount(others)} {others > 1 ? "autres collaborateurs" : "autre collaborateur"}
                  </Typography>
                  <Typography sx={{ fontSize: 13, lineHeight: 1.35, color: tokens.gris }}>
                    {page ? "Toute l’équipe et ses avis sont sur la page de l’agence." : "Toute l’équipe de l’agence, avec ses avis."}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1, flexShrink: 0 }}>
                <CtaButton
                  variant="secondary"
                  {...(page ? { href: `${page}#equipe` } : { onClick: () => setAllTeam(true) })}
                  sx={{ width: { xs: "100%", md: "auto" }, whiteSpace: "nowrap" }}
                >
                  Voir toute l’équipe
                </CtaButton>
                <CtaButton
                  variant="secondary" icon={null} href={agency.website} target="_blank" rel="noopener noreferrer"
                  endIcon={<OpenInNewRounded aria-hidden sx={{ fontSize: "16px !important" }} />}
                  aria-label={`Site de l’agence ${agency.name} (nouvel onglet)`}
                  sx={{ width: { xs: "100%", md: "auto" }, whiteSpace: "nowrap", gap: 0.25 }}
                >
                  Site de l’agence
                </CtaButton>
              </Box>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
