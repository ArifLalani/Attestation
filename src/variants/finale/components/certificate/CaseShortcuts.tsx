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
 * Demo shortcuts (2026-11-30): the two main states, then every use case by letter.
 * Keyboard: 1 = an agency (La Boîte Immo), 2 = a group (Nestenn); A = Cas 1, B = Cas 2… in the order of the use-case list.
 * Ignored while typing in a field, or with Ctrl / Cmd / Alt held. « ? » opens the list.
 * Phones: holding the Opinion System logo (or the company tile once scrolled) for 0.6 s opens the same list as a sheet.
 */
const base = "/fr-fr/variantes/finale";
type Entry = { key: string; href: string; title: string; detail: string };
const mainStates: Entry[] = [
  { key: "1", href: `${base}/20871`, title: "Agence", detail: "La Boîte Immo" },
  { key: "2", href: `${base}/cas/10-nestenn`, title: "Groupe", detail: "Nestenn Immobilier, 252 agences" },
];
const caseList: [string, string, string][] = [
  ["1-sans-logo", "Cas 1 · Sans logo", "Les initiales à la place du logo"],
  ["2-nom-long", "Cas 2 · Nom très long", "Babychou Services Avignon"],
  ["3-entreprise-solo", "Cas 3 · Une seule personne", "Sandrine Vidal Immobilier"],
  ["4-assurance", "Cas 4 · Assurance", "Generali – Segui et Paoli"],
  ["4-auto-ecole", "Cas 4 · Auto-école", "Auto-école Dubard, 2 établissements"],
  ["5-sans-equipe", "Cas 5 · Sans équipe", "La section Équipe est masquée"],
  ["6-une-agence", "Cas 6 · Une seule agence", "« Notre agence », un seul repère"],
  ["7-sans-avis", "Cas 7 · Aucun avis, pas de photo", "1894 L’Immobilier, nouvel adhérent"],
  ["8-sans-photo", "Cas 8 · Sans photo", "Le hero « Aurore »"],
  ["9-plus-de-5", "Cas 9 · Plus de 5 agences", "19 agences, liste avec recherche"],
];
const cases: Entry[] = caseList.map(([slug, title, detail], index) => ({ key: String.fromCharCode(65 + index), href: `${base}/cas/${slug}`, title, detail }));
const all = [...mainStates, ...cases];

/**
 * 3 (2026-12-03): the same page in the other version, the normal one or the white one (no cards, the photo across the top).
 * The agency stays the agency, the group the group, a case the same case.
 */
const otherVersion = (pathname: string) => pathname.includes("/variantes/finale-blanc/")
  ? pathname.replace("/variantes/finale-blanc/", "/variantes/finale/")
  : pathname.replace("/variantes/finale/", "/variantes/finale-blanc/");
const versionEntry = (pathname: string): Entry => ({
  key: "3",
  href: otherVersion(pathname),
  title: "Version blanche",
  detail: "Le même certificat, sans cartes, sur fond blanc",
});

function Row({ entry, current, onPick }: { entry: Entry; current: boolean; onPick: () => void }) {
  return (
    <li>
      <ButtonBase onClick={onPick} aria-current={current ? "page" : undefined} sx={{ width: "100%", justifyContent: "flex-start", gap: 1.5, px: 2, py: 1.25, textAlign: "left", bgcolor: current ? tokens.bleu10 : "transparent", "&:hover": { bgcolor: current ? tokens.bleu10 : tokens.bleu5 }, "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 } }}>
        <Box component="kbd" sx={{ flexShrink: 0, width: 32, height: 32, borderRadius: "8px", display: "grid", placeItems: "center", fontFamily: "inherit", fontSize: 15, fontWeight: 700, color: tokens.bleuFonce, bgcolor: tokens.blanc, border: `1px solid ${tokens.grisMoyen1}`, boxShadow: `0 2px 0 ${tokens.grisMoyen1}` }}>{entry.key}</Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>{entry.title}</Typography>
          <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: tokens.gris }}>{entry.detail}</Typography>
        </Box>
        {current && <Check sx={{ color: tokens.bleuFonce }} />}
      </ButtonBase>
    </li>
  );
}

export function CaseShortcuts() {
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
      if (event.key === "?") { event.preventDefault(); setOpen(true); return; }
      if (event.key === "3") { event.preventDefault(); setOpen(false); router.push(otherVersion(window.location.pathname) + window.location.hash); return; }
      const entry = all.find((item) => item.key === event.key.toUpperCase());
      if (!entry) return;
      event.preventDefault();
      setOpen(false);
      router.push(entry.href);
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

  return (
    <ResponsiveSheet open={open} onClose={() => setOpen(false)} title="Démo" closeLabel="Fermer" side>
      <Box sx={{ py: 1 }}>
        <Typography component="h3" sx={{ px: 2, pt: 1, pb: 0.5, fontSize: 13, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: tokens.gris }}>États principaux</Typography>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {mainStates.map((entry) => <Row key={entry.key} entry={entry} current={pathname === entry.href} onPick={() => go(entry.href)} />)}
          <Row entry={versionEntry(pathname)} current={false} onPick={() => go(otherVersion(pathname))} />
        </Box>
        <Typography component="h3" sx={{ px: 2, pt: 2, pb: 0.5, fontSize: 13, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: tokens.gris }}>Cas d’usage</Typography>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {cases.map((entry) => <Row key={entry.key} entry={entry} current={pathname === entry.href} onPick={() => go(entry.href)} />)}
        </Box>
        <Typography sx={{ px: 2, pt: 2, pb: 1, fontSize: 12.5, color: tokens.gris }}>Sur ordinateur : appuyez sur la touche indiquée, ou « ? » pour cette liste.</Typography>
      </Box>
    </ResponsiveSheet>
  );
}
