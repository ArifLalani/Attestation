"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import CloseRounded from "@mui/icons-material/CloseRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import { useEffect, useRef, useState } from "react";
import { tokens } from "@/theme/theme";
import { SortSheet } from "@/variants/finale/components/certificate/SortSheet";
import { FigmaIcon } from "@/variants/finale/components/ui/FigmaIcon";

/**
 * Searching a list of people or agencies (2026-11-30): the same bar as the reviews' search, with only the sort in it
 * (no Filtres), the count in a chip under it, and both stuck under the header while the list scrolls.
 */
export type ListSort = "az" | "za" | "best" | "worst";

export const listSortLabels: Record<ListSort, string> = {
  az: "A → Z",
  za: "Z → A",
  best: "Meilleures notes",
  worst: "Moins bonnes notes",
};

const sortGroups = [
  { title: "Nom", options: (["az", "za"] as const).map((value) => ({ value, label: listSortLabels[value] })) },
  { title: "Note", options: (["best", "worst"] as const).map((value) => ({ value, label: value === "best" ? "Meilleures notes d’abord" : "Moins bonnes notes d’abord" })) },
];

/** Sorts a list by name (A → Z, Z → A) or by score (no score last). `pinned` items (the head office) stay first in a name sort. */
export function sortList<T>(items: T[], sort: ListSort, name: (item: T) => string, score: (item: T) => number | null, pinned?: (item: T) => boolean): T[] {
  const byName = (a: T, b: T) => name(a).localeCompare(name(b), "fr");
  return items.slice().sort((a, b) => {
    if (sort === "az" || sort === "za") {
      if (pinned) {
        const pa = pinned(a), pb = pinned(b);
        if (pa !== pb) return pa ? -1 : 1;
      }
      return (sort === "az" ? 1 : -1) * byName(a, b);
    }
    const sa = score(a), sb = score(b);
    if (sa === null || sb === null) return sa === sb ? byName(a, b) : sa === null ? 1 : -1;
    return (sort === "best" ? sb - sa : sa - sb) || byName(a, b);
  });
}

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;

/** The sort inside the bar, like the reviews' one: icon only on phones, with its word on wider screens. */
const inBarButtonSx = {
  height: 36,
  minWidth: 36,
  gap: 0.75,
  px: { xs: 0, sm: 1.25 },
  justifyContent: "center",
  borderRadius: "6px",
  color: tokens.bleuFonce,
  fontFamily: "inherit",
  fontSize: 14,
  fontWeight: 600,
  whiteSpace: "nowrap",
  flexShrink: 0,
  "&:hover": { bgcolor: tokens.bleu10 },
  ...focusSx,
} as const;

/** The search with the sort, drawn like the reviews' search bar. */
export function ListSearchBar({ value, onChange, placeholder, label, controls, sort, onSort, compact = false }: {
  /** The sort as an icon only (the « Tous les … » sheets), with a red dot once it is not A → Z (2026-11-30), like Filtres. */
  compact?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  /** The id of the list it searches. */
  controls: string;
  /** Left out: a search only (the sections, always in Meilleures notes order). */
  sort?: ListSort;
  onSort?: (sort: ListSort) => void;
}) {
  const [sortOpen, setSortOpen] = useState(false);
  // A dot once a sort has been chosen in the sheet (2026-11-30), whichever it is.
  const [picked, setPicked] = useState(false);
  return (
    <>
      <Box role="search" sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 44, pl: 1.75, pr: 0.5, borderRadius: "8px", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.grisClair1, color: tokens.gris, transition: "border-color 150ms ease", "&:focus-within": { borderColor: tokens.bleuFonce, bgcolor: tokens.blanc }, "& > svg": { fontSize: 20, flexShrink: 0 } }}>
        <SearchRounded aria-hidden />
        <InputBase
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Escape" && value) { event.preventDefault(); onChange(""); } }}
          placeholder={placeholder}
          inputProps={{ "aria-label": label, "aria-controls": controls, enterKeyHint: "search" }}
          sx={{ flex: 1, minWidth: 0, fontSize: 16, color: tokens.bleuFonce, "& input": { textOverflow: "ellipsis" }, "& input::-webkit-search-cancel-button": { display: "none" }, "& input::placeholder": { opacity: 1, color: tokens.gris } }}
        />
        {value && (
          <IconButton size="small" onClick={() => onChange("")} aria-label="Effacer la recherche" sx={{ color: "inherit" }}>
            <CloseRounded fontSize="small" />
          </IconButton>
        )}
        {sort && onSort && <>
        <Box component="span" aria-hidden sx={{ width: "1px", height: 22, bgcolor: tokens.grisMoyen1, flexShrink: 0 }} />
        <ButtonBase onClick={() => setSortOpen(true)} aria-haspopup="dialog" aria-label={`Trier : ${listSortLabels[sort]}`} sx={compact ? { ...inBarButtonSx, px: 0, position: "relative" } : inBarButtonSx}>
          <FigmaIcon name="sort-ascending" />
          {compact && picked && <Box component="span" aria-hidden sx={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, borderRadius: "50%", bgcolor: tokens.errorMain, boxShadow: `0 0 0 2px ${tokens.grisClair1}` }} />}
          <Box component="span" sx={{ display: compact ? "none" : { xs: "none", sm: "inline" } }}>{listSortLabels[sort]}</Box>
        </ButtonBase>
        </>}
      </Box>
      {sort && onSort && <SortSheet<ListSort> side open={sortOpen} onClose={() => setSortOpen(false)} value={sort} onChange={(next) => { setPicked(true); onSort(next); }} groups={sortGroups} />}
    </>
  );
}

/** The current sort as a chip (« ⇅ A → Z »); a tap opens Trier par. */
export function ListSortChip({ sort, onSort }: { sort: ListSort; onSort: (sort: ListSort) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonBase onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Trier : ${listSortLabels[sort]}`} sx={sortChipSx}>
        <FigmaIcon name="sort-ascending" size={16} />
        {listSortLabels[sort]}
      </ButtonBase>
      <SortSheet<ListSort> side open={open} onClose={() => setOpen(false)} value={sort} onChange={onSort} groups={sortGroups} />
    </>
  );
}

export const sortChipSx = { flexShrink: 0, gap: 0.5, height: 28, px: 1, borderRadius: "6px", border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.blanc, fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, whiteSpace: "nowrap", "&:hover": { bgcolor: tokens.bleu10 }, ...focusSx } as const;

/** A line of chips that scrolls sideways (no scrollbar) when it is wider than the sheet. */
export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, overflowX: "auto", overscrollBehaviorX: "contain", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" }, mx: -2, px: 2, py: "3px", my: "-3px", "& > *": { flexShrink: 0 } }}>
      {children}
    </Box>
  );
}

/** « 12 agences », like « 70 000 avis » under the reviews' search; it says so to screen readers when the search changes it. */
export function CountChip({ children, onClick, label }: { children: React.ReactNode; /** In a section (2026-11-30): opens the sheet with the whole list. */ onClick?: () => void; label?: string }) {
  if (onClick) {
    return (
      <ButtonBase onClick={onClick} aria-haspopup="dialog" aria-label={label} sx={{ alignSelf: "flex-start", height: 28, px: 1.25, borderRadius: "6px", bgcolor: tokens.bleu10, fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", "&:hover": { bgcolor: tokens.bleu20 }, ...focusSx }}>
        <span aria-live="polite">{children}</span>
      </ButtonBase>
    );
  }
  return (
    <Box component="span" aria-live="polite" sx={{ display: "inline-flex", alignItems: "center", alignSelf: "flex-start", height: 28, px: 1.25, borderRadius: "6px", bgcolor: tokens.bleu10, fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
      {children}
    </Box>
  );
}

const stuckShadow = "0px 6px 16px 0px rgba(4, 27, 68, 0.10)";

/**
 * The search and the count, stuck under the header while the list scrolls by, like the reviews' search: once stuck its white
 * spreads across the screen with a shadow under it; reading down slides it up under the tabs, the smallest scroll up brings it back.
 * It lets go at the end of its section. Written as data attributes during the scroll, so nothing redraws.
 */
export function StickyListTop({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const line = ref.current;
    if (!line) return;
    const measure = () => {
      line.style.setProperty("--list-band-left", `${-line.getBoundingClientRect().left}px`);
      line.style.setProperty("--list-band-width", `${document.documentElement.clientWidth}px`);
      line.style.setProperty("--list-shift", `${line.offsetHeight + 20}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(line);
    observer.observe(document.documentElement);
    measure();
    let frame = 0;
    let lastY = window.scrollY;
    let travel = 0;
    let hidden = false;
    const set = (key: string, on: boolean) => {
      const value = on ? "on" : "off";
      if (line.dataset[key] !== value) line.dataset[key] = value;
    };
    const update = () => {
      frame = 0;
      const headerBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? tokens.headerHeight;
      const stuck = Math.abs(line.getBoundingClientRect().top - headerBottom) <= 2;
      set("band", stuck);
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (!stuck || line.contains(document.activeElement)) hidden = false;
      else if (travel > 24) hidden = true;
      else if (travel < -6) hidden = false;
      set("hide", hidden);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <Box
      ref={ref}
      sx={{
        position: "sticky",
        top: "var(--certificate-header-height, 104px)",
        zIndex: 3,
        px: 0,
        py: 1,
        bgcolor: tokens.blanc,
        display: "flex",
        flexDirection: "column",
        gap: 1,
        "&::before": {
          content: "\"\"",
          position: "absolute",
          top: -1,
          bottom: -1,
          left: "var(--list-band-left, 0px)",
          width: "var(--list-band-width, 100%)",
          zIndex: -1,
          bgcolor: tokens.blanc,
          pointerEvents: "none",
          opacity: 0,
          transition: "opacity 120ms ease, transform 220ms cubic-bezier(0.2, 0, 0, 1)",
        },
        '&[data-band="on"]::before': { opacity: 1, boxShadow: stuckShadow },
        "& > *": { transition: "transform 220ms cubic-bezier(0.2, 0, 0, 1)" },
        '&[data-hide="on"]': { bgcolor: "transparent", pointerEvents: "none", "& > *, &::before": { transform: "translateY(calc(-1 * var(--list-shift, 120px)))" } },
        "@media (prefers-reduced-motion: reduce)": { "& > *, &::before": { transition: "none" } },
      }}
    >
      {children}
    </Box>
  );
}

/** A continuous list (2026-11-30, the « Tous les … » sheets): 20 at a time, the next 20 as the end comes into view. */
export const STEP = 20;

/** Shows `count` items; a new search, sort or filter (`resetKey`) starts again at 20. */
export function useContinuousCount(resetKey: unknown) {
  const [state, setState] = useState({ key: resetKey, count: STEP });
  if (state.key !== resetKey) setState({ key: resetKey, count: STEP });
  const count = state.key === resetKey ? state.count : STEP;
  return [count, () => setState((was) => ({ ...was, count: was.count + STEP }))] as const;
}

/** At the end of the shown items: loads the next ones when it comes into view (a button too, for keyboards). */
export function LoadMore({ onMore, shown, total, noun, allLabel }: { onMore: () => void; shown: number; total: number; noun: string; /** e.g. « Toutes les agences sont affichées ». */ allLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const more = shown < total;
  useEffect(() => {
    const sentinel = ref.current;
    if (!sentinel || !more) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) onMore(); }, { rootMargin: "400px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [more, onMore, shown]);
  if (!total) return null;
  return (
    <Box ref={ref} sx={{ py: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
      <Box component="span" sx={{ fontSize: 13, color: tokens.gris }}>
        {more ? `${shown} ${noun} sur ${total.toLocaleString("fr-FR")}` : `${allLabel} (${total.toLocaleString("fr-FR")})`}
      </Box>
      {more && (
        <ButtonBase onClick={onMore} sx={{ px: 1.5, height: 32, borderRadius: "6px", fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: tokens.bleu600, "&:hover": { bgcolor: tokens.bleu10 }, ...focusSx }}>
          Charger {Math.min(STEP, total - shown)} de plus
        </ButtonBase>
      )}
    </Box>
  );
}

/** A sheet's title with whose list it is under it (2026-11-30): « Les agences » / « de La Boîte Immo ». */
export function SheetTitle({ title, of }: { title: string; of: string }) {
  return (
    <Box component="span" sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
      <span>{title}</span>
      <Box component="span" sx={{ fontSize: 13, fontWeight: 500, lineHeight: 1.35, color: tokens.gris, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>de {of}</Box>
    </Box>
  );
}

/**
 * « Agence de … », « Collaborateur de … » (2026-12-03): the title, then « de … » in the small grey of the list titles, on
 * one line; « … » if it is too long.
 */
export function OneLineTitle({ title, of }: { title: string; of: string }) {
  return (
    <Box component="span" title={`${title} de ${of}`} sx={{ display: "block", fontSize: { xs: 18, md: 20 }, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
      {title}
      <Box component="span" sx={{ fontSize: 13, fontWeight: 500, color: tokens.gris }}> de {of}</Box>
    </Box>
  );
}
