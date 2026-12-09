"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { opinionSystemLinks } from "@/data/opinionSystem";
import { tokens } from "@/theme/theme";

const navy = "4, 27, 68";

/**
 * "Vous êtes une entreprise ?" (2026-12-07, option 4 « Image en fond, voile bleu »): one banner, no split. The shop
 * illustration fills the card and a navy veil carries the text: from the left on desktop (the shield, the stars and the
 * AFNOR seal stay clear on the right), from the bottom on phones (the shop on top, the text and the button under it).
 * The button takes the text column's whole width.
 */
export function BusinessPitch() {
  const t = useTranslations("BusinessPitch");
  return (
    <Box component="section" aria-labelledby="business-pitch-title" sx={{ position: "relative", isolation: "isolate", overflow: "hidden", borderRadius: tokens.radius.major, boxShadow: tokens.shadowCardSoft, bgcolor: tokens.bleuFonce, color: tokens.blanc }}>
      {/* The illustration: across the top on phones; on desktop a little taller than the card, pinned right, so the whole shop shows. */}
      <Box aria-hidden sx={{ position: "absolute", zIndex: -2, left: { xs: 0, md: "auto" }, right: 0, top: { xs: 0, md: "-10%" }, bottom: { xs: "auto", md: "-10%" }, height: { xs: 230, sm: 330, md: "auto" }, aspectRatio: { md: "1376 / 768" }, "& img": { objectFit: "cover", objectPosition: { xs: "center 60%", md: "right center" } } }}>
        <Image src="/figma/business-illustration.png" alt="" fill sizes="(min-width: 900px) 700px, 100vw" />
      </Box>
      {/* The navy veil, then a soft blue glow in the top left (the app's gradient). */}
      <Box
        aria-hidden
        sx={{
          position: "absolute", zIndex: -1, inset: 0,
          background: {
            xs: `linear-gradient(rgba(${navy}, 0) 0px, rgba(${navy}, 0.2) 95px, rgba(${navy}, 0.92) 165px, rgb(${navy}) 195px)`,
            sm: `linear-gradient(rgba(${navy}, 0) 0px, rgba(${navy}, 0.2) 140px, rgba(${navy}, 0.92) 235px, rgb(${navy}) 275px)`,
            md: `radial-gradient(40% 120% at 0% 0%, rgba(44, 149, 255, 0.25), rgba(44, 149, 255, 0)), linear-gradient(to right, rgb(${navy}) 0%, rgb(${navy}) 38%, rgba(${navy}, 0.72) 56%, rgba(${navy}, 0.12) 80%, rgba(${navy}, 0) 100%)`,
          },
        }}
      />
      <Box sx={{ width: { xs: "100%", md: "52%" }, display: "flex", flexDirection: "column", justifyContent: "center", gap: 1.5, px: { xs: 2, sm: 3, md: 4.5 }, pt: { xs: "160px", sm: "240px", md: 4.5 }, pb: { xs: 2, sm: 3, md: 4.5 } }}>
        <Typography id="business-pitch-title" component="h2" sx={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#6dd3c1" }}>{t("title")}</Typography>
        <Typography component="h3" sx={{ fontSize: { xs: 24, md: 28 }, fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.5px", color: tokens.blanc }}>{t("heading")}</Typography>
        <Typography sx={{ fontSize: 14, lineHeight: 1.6, color: "rgba(255, 255, 255, 0.82)" }}>{t("description")}</Typography>
        <CtaButton href={opinionSystemLinks.signup} target="_blank" rel="noopener noreferrer" sx={{ mt: 1.5, width: "100%", px: 2.5 }}>{t("signup")}</CtaButton>
      </Box>
    </Box>
  );
}
