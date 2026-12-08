"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Drawer from "@mui/material/Drawer";
import Fade from "@mui/material/Fade";
import Grow from "@mui/material/Grow";
import IconButton from "@mui/material/IconButton";
import Rating from "@mui/material/Rating";
import Snackbar from "@mui/material/Snackbar";
import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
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
import Image from "next/image";
import { LogoInitials } from "@/variants/finale-blanc/components/ui/LogoInitials";
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { opinionSystemLinks } from "@/data/opinionSystem";
import { formatCount, formatScore } from "@/lib/format";
import { isPublic, reviewsForScore, summarize, type ScoreView } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import { DefinitionsSheet } from "./DefinitionsSheet";
import { OpenStatus } from "./OpenStatus";
import { focusAskAi } from "./AskYourAi";
import { useCaseData } from "@/variants/finale-blanc/cases";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";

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

/** One of the two scores in the card; shows that view in the score card (Réputation), not the reviews list. */
function ScoreTile({ view, onDone }: { view: ScoreView; onDone: () => void }) {
  const t = useTranslations("VarianteFinale.widget");
  const tr = useTranslations("Reputation");
  const { agency, reviews, scoreCollaboratorId, setScoreView } = useCertificate();
  const summary = useMemo(() => summarize(reviewsForScore(reviews, view, scoreCollaboratorId)), [reviews, view, scoreCollaboratorId]);
  const visible = summary.average !== null && isPublic(summary.count, agency.publicThreshold);
  const controle = view === "controle";
  const count = t("count", { count: formatCount(summary.count) });
  return (
    <ButtonBase
      disabled={!visible}
      onClick={() => {
        onDone();
        setScoreView(view);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById("note")?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
      }}
      aria-label={visible ? t("scoreAria", { view: tr(`views.${view}`), score: formatScore(summary.average!), count }) : undefined}
      sx={{ flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-start", gap: 0.25, p: 1.5, borderRadius: "12px", bgcolor: controle ? "rgba(67, 182, 163, 0.12)" : tokens.bleu10, textAlign: "left", fontFamily: "inherit", "&:hover": { filter: "brightness(0.97)" }, ...focusSx }}
    >
      <Box component="span" sx={{ display: "flex", alignItems: "center", gap: 0.5, fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: controle ? "#2a8f7e" : tokens.bleu600 }}>
        <FigmaIcon name={controle ? "rv-controle" : "rv-all"} size={16} />
        {tr(`views.${view}`)}
      </Box>
      <Box component="span" sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
        <Typography component="span" sx={{ fontSize: 26, fontWeight: 700, lineHeight: 1.15, color: tokens.bleuFonce }}>{visible ? formatScore(summary.average!) : "–"}</Typography>
        <Typography component="span" sx={{ fontSize: 13, color: tokens.gris }}>/5</Typography>
      </Box>
      {visible && <Rating readOnly value={summary.average} precision={0.1} sx={{ fontSize: 15, "& .MuiRating-iconFilled": { color: controle ? tokens.vertOs : tokens.rating } }} />}
      {visible && <Typography component="span" sx={{ fontSize: 12, color: tokens.bleuFonce, textDecoration: "underline", textUnderlineOffset: "3px" }}>{count}</Typography>}
    </ButtonBase>
  );
}

const actionBoxSx = {
  flexDirection: "column",
  justifyContent: "center",
  gap: 0.5,
  minHeight: 76,
  px: 0.5,
  py: 1.25,
  borderRadius: "12px",
  border: `1px solid ${tokens.grisMoyen1}`,
  fontFamily: "inherit",
  fontSize: 12.5,
  fontWeight: 600,
  lineHeight: 1.2,
  textAlign: "center",
  color: tokens.bleuFonce,
  "& .MuiSvgIcon-root": { fontSize: 22 },
  "&:hover": { bgcolor: tokens.grisClair1, borderColor: "#c9d7e0" },
  ...focusSx,
} as const;

/** A box button (Déposer un avis, Partager…): icon over a short label; a link (new tab) when given an href. */
function ActionBox({ icon, label, onClick, href, onLinkClick }: { icon: React.ReactNode; label: string; onClick?: () => void; href?: string; onLinkClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void }) {
  return href ? (
    <ButtonBase component="a" href={href} target="_blank" rel="noopener noreferrer" onClick={onLinkClick} sx={actionBoxSx}>
      {icon}
      {label}
    </ButtonBase>
  ) : (
    <ButtonBase onClick={onClick} sx={actionBoxSx}>
      {icon}
      {label}
    </ButtonBase>
  );
}

/**
 * The card (phone bottom sheet / desktop unfolded box): the agency, both scores, the open status (→ the hours),
 * six box buttons, and Contacter l'agence pinned at the foot.
 */
function CardContent({ onDone, titleId, onLearnMore }: { onDone: () => void; titleId: string; onLearnMore: () => void }) {
  const t = useTranslations("VarianteFinale.widget");
  const th = useTranslations("VarianteFinale.hero");
  const tb = useTranslations("Business");
  const { useCase } = useCaseData();
  const ta = useTranslations("Actions");
  const { agency, reviews, setPanel } = useCertificate();
  const { share, snackbar } = useShare();

  const showHours = () => {
    onDone();
    setPanel("hours");
  };

  return (
    <>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", p: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.25 }}>
          <Box sx={{ position: "relative", width: 44, height: 44, flexShrink: 0, borderRadius: "10px", overflow: "hidden", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.blanc }}>
            {agency.logo ? <Image src={agency.logo} alt="" fill sizes="44px" style={{ objectFit: "contain", padding: 4 }} /> : <LogoInitials name={agency.name} fontSize={16} />}
          </Box>
          {/* As tall as the logo: a one-line name stays centred on it, a longer one starts level with its top. */}
          <Box sx={{ minWidth: 0, flex: 1, minHeight: 44, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <Typography id={titleId} component="h2" sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.25, color: tokens.bleuFonce }}>{agency.name}</Typography>
            <Typography sx={{ fontSize: 12.5, color: "#5d7387" }}>{useCase?.group ? agency.sector : th("sector", { sector: agency.sector, city: agency.city })}</Typography>
          </Box>
          <IconButton onClick={onDone} aria-label={t("close")} sx={{ width: 40, height: 40, bgcolor: tokens.grisClair2, color: tokens.bleuFonce, "&:hover": { bgcolor: tokens.grisMoyen1 } }}>
            <CloseRounded />
          </IconButton>
        </Box>

        {reviews.length > 0 ? (
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
            <ScoreTile view="global" onDone={onDone} />
            <ScoreTile view="controle" onDone={onDone} />
          </Box>
        ) : (
          // Case 3: no reviews yet, one tile instead of the two scores.
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, p: 1.5, borderRadius: "12px", bgcolor: "rgba(67, 182, 163, 0.12)" }}>
            <Box sx={{ position: "relative", width: 40, height: 40, flexShrink: 0 }}>
              <Image src="/figma/quality-badge.png" alt="" fill sizes="40px" unoptimized style={{ objectFit: "contain" }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 14, fontWeight: 700, color: tokens.bleuFonce }}>Nouvel adhérent · premiers avis à venir</Typography>
              <Typography sx={{ fontSize: 12.5, color: "#2a8f7e" }}>Membre Opinion System depuis {agency.memberSince}</Typography>
            </Box>
          </Box>
        )}

        {/* Comprendre les avis: opens the definitions sheet (on phones, on the list of all of them). */}
        <ButtonBase
          onClick={() => {
            onDone();
            onLearnMore();
          }}
          aria-haspopup="dialog"
          sx={{ width: "100%", justifyContent: "flex-start", gap: 1.25, px: 1.5, py: 1.25, borderRadius: "12px", bgcolor: tokens.bleu5, border: `1px solid ${tokens.bleu20}`, fontFamily: "inherit", "&:hover": { bgcolor: tokens.bleu10 }, ...focusSx }}
        >
          <InfoOutlined sx={{ fontSize: 20, color: tokens.bleu600 }} />
          <Box component="span" sx={{ flex: 1, textAlign: "left", fontSize: 14, fontWeight: 500, color: tokens.bleuFonce, whiteSpace: "nowrap" }}>{t("learnTitle")}</Box>
          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", fontSize: 14, fontWeight: 600, color: tokens.bleu600 }}>
            {t("learnMore")}
            <Chevron color="inherit" />
          </Box>
        </ButtonBase>

        {/* A group (2026-11-30): its page has no hours of its own (each agency shows its own), so no hours here. */}
        {!useCase?.group && (
        <ButtonBase
          onClick={showHours}
          aria-label={t("hoursAria")}
          sx={{ width: "100%", justifyContent: "space-between", gap: 1, px: 1.5, py: 1.25, borderRadius: "12px", border: `1px solid ${tokens.grisMoyen1}`, fontFamily: "inherit", "&:hover": { bgcolor: tokens.grisClair1 }, ...focusSx }}
        >
          <OpenStatus hours={agency.hours} />
          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", fontSize: 14, fontWeight: 600, color: tokens.bleu600 }}>
            {t("hours")}
            <Chevron color="inherit" />
          </Box>
        </ButtonBase>
        )}

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 1 }}>
          <ActionBox icon={<RateReviewOutlined />} label={ta("leaveReview")} onClick={() => { onDone(); setPanel("reviewRequest"); }} />
          {/* The same share icon as the hero (Figma). */}
          <ActionBox icon={<FigmaIcon name="share" />} label={t("share")} onClick={share} />
          <ActionBox
            icon={<DirectionsOutlined />}
            label={tb("directions")}
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(agency.address)}`}
            onLinkClick={(event) => event.currentTarget.setAttribute("href", directionsUrl(agency.address))}
          />
          <ActionBox icon={<LanguageOutlined />} label={tb("website")} href={agency.website} />
          {/* No assistant of our own: scrolls to the « Demandez à votre IA » bar in Réputation and puts the cursor in its field (2026-12-08). */}
          <ActionBox icon={<AutoAwesome sx={{ color: tokens.vertOs }} />} label={ta("askAi")} onClick={() => { onDone(); focusAskAi(); }} />
          <ActionBox icon={<StorefrontOutlined />} label={ta("signup")} href={opinionSystemLinks.signup} />
        </Box>
      </Box>

      {/* Contacter l'agence stays at the foot, near the thumb and the button. */}
      <Box sx={{ flexShrink: 0, px: 2, pt: 1.25, pb: { xs: "calc(16px + env(safe-area-inset-bottom))", md: 2 }, borderTop: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.blanc }}>
        <CtaButton icon={null} onClick={() => { onDone(); setPanel("contact"); }} aria-haspopup="dialog" sx={{ minHeight: 48, fontSize: 15 }}>
          {t("contact")}
        </CtaButton>
      </Box>
      {snackbar}
    </>
  );
}

/**
 * The agency card (scores, hours, every action) as a sheet: the floating button's sheet on phones, a side sheet on desktop.
 * The floating button opens it on phones; the company name in the business card opens it everywhere.
 */
export function AgencySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  const titleId = useId();
  const [learnOpen, setLearnOpen] = useState(false);
  const content = <CardContent onDone={onClose} titleId={titleId} onLearnMore={() => setLearnOpen(true)} />;
  return (
    <>
      {desktop ? (
        <Drawer
          anchor="right"
          open={open}
          onClose={onClose}
          slotProps={{
            backdrop: { sx: { bgcolor: "rgba(4, 27, 68, 0.18)" } },
            paper: { role: "dialog", "aria-labelledby": titleId, sx: { width: 440, maxWidth: "100vw", boxShadow: "-12px 0 40px rgba(4, 27, 68, 0.16)", overflow: "hidden", display: "flex", flexDirection: "column" } },
          }}
        >
          {content}
        </Drawer>
      ) : (
        <SwipeableDrawer
          anchor="bottom"
          open={open}
          onClose={onClose}
          onOpen={() => {}}
          disableSwipeToOpen
          slotProps={{
            backdrop: { sx: { bgcolor: "rgba(4, 27, 68, 0.4)" } },
            paper: { role: "dialog", "aria-modal": true, "aria-labelledby": titleId, sx: { maxWidth: 640, mx: "auto", maxHeight: "88dvh", borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: "hidden", display: "flex", flexDirection: "column" } },
          }}
        >
          <Box sx={{ pt: 1, display: "flex", justifyContent: "center", flexShrink: 0 }}>
            <Box sx={{ width: 40, height: 5, borderRadius: 2.5, bgcolor: tokens.grisMoyen1 }} />
          </Box>
          {content}
        </SwipeableDrawer>
      )}
      <DefinitionsSheet open={learnOpen} onClose={() => setLearnOpen(false)} initial="global" startOnList />
    </>
  );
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
 * Partager, Site web, Demander à l'IA, and « Contacter l'entreprise » as the yellow button at its foot. The same on phones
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
            <MenuRow icon={<RateReviewOutlined />} label={ta("leaveReview")} onClick={() => act(() => setPanel("reviewRequest"))} />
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
            {/* No assistant of our own: scrolls to the « Demandez à votre IA » bar in Réputation and puts the cursor in its field (2026-12-08). */}
            <MenuRow icon={<AutoAwesome sx={{ color: tokens.vertOs }} />} label={ta("askAi")} onClick={() => act(focusAskAi)} />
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
      {snackbar}
    </>
  );
}

/** The floating « ••• » button and its menu of the main actions. */
export function ActionWidget() {
  return <FabMenu />;
}
