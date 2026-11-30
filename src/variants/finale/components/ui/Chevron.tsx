import ChevronRight from "@mui/icons-material/ChevronRight";
import type { SxProps, Theme } from "@mui/material/styles";

/** The grey-blue colour of the chevrons (the hero's info lines, 2026-11-30). */
export const chevronColor = "#456379";

/**
 * The one chevron of the page (2026-11-30): 20 px, grey-blue, like the hero's info lines and the Réputation rows.
 * Every line or button that opens a sheet ends with it; only the hero's score keeps its own.
 */
export function Chevron({ sx }: { sx?: SxProps<Theme> }) {
  return <ChevronRight aria-hidden className="chevron" sx={[{ fontSize: "20px !important", color: chevronColor, flexShrink: 0 }, ...(Array.isArray(sx) ? sx : [sx])]} />;
}
