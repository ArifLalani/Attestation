import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import { companyInitials } from "@/variants/finale-blanc/cases";

/**
 * Case 1 (2026-11-26): a client without a logo gets its initials, the size and corners of the logo it replaces, so the layout
 * never moves. 2026-12-04 (option 3): navy initials on white, like a logo's own white tile (was a navy → teal tile). Decorative: the company name is always written next to it.
 */
export function LogoInitials({ name, fontSize, sx }: { name: string; fontSize: number | Record<string, number>; sx?: SxProps<Theme> }) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={[
        {
          width: "100%",
          height: "100%",
          display: "grid",
          placeItems: "center",
          background: "#fff",
          color: "#041b44",
          fontWeight: 700,
          fontSize,
          letterSpacing: "-0.02em",
          lineHeight: 1,
          userSelect: "none",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {companyInitials(name)}
    </Box>
  );
}
