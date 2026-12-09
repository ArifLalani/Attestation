"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Fade from "@mui/material/Fade";
import Grow from "@mui/material/Grow";
import Snackbar from "@mui/material/Snackbar";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import DirectionsOutlined from "@mui/icons-material/DirectionsOutlined";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import LanguageOutlined from "@mui/icons-material/LanguageOutlined";
import RateReviewOutlined from "@mui/icons-material/RateReviewOutlined";
import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { tokens } from "@/theme/theme";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import { opinionSystemLinks } from "@/data/opinionSystem";
import { DefinitionsSheet } from "./DefinitionsSheet";
import { OpenStatus } from "./OpenStatus";
import { useCaseData } from "@/variants/finale-blanc/cases";

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;

function directionsUrl(address: string) {
  const destination = encodeURIComponent(address);
  const apple = typeof navigator !== "undefined" && /iPhone|iPad|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;
  return apple ? `https://maps.apple.com/?daddr=${destination}` : `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

/** Shown from the first scroll down; hidden again back at the very top of the page. */
function useAfterFirstScroll() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => setShown(window.scrollY > 16);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return shown;
}

/** Native share sheet on phones, otherwise the link is copied. */
function useShare() {
  const tb = useTranslations("Business");
  const { agency } = useCertificate();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const data = { title: agency.name, text: tb("shareText", { name: agency.name }), url: window.location.href };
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
  const snackbar = <Snackbar open={copied} autoHideDuration={2500} onClose={() => setCopied(false)} message={tb("linkCopied")} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />;
  return { share, snackbar };
}

const noSubscribe = () => () => {};
const isAppleDevice = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;

const menuRowSx = {
  width: "100%", justifyContent: "flex-start", gap: 1.75, px: 2.25, py: 1.5, textAlign: "left", fontFamily: "inherit", color: tokens.bleuFonce,
  borderBottom: `1px solid ${tokens.grisClair2}`, "& > .MuiSvgIcon-root:first-of-type": { fontSize: 22 },
  "&:hover": { bgcolor: tokens.grisClair1 }, "&.Mui-focusVisible": { bgcolor: tokens.grisClair1, outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 },
} as const;

/** A line of the menu: an icon, the label (and a grey detail under it), a chevron. A link (new tab) when given an href. */
function MenuRow({ icon, label, detail, onClick, href, onLinkClick }: { icon: React.ReactNode; label: string; detail?: React.ReactNode; onClick?: () => void; href?: string; onLinkClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void }) {
  const inner = (
    <>
      {icon}
      <Box component="span" sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", lineHeight: 1.3 }}>
        <Box component="span" sx={{ fontSize: 15, fontWeight: 600 }}>{label}</Box>
        {detail && <Box component="span" sx={{ fontSize: 12.5, color: tokens.gris, "& [role=status]": { fontSize: 12.5, lineHeight: 1.3, color: tokens.gris } }}>{detail}</Box>}
      </Box>
      <ChevronRightRounded aria-hidden sx={{ fontSize: 20, color: tokens.gris }} />
    </>
  );
  return href ? (
    <ButtonBase role="menuitem" component="a" href={href} target="_blank" rel="noopener noreferrer" onClick={onLinkClick} sx={menuRowSx}>{inner}</ButtonBase>
  ) : (
    <ButtonBase role="menuitem" onClick={onClick} sx={menuRowSx}>{inner}</ButtonBase>
  );
}

/**
 * 2026-12-03 (option B): the floating button. A plain round navy button with « ••• », bottom right, from the first scroll.
 * It opens a menu card above it with the page's main actions: Déposer un avis, Horaires (with the open status), Itinéraire,
 * Partager, Site web, Demander à l'IA, Comprendre les avis, Inscrire mon entreprise (2026-12-09), and « Contacter l'entreprise »
 * as the yellow button at its foot. The same on phones
 * (the card across the width) and desktop (340 px on the right). A dim layer behind; a tap outside, Échap or scrolling closes it.
 */
function FabMenu() {
  const t = useTranslations("VarianteFinale.widget");
  const tb = useTranslations("Business");
  const ta = useTranslations("Actions");
  const { agency, setPanel } = useCertificate();
  const { useCase } = useCaseData();
  const { share, snackbar } = useShare();
  const shown = useAfterFirstScroll();
  const [expanded, setOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const open = shown && expanded;
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  // Apple devices open Plans, the others Google Maps.
  const apple = useSyncExternalStore(noSubscribe, isAppleDevice, () => false);

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  };
  const act = (action: () => void) => {
    close(false);
    action();
  };

  useEffect(() => {
    if (!open) return;
    openedAt.current = window.scrollY;
    menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const onScroll = () => {
      if (Math.abs(window.scrollY - openedAt.current) > 48) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const website = agency.website ? agency.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") : undefined;

  return (
    <>
      {/* The dim layer: a tap on it closes the menu. */}
      <Fade in={open}>
        <Box aria-hidden onClick={() => close()} sx={{ position: "fixed", inset: 0, bgcolor: "rgba(4, 27, 68, 0.38)", zIndex: (theme) => theme.zIndex.speedDial - 1 }} />
      </Fade>
      <Box sx={{ position: "fixed", zIndex: (theme) => theme.zIndex.speedDial, right: { xs: 16, md: 24 }, bottom: { xs: "calc(16px + env(safe-area-inset-bottom))", md: 24 }, left: { xs: 16, md: "auto" }, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1.5, pointerEvents: "none" }}>
        <Grow in={open} style={{ transformOrigin: "bottom right" }} unmountOnExit>
          <Box
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label="Actions"
            sx={{ pointerEvents: "auto", width: { xs: "100%", md: 340 }, maxHeight: "calc(100dvh - 120px)", overflowY: "auto", bgcolor: tokens.blanc, borderRadius: "18px", boxShadow: "0 10px 32px rgba(4, 27, 68, 0.28)", pt: 0.75, pb: 1.5 }}
          >
            <MenuRow icon={<RateReviewOutlined />} label={ta("requestSurvey")} onClick={() => act(() => setPanel("reviewRequest"))} />
            {/* A group's page has no hours of its own (each agency shows its own). */}
            {!useCase?.group && <MenuRow icon={<ScheduleOutlined />} label={t("hours")} detail={<OpenStatus hours={agency.hours} split />} onClick={() => act(() => setPanel("hours"))} />}
            <MenuRow
              icon={<DirectionsOutlined />}
              label={tb("directions")}
              detail={apple ? "Plans" : "Google Maps"}
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(agency.address)}`}
              onLinkClick={(event) => {
                event.currentTarget.setAttribute("href", directionsUrl(agency.address));
                close(false);
              }}
            />
            <MenuRow icon={<Box component="span" sx={{ width: 22, display: "grid", placeItems: "center", flexShrink: 0 }}><FigmaIcon name="share" size={22} /></Box>} label={t("share")} onClick={() => act(share)} />
            {website && <MenuRow icon={<LanguageOutlined />} label={tb("website")} detail={website} href={agency.website} onLinkClick={() => close(false)} />}
            {/* 2026-12-09: opens the Assistant IA sheet. */}
            <MenuRow icon={<AutoAwesome sx={{ color: tokens.vertOs }} />} label={ta("askAi")} onClick={() => act(() => setPanel("assistant"))} />
            {/* 2026-12-09: from the removed agency card: the definitions (on their list) and the sign-up page for companies. */}
            <MenuRow icon={<InfoOutlined />} label={t("learnTitle")} onClick={() => act(() => setLearnOpen(true))} />
            <MenuRow icon={<StorefrontOutlined />} label={ta("signup")} detail="opinionsystem.fr" href={opinionSystemLinks.signup} onLinkClick={() => close(false)} />
            <Box sx={{ px: 1.75, pt: 1.5 }}>
              <CtaButton icon={null} startIcon={<ChatBubbleOutlineRounded />} onClick={() => act(() => setPanel("contact"))} aria-haspopup="dialog" sx={{ minHeight: 48, fontSize: 15 }}>
                {t("contact")}
              </CtaButton>
            </Box>
          </Box>
        </Grow>
        <Grow in={shown} style={{ transformOrigin: "bottom right" }}>
          <ButtonBase
            ref={buttonRef}
            onClick={() => (open ? close() : setOpen(true))}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            aria-label={open ? "Fermer le menu des actions" : "Ouvrir le menu des actions"}
            sx={{ pointerEvents: "auto", width: 56, height: 56, borderRadius: "50%", bgcolor: tokens.bleuFonce, color: tokens.blanc, boxShadow: "0 6px 18px rgba(4, 27, 68, 0.35)", "&:hover": { bgcolor: "#0b2a5e" }, "& svg": { fontSize: 28 }, ...focusSx }}
          >
            {open ? <CloseRounded /> : <MoreHorizRounded />}
          </ButtonBase>
        </Grow>
      </Box>
      <DefinitionsSheet open={learnOpen} onClose={() => setLearnOpen(false)} initial="global" startOnList />
      {snackbar}
    </>
  );
}

/** The floating « ••• » button and its menu of the main actions. */
export function ActionWidget() {
  return <FabMenu />;
}
