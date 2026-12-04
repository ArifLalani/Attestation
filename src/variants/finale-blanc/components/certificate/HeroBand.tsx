"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Rating from "@mui/material/Rating";
import Snackbar from "@mui/material/Snackbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ChevronRight from "@mui/icons-material/ChevronRight";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import LanguageOutlined from "@mui/icons-material/LanguageOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import StarRounded from "@mui/icons-material/StarRounded";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { formatCount, formatScore } from "@/lib/format";
import { displayScore, isPublic, reviewsForScore, summarize } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { useCaseData } from "@/variants/finale-blanc/cases";
import { appGradientWide } from "@/variants/finale-blanc/appGradient";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import { LogoInitials } from "@/variants/finale-blanc/components/ui/LogoInitials";
import { AgencySheet } from "./ActionWidget";
import { contentColumnSx } from "./AppHeader";
import { OpenStatus } from "./OpenStatus";

const websiteHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www./, "");
  } catch {
    return url;
  }
};

function directionsUrl(address: string) {
  const destination = encodeURIComponent(address);
  const apple = typeof navigator !== "undefined" && /iPhone|iPad|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;
  return apple ? `https://maps.apple.com/?daddr=${destination}` : `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
}

/** A light link on the photo: an icon, the text, a grey detail. */
const lineSx = {
  display: "inline-flex", alignItems: "center", gap: 0.75, minWidth: 0, fontSize: 14, lineHeight: 1.35,
  color: tokens.blanc, textDecoration: "none", textUnderlineOffset: "3px",
  "&:hover": { textDecoration: "underline" }, "& .MuiSvgIcon-root": { fontSize: 19, flexShrink: 0, opacity: 0.9 },
  "& .detail": { color: "rgba(255,255,255,0.7)" },
} as const;

/**
 * Version blanche (2026-12-03): the hero as a band across the whole width, like the footer. The storefront photo edge to
 * edge under a navy fade (the brand gradient when there is no photo), and on it, in the page's column, the same information
 * as the card of the version finale laid out horizontally: the logo, the name and the sector, with the score on the right on
 * desktop (2026-12-04: « 4,3 ★ » in a glass card; no kicker or tagline any more); then a thin line, the info lines (hours,
 * address, website, directions) and the buttons on the right. Phones: the photo on top, the same blocks one under the other
 * on the navy, the score card with its stars and the number of reviews under the line.
 */
export function HeroBand() {
  const t = useTranslations("Business");
  const th = useTranslations("VarianteFinale.hero");
  const tr = useTranslations("Reputation.views");
  const { agency, reviews, scoreView, scoreCollaboratorId, setPanel, goToSection } = useCertificate();
  const { useCase } = useCaseData();
  const [copied, setCopied] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const noReviews = reviews.length === 0;
  const summary = useMemo(() => summarize(reviewsForScore(reviews, scoreView, scoreCollaboratorId)), [reviews, scoreView, scoreCollaboratorId]);
  const average = isPublic(summary.count, agency.publicThreshold) ? summary.average : null;
  const controlled = scoreView === "controle";
  const photo = agency.coverPhoto;
  const n = agency.name.length;
  const nameSize = { xs: n <= 18 ? 26 : n <= 30 ? 22 : 19, md: n <= 22 ? 40 : n <= 40 ? 32 : 26 };

  const share = async () => {
    const data = { title: agency.name, text: t("shareText", { name: agency.name }), url: window.location.href };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        // Cancelled by the user.
      }
      return;
    }
    await navigator.clipboard?.writeText(data.url);
    setCopied(true);
  };

  const buttons = (
    <Box sx={{ display: "flex", gap: { xs: 1, md: 1.5 }, flexShrink: 0, "& > .MuiButton-root": { width: { xs: "auto", md: "auto" }, flex: { xs: "1 1 0", md: "0 0 auto" }, px: { xs: 1.5, md: 3 }, whiteSpace: "nowrap" } }}>
      <CtaButton onClick={() => setPanel("contact")}>{th("talkShort")}</CtaButton>
      {!noReviews && (
        <CtaButton variant="secondary" onClick={() => goToSection("avis")} sx={{ bgcolor: "transparent !important", color: `${tokens.blanc} !important`, borderColor: "rgba(255,255,255,0.6) !important", "& .chevron": { color: `${tokens.blanc} !important` }, "&:hover": { bgcolor: "rgba(255,255,255,0.1) !important" } }}>
          {th("read")}
        </CtaButton>
      )}
      {/* 2026-12-04 (option B): Partager as a square outlined button after Lire les avis, a white icon; its name on hover. */}
      <Tooltip title={t("share")}>
        <ButtonBase onClick={share} aria-label={t("share")} sx={{ flex: "0 0 auto", width: 45, height: 45, borderRadius: "8px", border: "1px solid rgba(255,255,255,0.6)", color: tokens.blanc, "& img": { filter: "brightness(0) invert(1)" }, "&:hover": { bgcolor: "rgba(255,255,255,0.1)" }, "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: 2 } }}>
          <FigmaIcon name="share" size={20} />
        </ButtonBase>
      </Tooltip>
    </Box>
  );

  return (
    <Box component="section" aria-label={agency.name} sx={{ position: "relative", isolation: "isolate", overflow: "hidden", color: tokens.blanc, background: appGradientWide }}>
      {/* The photo: behind the whole band on desktop (fading into navy on the left and at the bottom); the top 240 px on phones. */}
      {photo && (
        <Box aria-hidden sx={{ position: "absolute", zIndex: -1, inset: { xs: "0 0 auto 0", md: 0 }, height: { xs: 260, md: "auto" } }}>
          <Image src={photo} alt="" fill priority sizes="100vw" style={{ objectFit: "cover", objectPosition: "60% center" }} />
          <Box sx={{
            position: "absolute", inset: 0,
            background: {
              xs: "linear-gradient(rgba(4,27,68,0.05) 30%, rgba(4,27,68,0.55) 75%, #062352 100%)",
              md: "linear-gradient(90deg, rgba(4,27,68,0.92) 0%, rgba(4,27,68,0.78) 32%, rgba(4,27,68,0.35) 62%, rgba(4,27,68,0.15) 100%), linear-gradient(rgba(4,27,68,0) 45%, rgba(4,27,68,0.75) 100%)",
            },
          }} />
        </Box>
      )}

      <Box sx={{ ...contentColumnSx, position: "relative", px: { xs: 2, md: 3 }, pt: { xs: photo ? "150px" : 4, md: 7 }, pb: { xs: 3, md: 4.5 }, minHeight: { md: photo ? 460 : 0 }, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: { xs: 2.5, md: 3.5 } }}>
        {/* The company: the logo, the name and the sector; the two buttons on the right (under it on phones). */}
        <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { xs: "stretch", md: "flex-end" }, justifyContent: "space-between", gap: { xs: 2, md: 4 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1.5, md: 2 }, minWidth: 0 }}>
            <Box sx={{ flexShrink: 0, width: { xs: 52, md: 72 }, height: { xs: 52, md: 72 }, borderRadius: { xs: "12px", md: "16px" }, overflow: "hidden", bgcolor: tokens.blanc, display: "grid", placeItems: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.25)" }}>
              {agency.logo ? (
                <Box sx={{ position: "relative", width: "82%", height: "74%" }}>
                  <Image src={agency.logo} alt="" fill sizes="72px" style={{ objectFit: "contain" }} />
                </Box>
              ) : (
                <LogoInitials name={agency.name} fontSize={{ xs: 18, md: 24 }} />
              )}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <ButtonBase onClick={() => setNameOpen(true)} aria-haspopup="dialog" aria-label={th("showCompanyName")} sx={{ textAlign: "left", borderRadius: "6px", "&.Mui-focusVisible": { outline: "2px solid #fff" } }}>
                  <Typography component="h1" sx={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.03em", overflowWrap: "anywhere" }}>{agency.name}</Typography>
                </ButtonBase>
              </Box>
              <Typography sx={{ mt: 0.25, fontSize: { xs: 13, md: 15 }, color: "rgba(255,255,255,0.78)" }}>
                {useCase?.group ? agency.sector : th("sector", { sector: agency.sector, city: agency.city })}
              </Typography>
            </Box>
          </Box>
          {/* Desktop (2026-12-04): the score in a small glass card, just the number and a star, on the right of the name; it
              opens Réputation, like the card on phones. */}
          {average !== null && (
            <ButtonBase
              onClick={() => scrollToId("note")}
              aria-label={th("scoreAria", { mode: tr(scoreView), score: formatScore(average), count: th("reviews", { count: formatCount(summary.count) }) })}
              sx={{ display: { xs: "none", md: "inline-flex" }, flexShrink: 0, alignItems: "center", gap: 1, pl: 2.25, pr: 1.25, py: 1.25, borderRadius: "12px", bgcolor: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", fontFamily: "inherit", color: tokens.blanc, "&:hover": { bgcolor: "rgba(255,255,255,0.18)" }, "&:hover .chev": { transform: "translateX(2px)" }, "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: 2 } }}
            >
              <Box component="span" sx={{ fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.05em", fontVariantNumeric: "tabular-nums" }}>{formatScore(average)}</Box>
              <StarRounded aria-hidden sx={{ fontSize: 34, color: tokens.rating }} />
              <ChevronRight aria-hidden className="chev" sx={{ fontSize: 20, opacity: 0.85, transition: "transform 150ms ease" }} />
            </ButtonBase>
          )}
        </Box>

        {/* A thin line, then the score and the info lines side by side (one under the other on phones). */}
        <Box sx={{ pt: { xs: 2, md: 2.5 }, borderTop: "1px solid rgba(255,255,255,0.22)", display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { xs: "stretch", md: "center" }, gap: { xs: 2, md: 4 } }}>
          {average !== null && (
            <ButtonBase
              onClick={() => scrollToId("note")}
              aria-label={th("scoreAria", { mode: tr(scoreView), score: formatScore(average), count: th("reviews", { count: formatCount(summary.count) }) })}
              sx={{ display: { xs: "flex", md: "none" }, flexShrink: 0, justifyContent: "flex-start", gap: 1.5, px: 2, py: 1.25, borderRadius: "12px", bgcolor: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", fontFamily: "inherit", color: tokens.blanc, textAlign: "left", "&:hover": { bgcolor: "rgba(255,255,255,0.18)" }, "&:hover .chev": { transform: "translateX(2px)" } }}
            >
              <Box component="span" sx={{ display: "inline-flex", alignItems: "baseline", lineHeight: 1 }}>
                <Box component="span" sx={{ fontSize: { xs: 36, md: 44 }, fontWeight: 700, letterSpacing: "-0.05em" }}>{formatScore(average)}</Box>
                <Box component="span" sx={{ fontSize: 14, ml: "3px", color: "rgba(255,255,255,0.75)" }}>/5</Box>
              </Box>
              <Box component="span" sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
                <Rating value={displayScore(average)} precision={0.1} readOnly aria-hidden icon={<StarRounded fontSize="inherit" />} emptyIcon={<StarRounded fontSize="inherit" />} sx={{ fontSize: 22, "& .MuiRating-iconFilled": { color: tokens.rating }, "& .MuiRating-iconEmpty": { color: "rgba(255,255,255,0.35)" } }} />
                <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, fontSize: 13.5, whiteSpace: "nowrap" }}>
                  <Box component="span" sx={{ display: "inline-flex", "& img, & svg": { filter: controlled ? "none" : "brightness(0) invert(1)" } }}><FigmaIcon name={controlled ? "rv-controle" : "rv-all"} size={16} /></Box>
                  <b>{tr(scoreView)}</b> – {formatCount(summary.count)}
                </Box>
              </Box>
              <ChevronRight className="chev" sx={{ ml: { xs: "auto", md: 0.5 }, fontSize: 20, transition: "transform 150ms ease" }} />
            </ButtonBase>
          )}
          {noReviews && (
            <Box sx={{ display: { xs: "block", md: "none" }, flexShrink: 0, px: 2, py: 1.25, borderRadius: "12px", bgcolor: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)" }}>
              <Typography sx={{ fontSize: 20, fontWeight: 700 }}>Nouvel adhérent</Typography>
              <Typography sx={{ fontSize: 13, color: "rgba(255,255,255,0.78)" }}>Premiers avis à venir · membre depuis {agency.memberSince}</Typography>
            </Box>
          )}
          <Box sx={{ minWidth: 0, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, max-content))" }, columnGap: 4, rowGap: 1.25 }}>
            {/* A group has no hours of its own (each agency has its own). */}
            {!useCase?.group && (
              <Link href="#nos-agences" onClick={(event) => { event.preventDefault(); setPanel("hours"); }} sx={{ ...lineSx, "& [role=status]": { fontSize: 14, lineHeight: 1.35, color: tokens.blanc } }}>
                <OpenStatus hours={agency.hours} split clock colors={{ open: "#7ee0c9", closed: "#ff9c7a" }} />
              </Link>
            )}
            <Link href="#nos-agences" onClick={(event) => { event.preventDefault(); scrollToId("nos-agences"); }} title={agency.address} sx={lineSx}>
              <PlaceOutlined />
              <Box component="span" sx={{ minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{agency.address.replace(/, France$/, "")}</Box>
            </Link>
            <Link href={agency.website} target="_blank" rel="noopener noreferrer" sx={lineSx}>
              <LanguageOutlined />
              <span>{t("website")}<span className="detail"> · {websiteHost(agency.website)}</span></span>
            </Link>
            <Link href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(agency.address)}`} target="_blank" rel="noopener noreferrer" onClick={(event) => event.currentTarget.setAttribute("href", directionsUrl(agency.address))} sx={lineSx}>
              <DirectionsOutlined />
              <span>{t("directions")}<span className="detail"> · Google Maps</span></span>
            </Link>
          </Box>
          {/* Desktop (2026-12-03): Contacter and Lire les avis on the right of the quick links, under the line. */}
          <Box sx={{ display: { xs: "none", md: "block" }, ml: "auto", flexShrink: 0 }}>{buttons}</Box>
        </Box>
        <Box sx={{ display: { xs: "block", md: "none" } }}>{buttons}</Box>
      </Box>

      <AgencySheet open={nameOpen} onClose={() => setNameOpen(false)} />
      <Snackbar open={copied} autoHideDuration={2500} onClose={() => setCopied(false)} message={t("linkCopied")} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
    </Box>
  );
}
