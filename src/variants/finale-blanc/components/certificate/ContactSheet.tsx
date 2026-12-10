"use client";

import ButtonBase from "@mui/material/ButtonBase";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CheckRounded from "@mui/icons-material/CheckRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import Facebook from "@mui/icons-material/Facebook";
import Instagram from "@mui/icons-material/Instagram";
import LanguageOutlined from "@mui/icons-material/LanguageOutlined";
import LinkedIn from "@mui/icons-material/LinkedIn";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import PersonAddAlt1Outlined from "@mui/icons-material/PersonAddAlt1Outlined";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import WhatsApp from "@mui/icons-material/WhatsApp";
import X from "@mui/icons-material/X";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { LogoInitials } from "@/variants/finale-blanc/components/ui/LogoInitials";
import type { Agency } from "@/data/types";
import { tokens } from "@/theme/theme";
import { RoundAction } from "./ProfileCard";

const networks = [
  { key: "linkedin", icon: <LinkedIn /> },
  { key: "facebook", icon: <Facebook /> },
  { key: "instagram", icon: <Instagram /> },
  { key: "x", icon: <X /> },
] as const;

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;
const visuallyHidden = { position: "absolute", width: 1, height: 1, p: 0, m: "-1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 } as const;

const tel = (phone: string) => `tel:${phone.replace(/\s/g, "")}`;
const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
const directionsUrl = (address: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
/** « https://www.la-boite-immo.com/ » → « la-boite-immo.com ». */
const bareSite = (url: string) => url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");

/** The company as a contact card (vCard 3.0), shown as a company on phones. */
function downloadVCard(agency: Agency) {
  const esc = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;;;;",
    `FN:${esc(agency.name)}`,
    `ORG:${esc(agency.name)}`,
    "X-ABShowAs:COMPANY",
    `TEL;TYPE=WORK,VOICE:${agency.phone.replace(/\s/g, "")}`,
    `EMAIL;TYPE=WORK:${agency.email}`,
    `ADR;TYPE=WORK:;;${esc(agency.address)};;;;`,
    ...(agency.website ? [`URL:${agency.website}`] : []),
    "END:VCARD",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${agency.name.replace(/[^\p{L}\p{N} -]+/gu, "").trim().slice(0, 60) || "contact"}.vcf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The logo at 72 px (the initials without one), cropped like the business card's. */
function ContactLogo({ agency }: { agency: Agency }) {
  return (
    <Box sx={{ width: 72, height: 72, borderRadius: tokens.radius.major, overflow: "hidden", bgcolor: tokens.blanc, border: `1px solid ${tokens.grisMoyen1}`, display: "grid", placeItems: "center", flexShrink: 0 }}>
      {agency.logo ? (
        <Box sx={{ position: "relative", width: 60, height: 54, overflow: "hidden" }}>
          <Box sx={{ position: "absolute", width: "133.24%", height: "145.41%", left: "-14.28%", top: "-22.96%" }}>
            <Image src={agency.logo} alt="" fill sizes="80px" />
          </Box>
        </Box>
      ) : (
        <LogoInitials name={agency.name} fontSize={26} />
      )}
    </Box>
  );
}

/** One line of the grouped list: a small label, the value as a link (blue), then copy or « new window ». */
function DetailRow({ label, value, href, external = false, copyLabel, copiedLabel, onCopied, copied }: {
  label: string; value: string; href: string; external?: boolean;
  /** Without it, the row ends with the « new window » icon instead of a copy button (the website). */
  copyLabel?: string; copiedLabel?: string; onCopied?: () => void; copied?: boolean;
}) {
  return (
    <Box component="li" sx={{ display: "flex", alignItems: "center", gap: 0.5, pr: 0.5, "& + li": { borderTop: `1px solid ${tokens.grisMoyen1}` } }}>
      <ButtonBase
        component="a"
        href={href}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        sx={{ flex: 1, minWidth: 0, display: "block", textAlign: "left", py: 1.25, pl: 1.75, pr: copyLabel ? 0.5 : 1.75, borderRadius: tokens.radius.ui, fontFamily: "inherit", "&:hover .value": { textDecoration: "underline" }, ...focusSx }}
      >
        <Box component="span" sx={{ display: "block", fontSize: 12, lineHeight: 1.3, color: tokens.texteDoux }}>{label}</Box>
        <Box component="span" className="value" sx={{ display: "flex", alignItems: "center", gap: 0.5, fontSize: 14.5, fontWeight: 500, lineHeight: 1.35, color: tokens.bleu600, textUnderlineOffset: "3px" }}>
          <Box component="span" sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</Box>
          {external && copyLabel && <OpenInNewRounded aria-hidden sx={{ fontSize: 14, flexShrink: 0, opacity: 0.7 }} />}
        </Box>
        {external && <Box component="span" sx={visuallyHidden}> (nouvel onglet)</Box>}
      </ButtonBase>
      {copyLabel ? (
        <IconButton
          onClick={() => { void navigator.clipboard?.writeText(value); onCopied?.(); }}
          aria-label={copied ? copiedLabel : copyLabel}
          sx={{ width: 40, height: 40, flexShrink: 0, color: copied ? tokens.vertOs : tokens.gris, "&:hover": { bgcolor: tokens.grisClair2, color: copied ? tokens.vertOs : tokens.bleuFonce }, "& svg": { fontSize: 18 }, ...focusSx }}
        >
          {copied ? <CheckRounded /> : <ContentCopyRounded />}
        </IconButton>
      ) : (
        <OpenInNewRounded aria-hidden sx={{ fontSize: 18, color: tokens.gris, mx: 1.25, flexShrink: 0 }} />
      )}
    </Box>
  );
}

/**
 * Contacter (2026-12-09, option 4 « fiche contact »): the company centred (logo, name, sector · city), up to four round
 * actions, every detail written out with a copy button, « Enregistrer dans mes contacts » (a vCard) and the social pages.
 */
export function ContactSheet({ agency, open, onClose }: { agency: Agency; open: boolean; onClose: () => void }) {
  const t = useTranslations("Contact");
  const socialsId = useId();
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const socials = networks.flatMap(({ key, icon }) => {
    const href = agency.socials[key];
    return href ? [{ key, icon, href, label: t("newTab", { label: t(key), name: agency.name }) }] : [];
  });
  const address = agency.address.replace(/, France$/, "");
  const copyProps = (key: string, label: string) => ({
    copyLabel: t("copy", { label }),
    copiedLabel: t("copied", { label }),
    copied: copied === key,
    onCopied: () => setCopied(key),
  });

  return (
    <ResponsiveSheet open={open} onClose={onClose} title={t("sheetTitle")} closeLabel={t("close")}>
      <Box sx={{ p: 2, pb: "calc(16px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 0.5, pt: 0.5 }}>
          <ContactLogo agency={agency} />
          <Typography component="p" sx={{ mt: 1, fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce, overflowWrap: "anywhere", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {agency.name}
          </Typography>
          <Typography sx={{ fontSize: 13, lineHeight: 1.4, color: tokens.texteDoux }}>
            {agency.sector} · {agency.city}
          </Typography>
          {/* Up to four: Appeler, E-mail, WhatsApp when there is one, Itinéraire; without WhatsApp the website takes its place. */}
          <Box sx={{ mt: 1.5, width: "100%", display: "grid", gridAutoFlow: "column", gridAutoColumns: "minmax(0, 1fr)", justifyItems: "center" }}>
            <RoundAction href={tel(agency.phone)} icon={<PhoneOutlined />} label={t("call")} ariaLabel={`${t("call")} ${agency.name} au ${agency.phone}`} />
            <RoundAction href={`mailto:${agency.email}`} icon={<MailOutlineRounded />} label={t("emailShort")} ariaLabel={`${t("email")} à ${agency.name}`} />
            {agency.whatsapp && <RoundAction href={`https://wa.me/${agency.whatsapp.replace(/\D/g, "")}`} external icon={<WhatsApp />} label={t("whatsapp")} ariaLabel={`${t("whatsapp")} : ${agency.name} (nouvel onglet)`} />}
            <RoundAction href={directionsUrl(agency.address)} external icon={<DirectionsOutlined />} label={t("directions")} ariaLabel={`${t("directions")} vers ${agency.name} (Google Maps, nouvel onglet)`} />
            {!agency.whatsapp && agency.website && <RoundAction href={agency.website} external icon={<LanguageOutlined />} label={t("websiteLabel")} ariaLabel={`${t("websiteLabel")} de ${agency.name} (nouvel onglet)`} />}
          </Box>
        </Box>

        <Box component="ul" aria-label={t("detailsLabel")} sx={{ listStyle: "none", m: 0, p: 0, bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}`, borderRadius: tokens.radius.major, overflow: "hidden" }}>
          <DetailRow label={t("phoneLabel")} value={agency.phone} href={tel(agency.phone)} {...copyProps("phone", t("phoneLabel").toLowerCase())} />
          <DetailRow label={t("emailLabel")} value={agency.email} href={`mailto:${agency.email}`} {...copyProps("email", t("emailLabel").toLowerCase())} />
          <DetailRow label={t("addressLabel")} value={address} href={mapsUrl(agency.address)} external {...copyProps("address", t("addressLabel").toLowerCase())} />
          {agency.website && <DetailRow label={t("websiteLabel")} value={bareSite(agency.website)} href={agency.website} external />}
        </Box>
        <Box role="status" aria-live="polite" sx={visuallyHidden}>{copied ? t("copiedStatus") : ""}</Box>

        <ButtonBase
          onClick={() => downloadVCard(agency)}
          sx={{ height: 45, gap: 1, borderRadius: tokens.radius.ui, border: `1px solid ${tokens.grisMoyen1}`, fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, "&:hover": { bgcolor: tokens.grisClair1, borderColor: tokens.bleu30 }, "& svg": { fontSize: 20 }, ...focusSx }}
        >
          <PersonAddAlt1Outlined aria-hidden />
          {t("saveContact")}
        </ButtonBase>

        {socials.length > 0 && (
          <Box component="section" aria-labelledby={socialsId}>
            <Typography id={socialsId} component="h3" sx={{ mb: 1.25, fontSize: 16, fontWeight: 600, color: tokens.bleuFonce }}>
              {t("socialsTitle")}
            </Typography>
            <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", gap: 1 }}>
              {socials.map((social) => (
                <li key={social.key}>
                  <ButtonBase
                    component="a"
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    sx={{ width: 44, height: 44, borderRadius: tokens.radius.ui, border: `1px solid ${tokens.grisMoyen1}`, color: tokens.bleuFonce, "&:hover": { bgcolor: tokens.grisClair1, borderColor: tokens.bleu30 }, "& svg": { fontSize: 21 }, ...focusSx }}
                  >
                    {social.icon}
                  </ButtonBase>
                </li>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </ResponsiveSheet>
  );
}
