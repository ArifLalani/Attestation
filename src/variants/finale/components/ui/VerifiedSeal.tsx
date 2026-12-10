import SvgIcon, { type SvgIconProps } from "@mui/material/SvgIcon";

/**
 * « Avis contrôlé » seal shared with the Opinion System app (icon-library `verified`).
 * The outline follows `color` (navy on light, white on dark); the check is always green.
 * Also used for every "checked by Opinion System" line (2026-12-10).
 */
export function VerifiedSeal(props: SvgIconProps) {
  return (
    <SvgIcon viewBox="0 0 24 24" {...props}>
      <path fill="none" stroke="currentColor" strokeWidth={1.6} strokeMiterlimit={10} d="M13.545 2.9925L14.31 3.945C14.73 4.47 15.3975 4.7475 16.065 4.6725L17.28 4.5375C18.54 4.4025 19.5975 5.46 19.4625 6.72L19.3275 7.935C19.2525 8.61 19.53 9.27 20.055 9.69L21.0075 10.455C21.99 11.25 21.99 12.75 21.0075 13.5375L20.055 14.3025C19.53 14.7225 19.2525 15.39 19.3275 16.0575L19.4625 17.2725C19.5975 18.5325 18.54 19.59 17.28 19.455L16.065 19.32C15.39 19.245 14.73 19.5225 14.31 20.0475L13.545 21C12.75 21.9825 11.25 21.9825 10.4625 21L9.6975 20.0475C9.2775 19.5225 8.61 19.245 7.9425 19.32L6.7275 19.455C5.4675 19.59 4.41 18.5325 4.545 17.2725L4.68 16.0575C4.755 15.3825 4.4775 14.7225 3.9525 14.3025L3 13.5375C2.0175 12.7425 2.0175 11.2425 3 10.455L3.9525 9.69C4.4775 9.27 4.755 8.6025 4.68 7.935L4.545 6.72C4.41 5.46 5.4675 4.4025 6.7275 4.5375L7.9425 4.6725C8.6175 4.7475 9.2775 4.47 9.6975 3.945L10.4625 2.9925C11.2575 2.01 12.7575 2.01 13.545 2.9925Z" />
      <path fill="none" stroke="#43B6A3" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" d="M7.875 12.015L10.6125 14.625L16.125 9.375" />
    </SvgIcon>
  );
}
