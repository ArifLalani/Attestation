"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Demo shortcuts (2026-11-30): the two main states, then every use case by letter.
 * 1 = an agency (La Boîte Immo), 2 = a group (Nestenn); A = Cas 1, B = Cas 2… in the order of the use-case list.
 * Ignored while typing in a field, or with Ctrl / Cmd / Alt held.
 */
const base = "/fr-fr/variantes/finale";
export const mainStates: Record<string, string> = { "1": `${base}/20871`, "2": `${base}/cas/10-nestenn` };
export const caseKeys = ["1-sans-logo", "2-nom-long", "3-entreprise-solo", "4-assurance", "4-auto-ecole", "5-sans-equipe", "6-une-agence", "7-sans-avis", "8-sans-photo", "9-plus-de-5"];

export function CaseShortcuts() {
  const router = useRouter();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const key = event.key.toLowerCase();
      let href = mainStates[key];
      if (!href && key.length === 1 && key >= "a" && key <= "z") {
        const slug = caseKeys[key.charCodeAt(0) - 97];
        if (slug) href = `${base}/cas/${slug}`;
      }
      if (!href) return;
      event.preventDefault();
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  return null;
}
