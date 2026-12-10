"use client";

import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useEffect, useId, useRef } from "react";
import { tokens } from "@/theme/theme";
import { useSheetStack } from "./sheetStack";
import CloseRounded from "@mui/icons-material/CloseRounded";

interface ResponsiveSheetProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  closeLabel: string;
  /** Extra controls in the title bar, left of the close button (e.g. Réinitialiser). */
  actions?: React.ReactNode;
  /** Pinned under the title bar (e.g. a search field). */
  header?: React.ReactNode;
  /** Pinned at the bottom (e.g. Appliquer les filtres). */
  footer?: React.ReactNode;
  children: React.ReactNode;
  /** Desktop: open as a small window under this element instead of a side sheet (the ⓘ explanations). */
  anchorEl?: HTMLElement | null;
  /** Width of the desktop side sheet (440 px by default). */
  dialogWidth?: number;
  /** Width of the desktop dropdown. */
  dropdownWidth?: number;
  /** Which edge of `anchorEl` the dropdown lines up with (right by default). */
  dropdownAlign?: "left" | "right";
  /** Desktop: the side sheet even when `anchorEl` is given (e.g. Trier par). */
  side?: boolean;
  /** Desktop (2026-12-07, JF): a centred pop-up over the darkened page instead of a side sheet, for a short task (Déposer un avis, Signaler). Width: `dialogWidth` (520 px by default). Phones keep the bottom sheet. */
  centered?: boolean;
  /**
   * Desktop side sheet only: a second page that slides in from the right with a back arrow, like the team list in Filtres.
   * Échap on it goes back. Phones ignore it (open a second sheet instead).
   */
  subPage?: { open: boolean; title: React.ReactNode; backLabel: string; onBack: () => void; header?: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode };
  /** A control left of the title (e.g. the toggle of a side menu). */
  leading?: React.ReactNode;
  /** A back arrow left of the title (e.g. to the list of definitions). */
  onBack?: () => void;
  backLabel?: string;
  /** No close button: with `onBack`, for a sheet opened from another one (the arrow goes back to it). */
  hideClose?: boolean;
  /** Over another sheet, keep the × too (2026-12-03, Tous les avis over a profile): the arrow goes back, the × closes both. */
  keepClose?: boolean;
  /** What the × does when it differs from going back (2026-12-03): close every sheet, back to the page. */
  onCloseAll?: () => void;
  /** Phones: the sheet takes the whole height (a long list, e.g. Tous les avis), not just what its content needs. */
  fullHeight?: boolean;
  /** Opened over another sheet of the same width (a summary from a list): no second dark backdrop. */
  stacked?: boolean;
  /** A sheet that others open over (the « Tous les … » lists): one step under the other sheets, so Filtres, Trier par, a summary or a review's details always come on top. */
  under?: boolean;
}

/**
 * Figma "Bottom Sheet": a swipeable bottom sheet on phones and tablets in portrait.
 * From 900 px: a full-height side sheet from the right, over the page with a light backdrop, like the filters;
 * a small window under `anchorEl` when one is given (unless `side`).
 */
export function ResponsiveSheet({ open, onClose, title, closeLabel, actions, header, footer, children, anchorEl, dropdownWidth = 420, dropdownAlign = "right", dialogWidth, side = false, centered = false, subPage, leading, onBack, backLabel, hideClose = false, keepClose = false, onCloseAll, fullHeight = false, stacked = false, under = false }: ResponsiveSheetProps) {
  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  const titleId = useId();
  // Desktop: everything that used to be a centred window opens as a side sheet.
  const popup = desktop && centered;
  const sideSheet = desktop && !centered && (side || !anchorEl);
  const dropdown = desktop && !centered && !side && Boolean(anchorEl);
  // Over another sheet (2026-11-30): only a back arrow, to the sheet under it; the X is on that first sheet.
  const { stacked: onTop, layer } = useSheetStack(open, onClose);
  const back = onBack ?? (onTop && !dropdown ? onClose : undefined);
  const showClose = !hideClose && (keepClose || !(onTop && !dropdown));
  const close = onCloseAll ?? onClose;
  // A dropdown may use the space between its button and the bottom of the window.
  const sub = sideSheet ? subPage : undefined;
  const subOpen = Boolean(sub?.open);
  const backRef = useRef<HTMLButtonElement>(null);
  // The back arrow takes the focus when the second page slides in (preventScroll: the track would scroll sideways).
  useEffect(() => {
    if (subOpen) backRef.current?.focus({ preventScroll: true });
  }, [subOpen]);
  const dropdownMaxHeight = dropdown && open && anchorEl ? `max(440px, calc(100vh - ${Math.round(anchorEl.getBoundingClientRect().bottom) + 24}px))` : undefined;

  const body = (
    <Box sx={{ display: "flex", flexDirection: "column", height: sideSheet ? "100%" : fullHeight && !desktop ? "94dvh" : undefined, maxHeight: sideSheet ? "none" : (dropdownMaxHeight ?? (popup ? "min(85vh, 760px)" : desktop ? "min(80vh, 760px)" : "92dvh")), bgcolor: tokens.blanc }}>
      {!desktop && (
        <Box sx={{ bgcolor: tokens.grisClair1, py: 1, display: "flex", justifyContent: "center", flexShrink: 0 }}>
          <Box sx={{ width: 60, height: 5, borderRadius: 2.5, bgcolor: tokens.grisMoyen1 }} />
        </Box>
      )}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 2,
          py: 1.5,
          borderBottom: `1px solid ${tokens.grisMoyen1}`,
          flexShrink: 0,
        }}
      >
        {leading}
        {back && (
          <IconButton onClick={back} aria-label={backLabel ?? "Retour"} sx={{ m: -1, mr: 0, color: tokens.bleuFonce }}>
            <ArrowBackRounded />
          </IconButton>
        )}
        <Typography id={titleId} component="h2" sx={{ flex: 1, minWidth: 0, fontSize: dropdown ? 17 : 20, fontWeight: 600, lineHeight: "normal", color: tokens.bleuFonce }}>
          {title}
        </Typography>
        {actions}
        {showClose && (
          <IconButton onClick={close} aria-label={closeLabel} sx={{ p: 1.5, m: -1.5, ml: 0 }}>
            <CloseRounded sx={{ color: tokens.bleuFonce }} />
          </IconButton>
        )}
      </Box>
      {header}
      <Box sx={{ overflowY: "auto", overscrollBehavior: "contain", flex: 1 }}>{children}</Box>
      {footer}
    </Box>
  );

  const subBody = sub && (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", flex: 1, minHeight: 0, bgcolor: tokens.blanc }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 1, py: 1.5, minHeight: 61, borderBottom: `1px solid ${tokens.grisMoyen1}`, flexShrink: 0 }}>
        <IconButton ref={backRef} onClick={sub.onBack} aria-label={sub.backLabel} sx={{ color: tokens.bleuFonce }}>
          <ArrowBackRounded />
        </IconButton>
        <Typography component="h2" sx={{ fontSize: 20, fontWeight: 600, lineHeight: "normal", color: tokens.bleuFonce }}>
          {sub.title}
        </Typography>
      </Box>
      {sub.header}
      <Box sx={{ overflowY: "auto", overscrollBehavior: "contain", flex: 1, minHeight: 0 }}>{sub.children}</Box>
      {sub.footer}
    </Box>
  );

  if (sideSheet) {
    return (
      <Drawer
        anchor="right"
        open={open}
        sx={{ zIndex: (theme) => (under ? theme.zIndex.drawer - 1 : theme.zIndex.drawer + layer) }}
        onClose={(_event, reason) => (reason === "escapeKeyDown" && subOpen ? sub?.onBack() : onClose())}
        slotProps={{
          // Slides in even when the sheet appears together with its content (MUI skips the slide on a first render).
          transition: { appear: true },
          backdrop: { sx: { bgcolor: stacked ? "transparent" : "rgba(4, 27, 68, 0.36)" } },
          // No transition on the paper itself: MUI slides it in and out. A transition set here would cancel the slide and the sheet would just appear.
          paper: { role: "dialog", "aria-labelledby": titleId, sx: { maxWidth: "100vw", boxShadow: "-12px 0 40px rgba(4, 27, 68, 0.16)", overflow: "hidden" } },
        }}
      >
        {/* The width (it can change while open) animates on this box instead. */}
        <Box sx={{ width: dialogWidth ?? 440, maxWidth: "100vw", height: "100%", transition: "width 260ms cubic-bezier(0.2, 0, 0, 1)", "@media (prefers-reduced-motion: reduce)": { transition: "none" } }}>
        {subBody ? (
          <Box sx={{ height: "100%", overflow: "hidden" }}>
            <Box sx={{ display: "flex", width: "200%", height: "100%", transform: subOpen ? "translateX(-50%)" : "none", transition: "transform 260ms cubic-bezier(0.2, 0, 0, 1)" }}>
              <Box inert={subOpen} sx={{ flex: "0 0 50%", minWidth: 0, height: "100%" }}>{body}</Box>
              <Box inert={!subOpen} sx={{ flex: "0 0 50%", minWidth: 0, height: "100%" }}>{subBody}</Box>
            </Box>
          </Box>
        ) : (
          body
        )}
          </Box>
      </Drawer>
    );
  }

  if (popup) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        sx={{ zIndex: (theme) => theme.zIndex.drawer + layer }}
        slotProps={{
          backdrop: { sx: { bgcolor: stacked ? "transparent" : "rgba(4, 27, 68, 0.48)" } },
          paper: { "aria-labelledby": titleId, sx: { width: dialogWidth ?? 520, maxWidth: "calc(100vw - 32px)", m: 2, borderRadius: tokens.radius.major, overflow: "hidden", boxShadow: "0 24px 60px rgba(4, 27, 68, 0.35)" } },
        }}
      >
        {body}
      </Dialog>
    );
  }

  if (dropdown) {
    return (
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={onClose}
        anchorOrigin={{ vertical: "bottom", horizontal: dropdownAlign }}
        transformOrigin={{ vertical: "top", horizontal: dropdownAlign }}
        slotProps={{ paper: { role: "dialog", "aria-labelledby": titleId, sx: { mt: 1, width: dropdownWidth, maxWidth: "calc(100vw - 32px)", borderRadius: tokens.radius.ui, overflow: "hidden" } } }}
      >
        {body}
      </Popover>
    );
  }

  return (
    <SwipeableDrawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      onOpen={() => {}}
      disableSwipeToOpen
      sx={{ zIndex: (theme) => (under ? theme.zIndex.drawer - 1 : theme.zIndex.drawer + layer) }}
      aria-labelledby={titleId}
      slotProps={{ transition: { appear: true }, paper: { role: "dialog", "aria-modal": true, "aria-labelledby": titleId, sx: { borderTopLeftRadius: tokens.radius.major, borderTopRightRadius: tokens.radius.major, overflow: "hidden", maxWidth: 640, mx: "auto" } } }}
    >
      {body}
    </SwipeableDrawer>
  );
}
