"use client";

import { useId } from "react";

/** Countries with a drawn flag (the Pays list of the questionnaire request). */
export type FlagCode = "FR" | "BE" | "CH" | "LU" | "MC" | "CA" | "ES" | "IT" | "DE" | "GB";

const vertical = (a: string, b: string, c: string) => (
  <>
    <rect width="10" height="20" fill={a} />
    <rect x="10" width="10" height="20" fill={b} />
    <rect x="20" width="10" height="20" fill={c} />
  </>
);
const horizontal = (a: string, b: string, c: string) => (
  <>
    <rect width="30" height="6.67" fill={a} />
    <rect y="6.67" width="30" height="6.67" fill={b} />
    <rect y="13.33" width="30" height="6.67" fill={c} />
  </>
);

/**
 * 2026-12-09: a small drawn flag (20 × 14) before each country. Drawn rather than emoji, because Windows shows
 * emoji flags as two letters.
 */
export function CountryFlag({ code, width = 20 }: { code: FlagCode; width?: number }) {
  const clip = useId();
  let body: React.ReactNode;
  switch (code) {
    case "FR":
      body = vertical("#002395", "#ffffff", "#ed2939");
      break;
    case "BE":
      body = vertical("#000000", "#fae042", "#ed2939");
      break;
    case "IT":
      body = vertical("#009246", "#ffffff", "#ce2b37");
      break;
    case "DE":
      body = horizontal("#000000", "#dd0000", "#ffce00");
      break;
    case "LU":
      body = horizontal("#ed2939", "#ffffff", "#00a1de");
      break;
    case "MC":
      body = (
        <>
          <rect width="30" height="10" fill="#ce1126" />
          <rect y="10" width="30" height="10" fill="#ffffff" />
        </>
      );
      break;
    case "ES":
      body = (
        <>
          <rect width="30" height="20" fill="#aa151b" />
          <rect y="5" width="30" height="10" fill="#f1bf00" />
        </>
      );
      break;
    case "CH":
      body = (
        <>
          <rect width="30" height="20" fill="#da291c" />
          <rect x="13" y="4" width="4" height="12" fill="#ffffff" />
          <rect x="9" y="8" width="12" height="4" fill="#ffffff" />
        </>
      );
      break;
    case "CA":
      body = (
        <>
          <rect width="30" height="20" fill="#ffffff" />
          <rect width="7.5" height="20" fill="#d52b1e" />
          <rect x="22.5" width="7.5" height="20" fill="#d52b1e" />
          <path
            d="M15 4.2l1 2 1.3-.5-.5 2.6 1.6-.8.4 1 1.6-.3-.5 1.7.7.3-2.7 2.2.3.9-2.5-.3.1 2.5h-1.6l.1-2.5-2.5.3.3-.9-2.7-2.2.7-.3-.5-1.7 1.6.3.4-1 1.6.8-.5-2.6 1.3.5z"
            fill="#d52b1e"
          />
        </>
      );
      break;
    case "GB":
      body = (
        <>
          <clipPath id={clip}>
            <path d="M15 10h15v10zv10H0zH0V0zV0h15z" />
          </clipPath>
          <rect width="30" height="20" fill="#012169" />
          <path d="M0 0l30 20M30 0L0 20" stroke="#ffffff" strokeWidth="4" />
          <path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" strokeWidth="2.4" clipPath={`url(#${clip})`} />
          <path d="M15 0v20M0 10h30" stroke="#ffffff" strokeWidth="6.5" />
          <path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="4" />
        </>
      );
      break;
  }
  return (
    <svg
      aria-hidden
      viewBox="0 0 30 20"
      width={width}
      height={Math.round((width * 2) / 3)}
      style={{ flexShrink: 0, display: "block", borderRadius: 2, boxShadow: "0 0 0 1px rgba(4, 27, 68, 0.12)" }}
    >
      {body}
    </svg>
  );
}
