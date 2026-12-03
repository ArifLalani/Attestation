import ChevronRight from "@mui/icons-material/ChevronRight";
import type { SxProps, Theme } from "@mui/material/styles";
import { tokens } from "@/theme/theme";

/**
 * The page's chevron (2026-11-30): small, like the Réputation bars' (16 px), in the colour of the place it sits in
 * (navy by default, the link's blue in a blue link, grey in a quiet list). Only the hero's score keeps its own.
 */
export function Chevron({ color = tokens.bleuFonce, sx }: { color?: string; sx?: SxProps<Theme> }) {
  return <ChevronRight aria-hidden className="chevron" sx={[{ fontSize: "16px !important", color, flexShrink: 0 }, ...(Array.isArray(sx) ? sx : [sx])]} />;
}
