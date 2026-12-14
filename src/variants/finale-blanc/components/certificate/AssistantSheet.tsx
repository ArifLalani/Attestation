"use client";

import AutoAwesome from "@mui/icons-material/AutoAwesome";
import CheckRounded from "@mui/icons-material/CheckRounded";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Snackbar from "@mui/material/Snackbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useState, useSyncExternalStore } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { tokens } from "@/theme/theme";
import { AiLogo, type AiModel } from "@/variants/finale-blanc/components/ui/AiLogo";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { useAiQuestions } from "@/variants/finale-blanc/cases";

/**
 * « Résumer avec votre IA » (2026-12-14, the PO's V1 decision): Opinion System has no AI of its own. The visitor is invited
 * to summarise the page with their own AI, with a ready-made request, and told plainly that the AI's answers aren't checked
 * by Opinion System (only the reviews and score on the page count).
 * Its own card between Réputation and Les avis: on desktop the four AIs are buttons on the card; on phones and tablets the
 * card opens the sheet (also opened by the floating menu). ChatGPT, Claude and Perplexity open in a new tab with the request
 * filled in. Gemini can't receive one, so one click copies the request, opens Gemini and a toast says how to paste it.
 */

const muted = "#5b6b85";

const models: AiModel[] = ["chatgpt", "claude", "gemini", "perplexity"];
const modelName: Record<AiModel, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", lechat: "Le Chat", perplexity: "Perplexity" };
/** The AIs' web links with the request filled in. Gemini has none: it opens empty, the request copied. */
const aiUrl: Partial<Record<AiModel, (prompt: string) => string>> = {
  chatgpt: (prompt) => `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`,
  claude: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
  perplexity: (prompt) => `https://www.perplexity.ai/search?q=${encodeURIComponent(prompt)}`,
};
const geminiUrl = "https://gemini.google.com/app";
const hrefFor = (model: AiModel, prompt: string) => aiUrl[model]?.(prompt) ?? geminiUrl;

const disclaimer = "Les réponses des IA ne sont pas vérifiées par Opinion System et peuvent contenir des erreurs. Seuls les avis et la note affichés sur cette page font foi.";

const noSubscribe = () => () => {};
const publishedUrl = () => `${window.location.origin}${window.location.pathname}`;

/** Tracking: which AI was chosen and from where. Never any text. */
function track(ai: AiModel, placement: "card" | "sheet") {
  const layer = (window as unknown as { dataLayer?: object[] }).dataLayer;
  layer?.push({ event: "ask_ai", ai, kind: ai === "gemini" ? "copy_open" : "open", placement });
}

/**
 * Copies text. Synchronous first (the tab is about to lose the focus to Gemini's, and the clipboard API can refuse once it
 * has), the clipboard API if that fails.
 */
function copyText(text: string) {
  const active = document.activeElement as HTMLElement | null;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  area.remove();
  active?.focus({ preventScroll: true });
  if (!copied) void navigator.clipboard?.writeText(text).catch(() => {});
}

/** The request sent to the AI: the reviews' summary, or the page's when there are no reviews yet. */
function useAiPrompt() {
  const { agency, team, reviews } = useCertificate();
  const { questions } = useAiQuestions(agency, team, reviews);
  const pageUrl = useSyncExternalStore(noSubscribe, publishedUrl, () => "");
  const prompt =
    (reviews.length ? questions.find((question) => question.key === "reviews")?.prompt(pageUrl) : undefined) ??
    `Résume la page Opinion System de ${agency.name} (${agency.city}) : ${pageUrl}`;
  return { prompt, count: reviews.length, name: agency.name };
}

/** « Demande copiée » and how to paste it: a long press on phones and tablets, the keyboard on computers. */
function CopiedToast({ open, onClose }: { open: boolean; onClose: () => void }) {
  const touch = useMediaQuery("(pointer: coarse)", { noSsr: true });
  return (
    <Snackbar
      open={open}
      autoHideDuration={6000}
      onClose={(_, reason) => reason !== "clickaway" && onClose()}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      sx={{ zIndex: 2000 }}
      slotProps={{ content: { sx: { bgcolor: tokens.bleuFonce, color: tokens.blanc, borderRadius: tokens.radius.ui, fontSize: 14, boxShadow: "0 6px 20px rgba(4,27,68,.3)" } } }}
      message={
        <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1.25 }}>
          <CheckRounded aria-hidden sx={{ fontSize: 19, color: tokens.vertOs2 }} />
          <span>
            <b>Demande copiée.</b> {touch ? "Dans Gemini, appuyez longuement puis « Coller »." : "Collez-la dans Gemini avec Ctrl + V (⌘ + V sur Mac)."}
          </span>
        </Box>
      }
    />
  );
}

/** Restarts the toast each time (closing then opening restarts its timer). */
function useCopiedToast() {
  const [open, setOpen] = useState(false);
  const show = () => {
    setOpen(false);
    window.setTimeout(() => setOpen(true), 0);
  };
  return { open, show, close: () => setOpen(false) };
}

const sparkleTile = (size: number, icon: number) => (
  <Box component="span" aria-hidden sx={{ width: size, height: size, borderRadius: tokens.radius.ui, bgcolor: tokens.blanc, boxShadow: "0 1px 3px rgba(4, 27, 68, 0.08)", display: "grid", placeItems: "center", flexShrink: 0 }}>
    <AutoAwesome sx={{ fontSize: icon, color: tokens.vertOs }} />
  </Box>
);

const aiButtonSx = {
  height: 45,
  minWidth: 0,
  px: 1.75,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 1,
  borderRadius: tokens.radius.ui,
  border: `1px solid ${tokens.grisMoyen1}`,
  bgcolor: tokens.blanc,
  color: tokens.bleuFonce,
  fontFamily: "inherit",
  fontSize: 14.5,
  fontWeight: 600,
  whiteSpace: "nowrap",
  textDecoration: "none",
  transition: "border-color 150ms ease, background-color 150ms ease",
  "&:hover": { borderColor: tokens.bleu30, bgcolor: tokens.grisClair1 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
} as const;
const doneSx = { borderColor: tokens.vertOs, bgcolor: tokens.successLight2, "&:hover": { borderColor: tokens.vertOs, bgcolor: tokens.successLight2 } } as const;

/**
 * The card between Réputation and Les avis (2026-12-14, the first « Demandez à votre IA » card brought back).
 * Desktop: the four AIs as buttons on the card, beside the text from 1200 px, under it below; the warning at the foot.
 * Phones and tablets: the logos as tiles and « Choisir mon IA »; the whole card opens the sheet (its warning is there).
 */
export function AiSummaryCard() {
  const { openAssistant } = useCertificate();
  const { prompt, count } = useAiPrompt();
  const toast = useCopiedToast();
  const lead = count
    ? `Votre assistant s’ouvre avec une demande prête et vous fait la synthèse des ${count.toLocaleString("fr-FR")} avis.`
    : "Votre assistant s’ouvre avec une demande prête et vous fait la synthèse de cette page.";
  const short = count ? `La synthèse des ${count.toLocaleString("fr-FR")} avis en quelques secondes` : "La synthèse de cette page en quelques secondes";

  return (
    <Box
      component="section"
      aria-label="Résumer avec votre IA"
      sx={{ borderRadius: tokens.radius.major, border: "1px solid rgba(67, 182, 163, 0.35)", background: "linear-gradient(100deg, #eefaf6, #f4f8fe)", overflow: "hidden" }}
    >
      {/* Desktop */}
      <Box sx={{ display: { xs: "none", md: "flex" }, flexDirection: "column", gap: 2, px: 3, py: 2.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: { md: "wrap", lg: "nowrap" } }}>
          {sparkleTile(44, 24)}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="h2" sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.3, letterSpacing: "-0.2px", color: tokens.bleuFonce }}>
              Résumer avec votre IA
            </Typography>
            <Typography sx={{ mt: "2px", fontSize: 14, lineHeight: 1.5, color: muted }}>{lead}</Typography>
          </Box>
          <Box
            component="ul"
            sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1, gridTemplateColumns: { md: "repeat(4, minmax(0, 1fr))", lg: "repeat(4, 136px)" }, flexBasis: { md: "100%", lg: "auto" }, flexShrink: 0 }}
          >
            {models.map((model) => {
              const name = modelName[model];
              const gemini = model === "gemini";
              const done = gemini && toast.open;
              const button = (
                <ButtonBase
                  component="a"
                  href={hrefFor(model, prompt)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={gemini ? "Gemini : copie la demande, puis ouvre Gemini (nouvel onglet)" : `${name} (nouvel onglet)`}
                  onClick={() => {
                    if (gemini) {
                      copyText(prompt);
                      toast.show();
                    }
                    track(model, "card");
                  }}
                  sx={{ ...aiButtonSx, width: "100%", ...(done ? doneSx : {}) }}
                >
                  {done ? <CheckRounded aria-hidden sx={{ fontSize: 20, color: tokens.vertOs }} /> : <AiLogo model={model} sx={{ fontSize: 20 }} />}
                  {done ? "Copiée" : name}
                  {!done && <OpenInNewRounded aria-hidden sx={{ fontSize: 16, color: muted }} />}
                </ButtonBase>
              );
              return (
                <li key={model}>
                  {/* Gemini opens empty: the tooltip says the request is copied before it opens (the toast is behind Gemini's tab). */}
                  {gemini ? (
                    <Tooltip title="Copie la demande, puis ouvre Gemini" arrow placement="top">
                      {button}
                    </Tooltip>
                  ) : (
                    button
                  )}
                </li>
              );
            })}
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: 0.75, alignItems: "flex-start", pt: 1.75, borderTop: "1px solid rgba(67, 182, 163, 0.25)" }}>
          <InfoOutlined aria-hidden sx={{ flexShrink: 0, fontSize: 16, color: muted, mt: "1px" }} />
          <Typography sx={{ fontSize: 12.5, lineHeight: 1.45, color: muted }}>{disclaimer}</Typography>
        </Box>
      </Box>

      {/* Phones and tablets: one button, the sheet. */}
      <ButtonBase
        onClick={() => openAssistant()}
        aria-haspopup="dialog"
        sx={{
          display: { xs: "flex", md: "none" },
          width: "100%",
          flexDirection: "column",
          alignItems: "stretch",
          gap: 1.75,
          p: 2,
          color: tokens.bleuFonce,
          fontFamily: "inherit",
          textAlign: "left",
          "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: -3, borderRadius: tokens.radius.major },
        }}
      >
        <Box component="span" sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          {sparkleTile(40, 22)}
          <Box component="span" sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <Box component="span" sx={{ fontSize: 18, fontWeight: 700, lineHeight: 1.25 }}>Résumer avec votre IA</Box>
            <Box component="span" sx={{ mt: "2px", fontSize: 13, lineHeight: 1.4, color: muted }}>{short}</Box>
          </Box>
        </Box>
        <Box component="span" aria-hidden sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 1 }}>
          {models.map((model) => (
            <Box key={model} component="span" sx={{ height: 52, borderRadius: tokens.radius.ui, bgcolor: tokens.blanc, border: `1px solid ${tokens.grisMoyen1}`, boxShadow: "0 4px 12px rgba(4, 27, 68, 0.06)", display: "grid", placeItems: "center" }}>
              <AiLogo model={model} sx={{ fontSize: 24 }} />
            </Box>
          ))}
        </Box>
        <Box component="span" sx={{ height: 45, display: "flex", alignItems: "center", justifyContent: "center", gap: 0.5, borderRadius: tokens.radius.ui, border: `1px solid ${tokens.grisMoyen1}`, bgcolor: tokens.blanc, fontSize: 15, fontWeight: 600 }}>
          Choisir mon IA
          <Chevron />
        </Box>
      </ButtonBase>

      <CopiedToast open={toast.open} onClose={toast.close} />
    </Box>
  );
}

const rowSx = {
  width: "100%",
  minHeight: 52,
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: 1.5,
  px: 2,
  borderRadius: tokens.radius.ui,
  border: `1px solid ${tokens.grisMoyen1}`,
  bgcolor: tokens.blanc,
  color: tokens.bleuFonce,
  fontFamily: "inherit",
  textAlign: "left",
  textDecoration: "none",
  transition: "border-color 150ms ease, background-color 150ms ease",
  "&:hover": { borderColor: tokens.bleu30, bgcolor: tokens.grisClair1 },
  "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
} as const;

/** The sheet (phones and tablets, from the card; every size from the floating menu): the four AIs, then « Bon à savoir ». */
export function AssistantSheet() {
  const { panel, setPanel } = useCertificate();
  const { prompt, count, name: agencyName } = useAiPrompt();
  const open = panel === "assistant";
  const toast = useCopiedToast();
  // The AIs opened from this opening of the sheet.
  const [opened, setOpened] = useState<AiModel[]>([]);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpened([]);
  }

  const intro = count
    ? `Choisissez votre assistant. Il s’ouvre avec une demande prête pour résumer les ${count.toLocaleString("fr-FR")} avis de ${agencyName}.`
    : `Choisissez votre assistant. Il s’ouvre avec une demande prête pour résumer la page de ${agencyName}.`;

  return (
    <>
      <ResponsiveSheet open={open} onClose={() => setPanel(null)} title="Résumer avec votre IA" leading={<AutoAwesome sx={{ fontSize: 22, color: tokens.vertOs, flexShrink: 0 }} />} closeLabel="Fermer" centered dialogWidth={480}>
        <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.75 }}>
          <Typography sx={{ fontSize: 14, lineHeight: 1.5, color: tokens.bleuFonce }}>{intro}</Typography>

          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 1 }}>
            {models.map((model) => {
              const name = modelName[model];
              const gemini = model === "gemini";
              const done = opened.includes(model);
              return (
                <li key={model}>
                  <ButtonBase
                    component="a"
                    href={hrefFor(model, prompt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={gemini ? "Gemini : copie la demande, puis ouvre Gemini (nouvel onglet)" : `${name} (nouvel onglet)`}
                    onClick={() => {
                      // Gemini, one step (2026-12-14): the request copied, Gemini opened, the toast says how to paste it.
                      if (gemini) {
                        copyText(prompt);
                        toast.show();
                      }
                      setOpened((current) => (current.includes(model) ? current : [...current, model]));
                      track(model, "sheet");
                    }}
                    sx={{ ...rowSx, ...(done ? doneSx : {}) }}
                  >
                    {done ? <CheckRounded aria-hidden sx={{ fontSize: 22, color: tokens.vertOs }} /> : <AiLogo model={model} sx={{ fontSize: 22 }} />}
                    <Box component="span" sx={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{done ? `${name} s’est ouvert` : name}</Box>
                    {!done && gemini && <Box component="span" sx={{ fontSize: 12.5, color: muted }}>copie la demande</Box>}
                    {!done && <OpenInNewRounded aria-hidden sx={{ fontSize: 18, color: muted }} />}
                  </ButtonBase>
                </li>
              );
            })}
          </Box>

          {/* What the visitor's AI says isn't ours: said before they go, for those who keep asking it questions. */}
          <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start", p: 1.5, borderRadius: tokens.radius.ui, bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}` }}>
            <InfoOutlined aria-hidden sx={{ flexShrink: 0, fontSize: 19, color: muted, mt: "1px" }} />
            <Typography sx={{ fontSize: 13, lineHeight: 1.5, color: tokens.bleuFonce }}>
              <Box component="b" sx={{ display: "block", fontWeight: 600 }}>Bon à savoir</Box>
              {disclaimer}
            </Typography>
          </Box>
        </Box>
      </ResponsiveSheet>
      <CopiedToast open={toast.open} onClose={toast.close} />
    </>
  );
}
