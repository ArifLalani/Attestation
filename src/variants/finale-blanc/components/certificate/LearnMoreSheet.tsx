"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import Link from "@mui/material/Link";
import ChevronRight from "@mui/icons-material/ChevronRight";
import CheckRounded from "@mui/icons-material/CheckRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ExpandMore from "@mui/icons-material/ExpandMore";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { useId, useMemo, useState } from "react";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import type { ImportPlatform, ReviewSource } from "@/data/types";
import { formatCount } from "@/lib/format";
import type { ScoreView } from "@/lib/scoring";
import { tokens } from "@/theme/theme";
import { emptyFilters, useCertificate, type ReviewFilters } from "@/components/certificate/CertificateContext";
import { closeAllSheets } from "@/variants/finale-blanc/components/ui/sheetStack";
import { ImportedSourceIcon, SourceIcon } from "@/variants/finale-blanc/components/reviews/ReviewCard";

const globalSources: ReviewSource[] = ["os_certified", "import_iso", "os_simple", "import_other"];
const controleSources: ReviewSource[] = ["os_certified", "import_iso"];

/** What each source line says once opened (option B, 2026-12-02): a sentence with its count, its platforms for the imports,
 *  then a checklist. Wording to check with Opinion System. */
const sourceDetails: Record<ReviewSource, { lead: (count: string) => string; checks: [boolean, string][] }> = {
  os_certified: {
    lead: (count) => `${count} recueillis par le questionnaire Opinion System.`,
    checks: [
      [true, "Questionnaire conçu par Opinion System"],
      [true, "Identité et transaction du client vérifiées"],
      [true, "Contrôlés avant publication, positifs ou négatifs"],
      [true, "Comptent dans les Avis Contrôlés et Tous les avis"],
    ],
  },
  import_iso: {
    lead: (count) => `${count} importés de plateformes certifiées ISO 20488, la norme des avis en ligne.`,
    checks: [
      [true, "Plateformes certifiées ISO 20488"],
      [true, "Comptent dans les Avis Contrôlés et Tous les avis"],
    ],
  },
  os_simple: {
    lead: (count) => `${count} recueillis par un questionnaire créé par l’agence elle-même.`,
    checks: [
      [false, "Questionnaire non conçu par Opinion System"],
      [true, "Comptent dans Tous les avis seulement"],
    ],
  },
  import_other: {
    lead: (count) => `${count} importés de plateformes publiques.`,
    checks: [
      [false, "Plateformes non certifiées ISO 20488"],
      [true, "Comptent dans Tous les avis seulement"],
    ],
  },
};

const imported = (source: ReviewSource) => source === "import_iso" || source === "import_other";

/** The filters that list exactly one source's reviews: Opinion System or imported, controlled or not. */
const sourceFilters = (source: ReviewSource): ReviewFilters => ({
  ...emptyFilters,
  source: imported(source) ? "imported" : "opinion_system",
  type: source === "os_certified" || source === "import_iso" ? "controle" : "non_controle",
});

/**
 * "En savoir plus" content: explains the score of the active tab.
 * `inline` = Figma "En savoir plus — contenu" (1491:38099), the grey band inside the Réputation card on desktop.
 * 2026-12-02: each « D'où viennent ces avis ? » line opens in place (one at a time) instead of leading to a definition.
 */
export function LearnMoreContent({ view, inline = false }: { view: ScoreView; inline?: boolean }) {
  const t = useTranslations("LearnMore");
  const ts = useTranslations("Sources");
  const tp = useTranslations("Platforms");
  const { reviews, setFilters } = useCertificate();
  const controle = view === "controle";
  // « Voir ces N avis »: Tous les avis, filtered to that source (the sheets close first).
  const seeSource = (source: ReviewSource) => {
    setFilters(sourceFilters(source));
    closeAllSheets();
    window.dispatchEvent(new CustomEvent("open-all-reviews"));
  };
  const [openSource, setOpenSource] = useState<ReviewSource | null>(null);
  const baseId = useId();

  const counts = useMemo(() => {
    const result: Partial<Record<ReviewSource, number>> = {};
    for (const review of reviews) result[review.source] = (result[review.source] ?? 0) + 1;
    return result;
  }, [reviews]);

  // Each import line's platforms, most reviews first.
  const platforms = useMemo(() => {
    const result: Partial<Record<ReviewSource, [ImportPlatform, number][]>> = {};
    const bySource = new Map<ReviewSource, Map<ImportPlatform, number>>();
    for (const review of reviews) {
      if (!review.platform) continue;
      const map = bySource.get(review.source) ?? new Map<ImportPlatform, number>();
      map.set(review.platform, (map.get(review.platform) ?? 0) + 1);
      bySource.set(review.source, map);
    }
    for (const [source, map] of bySource) result[source] = [...map.entries()].sort((x, y) => y[1] - x[1]);
    return result;
  }, [reviews]);

  const sources = controle ? controleSources : globalSources;
  const largest = Math.max(1, ...sources.map((source) => counts[source] ?? 0));
  const steps = t.raw("controlSteps") as string[];

  return (
    <Box
      sx={{
        p: inline ? 2 : 0,
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: inline ? "minmax(0, 1fr) minmax(0, 1fr)" : "minmax(0, 1fr)" },
        columnGap: 4,
        rowGap: 2.5,
        bgcolor: inline ? tokens.grisClair1 : "transparent",
        borderRadius: inline ? "0 0 20px 20px" : 0,
        color: tokens.bleuFonce,
      }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        {inline && <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5 }}>{t(controle ? "titleControle" : "titleGlobal")}</Typography>}
        <Typography sx={{ fontSize: 14, lineHeight: 1.5 }}>{t(controle ? "introControle" : "introGlobal")}</Typography>
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }}>
        <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5 }}>{t("sourcesTitle")}</Typography>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column" }}>
          {sources.map((source, index) => {
            const count = counts[source] ?? 0;
            const verified = source === "os_certified" || source === "import_iso";
            const isOpen = openSource === source;
            const panelId = `${baseId}-${source}`;
            const list = platforms[source] ?? [];
            const details = sourceDetails[source];
            const top = list[0]?.[1] ?? 1;
            return (
              <Box component="li" key={source} sx={{ borderTop: index ? `1px solid ${tokens.grisMoyen1}` : "none" }}>
                <ButtonBase
                  onClick={() => setOpenSource(isOpen ? null : source)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  sx={{ display: "block", width: "calc(100% + 16px)", mx: -1, px: 1, py: 1.25, borderRadius: tokens.radius.ui, textAlign: "left", fontFamily: "inherit", color: "inherit", "&:hover": { bgcolor: inline ? tokens.blanc : tokens.grisClair1 }, "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -2 } }}
                >
                  <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start" }}>
                    {/* The source icon, as on the review cards; it sits level with the first line. */}
                    <Box sx={{ pt: "1px" }}><SourceIcon review={{ source }} size={20} /></Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontSize: 14, lineHeight: 1.5 }}>{ts(source)}</Typography>
                          {/* Closed: the platform names under an import line. */}
                          {imported(source) && list.length > 0 && !isOpen && (
                            <Typography sx={{ fontSize: 12, lineHeight: 1.5, color: tokens.gris, mt: "2px" }}>{list.map(([platform]) => tp(platform)).join(", ")}</Typography>
                          )}
                        </Box>
                        <Typography sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.5, whiteSpace: "nowrap" }}>{t("count", { count: formatCount(count) })}</Typography>
                        <ExpandMore aria-hidden sx={{ fontSize: 20, mr: -0.5, color: isOpen ? tokens.bleuFonce : tokens.gris, transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 200ms ease" }} />
                      </Box>
                      <Box sx={{ height: 6, borderRadius: "3px", bgcolor: inline ? tokens.blanc : tokens.grisClair1, overflow: "hidden" }}>
                        <Box sx={{ height: "100%", width: `${(count / largest) * 100}%`, bgcolor: verified ? tokens.vertOs : tokens.bleu400, borderRadius: "3px" }} />
                      </Box>
                    </Box>
                  </Box>
                </ButtonBase>
                <Collapse in={isOpen} unmountOnExit>
                  {/* The same grey panel as a review's details, under the line's text. */}
                  <Box id={panelId} role="region" aria-label={ts(source)} sx={{ mb: 1.5, p: 1.5, borderRadius: tokens.radius.ui, bgcolor: inline ? tokens.blanc : tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}`, display: "flex", flexDirection: "column", gap: 1.25 }}>
                    <Typography sx={{ fontSize: 13.5, lineHeight: 1.5 }}><b>{t("count", { count: formatCount(count) })}</b>{details.lead("")}</Typography>
                    {imported(source) && list.length > 0 && (
                      <Box component="ul" aria-label="Par plateforme" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 0.75 }}>
                        {list.map(([platform, n]) => (
                          <Box component="li" key={platform} sx={{ display: "grid", gridTemplateColumns: "auto minmax(0, 7.5em) minmax(0, 1fr) auto", alignItems: "center", gap: 1, fontSize: 13 }}>
                            {/* 2026-12-09: the same pair as on the reviews: the import icon and the platform’s favicon. */}
                            <ImportedSourceIcon platform={platform} />
                            <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tp(platform)}</Box>
                            <Box component="span" aria-hidden sx={{ height: 5, borderRadius: "3px", bgcolor: inline ? tokens.grisClair1 : tokens.blanc, overflow: "hidden" }}>
                              <Box component="span" sx={{ display: "block", height: "100%", width: `${(n / top) * 100}%`, bgcolor: verified ? tokens.vertOs : tokens.bleu400, borderRadius: "3px" }} />
                            </Box>
                            <Box component="span" sx={{ fontWeight: 600, textAlign: "right", minWidth: "3ch" }}>{formatCount(n)}</Box>
                          </Box>
                        ))}
                      </Box>
                    )}
                    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 0.5 }}>
                      {details.checks.map(([yes, text]) => (
                        <Box component="li" key={text} sx={{ display: "flex", gap: 0.75, alignItems: "flex-start", fontSize: 13, lineHeight: 1.5 }}>
                          {yes
                            ? <CheckRounded aria-label="Oui" sx={{ fontSize: 17, mt: "1px", color: tokens.vertOs, flexShrink: 0 }} />
                            : <CloseRounded aria-label="Non" sx={{ fontSize: 17, mt: "1px", color: tokens.gris, flexShrink: 0 }} />}
                          {text}
                        </Box>
                      ))}
                    </Box>
                    {count > 0 && (
                      <Link component="button" onClick={() => seeSource(source)} sx={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 0.25, fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: tokens.bleu600, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
                        Voir ces {t("count", { count: formatCount(count) })}
                        <ChevronRight aria-hidden sx={{ fontSize: 18 }} />
                      </Link>
                    )}
                  </Box>
                </Collapse>
              </Box>
            );
          })}
        </Box>

        {controle && (
          <Box sx={{ mt: 1.5, display: "flex", flexDirection: "column", gap: 2 }}>
            <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5 }}>{t("controlTitle")}</Typography>
            <Box component="ol" sx={{ m: 0, pl: 2.5, display: "flex", flexDirection: "column", gap: 1, "& li": { fontSize: 14, lineHeight: 1.5 }, "& li::marker": { fontWeight: 700 } }}>
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** Phones: the same explanation in a bottom sheet. */
export function LearnMoreSheet({ open, onClose, view }: { open: boolean; onClose: () => void; view: ScoreView }) {
  const t = useTranslations("LearnMore");
  return (
    <ResponsiveSheet open={open} onClose={onClose} title={t(view === "controle" ? "titleControle" : "titleGlobal")} closeLabel={t("close")}>
      <LearnMoreContent view={view} />
    </ResponsiveSheet>
  );
}
