import SvgIcon, { type SvgIconProps } from "@mui/material/SvgIcon";

/**
 * A side panel on the left (Material « left_panel_open / left_panel_close »), drawn on the same 24 grid and 2 px strokes as the
 * outlined MUI icons used everywhere else: a rounded box, the panel's edge, and a chevron that says what a tap will do
 * (‹ while the panel is collapsed: the sheet grows to the left; › once it is open).
 * `up` (phones, 2026-11-30): a panel at the bottom with a chevron pointing up (Material « bottom_panel_open »): the list rises.
 */
export function PanelIcon({ open, up = false, ...props }: SvgIconProps & { open: boolean; up?: boolean }) {
  return (
    <SvgIcon {...props}>
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
        {up ? (
          <>
            <path d="M3.5 15h17" />
            <path d="M9.5 10.5 12 8l2.5 2.5" />
          </>
        ) : (
          <>
            <path d="M9 4v16" />
            <path d={open ? "M13 9.5l2.5 2.5-2.5 2.5" : "M15.5 9.5 13 12l2.5 2.5"} />
          </>
        )}
      </g>
    </SvgIcon>
  );
}
