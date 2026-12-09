"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { Agency, Collaborator, Review } from "@/data/types";
import { formatCount, formatScore } from "@/lib/format";
import { isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import type { GroupSummary } from "@/variants/finale-blanc/cases";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import { RatingChip } from "@/variants/finale-blanc/components/ui/RatingChip";
import { StaffAvatar } from "@/variants/finale-blanc/components/ui/StaffAvatar";
import { UsualWeek } from "./HoursSheet";
import { OpenStatus, StatusClock } from "./OpenStatus";

const AgencyMap = dynamic(() => import("./AgencyMap"), { ssr: false });

/** Street level: the agency's street and the ones around it. */
const STREET_ZOOM = 16;

/** How many people the sheet shows before « Voir toute l'équipe »: phones 3, desktop 4 (2 rows of 2). */
const FEW = { xs: 3, md: 4 } as const;

/** 2026-12-09: a person and a group are the same card; on desktop the cards are as wide as their content. */
const cardSx = { width: "100%", justifyContent: "flex-start", gap: 1.5, p: 1.5, textAlign: "left", fontFamily: "inherit", color: tokens.bleuFonce, borderRadius: tokens.radius.ui, border: `1px solid ${tokens.grisMoyen1}`, "&:hover": { bgcolor: tokens.bleu5 }, "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: 2 } } as const;

/** « Voir toute l'équipe (N) »: the page's Équipe button (full width on phones). */
const teamButtonSx = { width: { md: "auto" }, minWidth: { md: 180 }, px: { md: 2.5 }, alignSelf: { md: "flex-start" } } as const;

const headSx = { fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce } as const;

/**
 * 2026-12-04 (JF, option A): an agency's sheet on a group page says where it is and who works there, instead of its reviews.
 * « Où nous trouver »: a street map with its pin (« Ouvrir le plan » opens Google Maps) and the address; « Horaires »: whether
 * it is open now and its usual week (« Horaires exceptionnels » opens the Horaires sheet); « L'équipe de l'agence »: how many work there,
 * then (2026-12-09, option A) cards like « Nos groupes » (3 on phones, 4 on desktop) and « Voir toute l'équipe (N) », which opens
 * the agency's page with its team sheet open. A card opens that profile there.
 * « Site de l'agence » is a round button in the card above.
 * On the agency's own page (2026-12-07) no team (it is on the page): « Nos groupes », the groups it belongs to, each opening its page.
 * Desktop: the map on the left, the hours on the right, the team under them. Phones: where, when, who.
 */
export function AgencyWhereWho({ agency, team, reviews, page, groups = [], onHours }: { agency: Agency; team: Collaborator[]; reviews: Review[]; page?: string; groups?: GroupSummary[]; onHours?: () => void }) {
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
    <Box role="region" aria-label={`Plan : ${agency.name}`} sx={{ position: "relative", height: { xs: 190, md: 230 }, borderRadius: tokens.radius.ui, overflow: "hidden", bgcolor: tokens.grisClair2, border: `1px solid ${tokens.grisMoyen1}` }}>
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

  // 2026-12-09 (option A): each person is a card built like the « Nos groupes » one (face, name, « métier · N avis », score,
  // chevron), best score first, then « Voir toute l'équipe (N) » under them, always there when the agency has a page.
  const faces = [...people].sort((a, b) => (b.average ?? -1) - (a.average ?? -1) || b.count - a.count);
  const shown = (index: number) => (allTeam ? "block" : { xs: index < FEW.xs ? "block" : "none", md: index < FEW.md ? "block" : "none" });
  const face = ({ person, average, count }: (typeof faces)[number], index: number) => (
    <Box component="li" key={person.id} sx={{ display: shown(index), minWidth: 0 }}>
      <ButtonBase
        {...(page ? { component: "a", href: `${page}#collaborateur-${person.id}` } : { disabled: true })}
        aria-label={`${person.name}, ${person.role}, ${formatCount(count)} avis${average !== null ? `, ${formatScore(average)} sur 5` : ""}${page ? " : voir son profil" : ""}`}
        sx={cardSx}
      >
        <StaffAvatar person={person} size={44} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{person.name}</Typography>
          {/* A long job is cut on phones; the number of reviews stays. */}
          <Box sx={{ display: "flex", minWidth: 0, fontSize: 13, lineHeight: 1.3, color: tokens.gris, whiteSpace: "nowrap" }}>
            <Box component="span" sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{person.role}</Box>
            <Box component="span" sx={{ flexShrink: 0 }}>&nbsp;· {formatCount(count)} avis</Box>
          </Box>
        </Box>
        {average !== null && <RatingChip value={average} />}
        {page && <Chevron />}
      </ButtonBase>
    </Box>
  );
  const hidden = people.length > (allTeam ? Infinity : FEW.xs);

  return (
    // Phones: where, when, who; desktop: the map beside the hours, the team under them.
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.15fr) minmax(0, 1fr)" }, gridTemplateAreas: { xs: '"where" "side" "team"', md: '"where side" "team team"' }, columnGap: { xs: 3, md: 6 }, rowGap: { xs: 3, md: 3.5 }, alignItems: "start", pt: 1 }}>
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

      {(people.length > 0 || groups.length > 0) && (
      <Box sx={{ gridArea: "team", display: "flex", flexDirection: "column", gap: 3.5 }}>
      {people.length > 0 && (
        <Box component="section" aria-labelledby="agency-team-title" sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography id="agency-team-title" component="h3" sx={headSx}>L&apos;équipe de l&apos;agence</Typography>
              <Typography sx={{ mt: 0.25, fontSize: 14, fontWeight: 600, lineHeight: 1.4, color: tokens.bleuFonce }}>
                {formatCount(people.length)} {people.length > 1 ? "collaborateurs" : "collaborateur"}
              </Typography>
            </Box>
          </Box>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, max-content))" }, gap: 1.25 }}>
            {faces.map(face)}
          </Box>
          {/* The same button as the page's Équipe section. With a page it opens the agency's page on its team, even when
              everyone fits; without one it only unfolds the hidden people. */}
          {page ? (
            <CtaButton variant="secondary" href={`${page}#equipe`} sx={teamButtonSx}>Voir toute l’équipe ({formatCount(people.length)})</CtaButton>
          ) : (
            hidden && <CtaButton variant="secondary" onClick={() => setAllTeam(true)} sx={teamButtonSx}>Voir toute l’équipe ({formatCount(people.length)})</CtaButton>
          )}
        </Box>
      )}
      {groups.length > 0 && (
        <Box component="section" aria-labelledby="agency-groups-title" sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Box>
            <Typography id="agency-groups-title" component="h3" sx={headSx}>Nos groupes</Typography>
            <Typography sx={{ mt: 0.25, fontSize: 14, lineHeight: 1.4, color: tokens.gris }}>
              {groups.length > 1 ? `L’agence fait partie de ${groups.length} groupes` : "L’agence fait partie de ce groupe"}
            </Typography>
          </Box>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: `repeat(${Math.min(groups.length, 2)}, minmax(0, max-content))` }, gap: 1.25 }}>
            {groups.map((group) => (
              <li key={group.href}>
                <ButtonBase
                  component="a" href={group.href}
                  aria-label={`${group.name}, ${formatCount(group.agencies)} agences${group.average !== null ? `, ${formatScore(group.average)} sur 5` : ""} : voir la page du groupe`}
                  sx={cardSx}
                >
                  <Box aria-hidden sx={{ position: "relative", width: 48, height: 48, flexShrink: 0, borderRadius: tokens.radius.ui, overflow: "hidden", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.blanc, display: "grid", placeItems: "center", fontSize: 15, fontWeight: 600 }}>
                    {group.logo ? <Image src={group.logo} alt="" fill sizes="48px" style={{ objectFit: "contain", padding: 4 }} /> : group.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>{group.name}</Typography>
                    <Typography sx={{ fontSize: 13, lineHeight: 1.3, color: tokens.gris }}>
                      {formatCount(group.agencies)} {group.agencies > 1 ? "agences" : "agence"}{group.count > 0 && ` · ${formatCount(group.count)} avis`}
                    </Typography>
                  </Box>
                  {group.average !== null && <RatingChip value={group.average} />}
                  <Chevron />
                </ButtonBase>
              </li>
            ))}
          </Box>
        </Box>
      )}
      </Box>
      )}
    </Box>
  );
}
