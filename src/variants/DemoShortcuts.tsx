"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import Check from "@mui/icons-material/Check";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { tokens } from "@/theme/theme";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";

/**
 * Demo shortcuts (2026-12-04), shared by the two versions of the page.
 *
 * Versions — the number keys:
 *   1 = Version Hero   (/variantes/finale since 2026-12-07, the link sent to everyone; old /finale-blanc links redirect there: the wide photo hero, white page without cards)
 *   2 = Version Cartes (/variantes/finale-cartes: the original layout, each section in its card)
 * Switching version keeps the case and the section being looked at.
 *
 * Use cases — the home row, in the current version:
 *   A = Groupe · S = Sans photo, sans logo, nom long · D = Une seule personne · F = Assurance · G = Auto-école · H = Aucun avis
 * Pressing the current version's number, or the current case's letter, again goes back to the reference agency (La Boîte Immo).
 *
 * « ? » opens the legend; on phones, holding the Opinion System logo (or the company tile once scrolled) for 0.6 s.
 * Ignored while typing in a field, or with Ctrl / Cmd / Alt held.
 */
type Version = { key: string; segment: string; title: string; detail: string };
const versions: Version[] = [
  { key: "1", segment: "finale", title: "Version Hero", detail: "Grande photo en haut, sans cartes" },
  { key: "2", segment: "finale-cartes", title: "Version Cartes", detail: "Chaque section dans sa carte" },
];

type Case = { key: string; slug: string; title: string; detail: string };
const reference = { slug: "20871", title: "Agence de référence", detail: "La Boîte Immo" };
const cases: Case[] = [
  { key: "A", slug: "10-nestenn", title: "Groupe", detail: "Nestenn Immobilier, 252 agences" },
  { key: "S", slug: "2-nom-long", title: "Sans photo, sans logo, nom long", detail: "Babychou Services Avignon" },
  { key: "D", slug: "3-entreprise-solo", title: "Une seule personne", detail: "Sandrine Vidal Immobilier" },
  { key: "F", slug: "4-assurance", title: "Assurance", detail: "Generali – Segui et Paoli" },
  { key: "G", slug: "4-auto-ecole", title: "Auto-école", detail: "Auto-école Dubard, 2 établissements" },
  { key: "H", slug: "7-sans-avis", title: "Aucun avis", detail: "1894 L’Immobilier, nouvel adhérent" },
];

const root = "/fr-fr/variantes/";
const currentVersion = (pathname: string) => versions.find((version) => pathname.startsWith(`${root}${version.segment}/`)) ?? versions[1];
/** The case on screen: its slug, or the group for one of the group's agencies. */
const currentCase = (pathname: string) => {
  const slug = pathname.match(/\/cas\/([^/]+)/)?.[1];
  if (!slug) return undefined;
  return cases.find((item) => item.slug === slug) ?? (slug.startsWith("10-nestenn-") ? cases[0] : undefined);
};
const versionHref = (pathname: string, version: Version) => pathname.replace(`${root}${currentVersion(pathname).segment}/`, `${root}${version.segment}/`);
const caseHref = (pathname: string, item?: Case) => `${root}${currentVersion(pathname).segment}/${item ? `cas/${item.slug}` : reference.slug}`;

function Key({ children }: { children: string }) {
  return (
    <Box component="kbd" sx={{ flexShrink: 0, width: 32, height: 32, borderRadius: "8px", display: "grid", placeItems: "center", fontFamily: "inherit", fontSize: 15, fontWeight: 700, color: tokens.bleuFonce, bgcolor: tokens.blanc, border: `1px solid ${tokens.grisMoyen1}`, boxShadow: `0 2px 0 ${tokens.grisMoyen1}` }}>{children}</Box>
  );
}

function Row({ shortcut, title, detail, current, onPick }: { shortcut?: string; title: string; detail: string; current: boolean; onPick: () => void }) {
  return (
    <li>
      <ButtonBase onClick={onPick} aria-current={current ? "page" : undefined} sx={{ width: "100%", justifyContent: "flex-start", gap: 1.5, px: 2, py: 1.25, textAlign: "left", bgcolor: current ? tokens.bleu10 : "transparent", "&:hover": { bgcolor: current ? tokens.bleu10 : tokens.bleu5 }, "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 } }}>
        {shortcut ? <Key>{shortcut}</Key> : <Box aria-hidden sx={{ width: 32, flexShrink: 0 }} />}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>{title}</Typography>
          <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: tokens.gris }}>{detail}</Typography>
        </Box>
        {current && <Check sx={{ color: tokens.bleuFonce }} />}
      </ButtonBase>
    </li>
  );
}

const headingSx = { px: 2, pb: 0.5, fontSize: 13, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: tokens.gris } as const;

export function DemoShortcuts() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const path = window.location.pathname;
      if (event.key === "?") { event.preventDefault(); setOpen(true); return; }
      const version = versions.find((item) => item.key === event.key);
      if (version) {
        event.preventDefault();
        setOpen(false);
        // The version already shown: back to its reference agency (La Boîte Immo, top of the page).
        if (version === currentVersion(path)) router.push(caseHref(path));
        else router.push(versionHref(path, version) + window.location.hash);
        return;
      }
      const item = cases.find((entry) => entry.key === event.key.toUpperCase());
      if (!item) return;
      event.preventDefault();
      setOpen(false);
      router.push(caseHref(path, currentCase(path) === item ? undefined : item));
    };
    // The hold: 0.6 s on a marked element without moving; the tap that ends it does not follow the link.
    let timer = 0;
    let held = false;
    let start = { x: 0, y: 0 };
    const cancel = () => window.clearTimeout(timer);
    const onDown = (event: PointerEvent) => {
      if (!(event.target as HTMLElement | null)?.closest("[data-demo-hold]")) return;
      held = false;
      start = { x: event.clientX, y: event.clientY };
      cancel();
      timer = window.setTimeout(() => {
        held = true;
        navigator.vibrate?.(15);
        setOpen(true);
      }, 600);
    };
    const onMove = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) cancel();
    };
    const onClick = (event: MouseEvent) => {
      if (!held || !(event.target as HTMLElement | null)?.closest("[data-demo-hold]")) return;
      held = false;
      event.preventDefault();
      event.stopPropagation();
    };
    const onMenu = (event: Event) => {
      if ((event.target as HTMLElement | null)?.closest("[data-demo-hold]")) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", cancel);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("click", onClick, true);
    window.addEventListener("contextmenu", onMenu);
    return () => {
      cancel();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", cancel);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("contextmenu", onMenu);
    };
  }, [router]);

  const version = currentVersion(pathname);
  const shown = currentCase(pathname);
  const onReference = !pathname.includes("/cas/");

  return (
    <ResponsiveSheet open={open} onClose={() => setOpen(false)} title="Démo" closeLabel="Fermer" side>
      <Box sx={{ py: 1 }}>
        <Typography component="h3" sx={{ ...headingSx, pt: 1 }}>Version</Typography>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {versions.map((item) => (
            <Row key={item.key} shortcut={item.key} title={item.title} detail={item.detail} current={item === version} onPick={() => go(versionHref(pathname, item))} />
          ))}
        </Box>
        <Typography component="h3" sx={{ ...headingSx, pt: 2 }}>Cas d’usage</Typography>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          <Row title={reference.title} detail={reference.detail} current={onReference} onPick={() => go(caseHref(pathname))} />
          {cases.map((item) => (
            <Row key={item.key} shortcut={item.key} title={item.title} detail={item.detail} current={item === shown} onPick={() => go(caseHref(pathname, item))} />
          ))}
        </Box>
        <Typography sx={{ px: 2, pt: 2, pb: 1, fontSize: 12.5, color: tokens.gris }}>Sur ordinateur : appuyez sur la touche indiquée, ou « ? » pour cette liste ; appuyer à nouveau sur la version ou le cas affiché ramène à l’agence de référence. Sur téléphone : gardez le doigt sur le logo Opinion System.</Typography>
      </Box>
    </ResponsiveSheet>
  );
}
