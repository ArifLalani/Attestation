"use client";

import AutoAwesome from "@mui/icons-material/AutoAwesome";
import CheckRounded from "@mui/icons-material/CheckRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Link from "@mui/material/Link";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { tokens } from "@/theme/theme";
import { AiLogo, type AiModel } from "@/variants/finale-blanc/components/ui/AiLogo";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { useAiQuestions } from "@/variants/finale-blanc/cases";

/**
 * « Résumer avec votre IA » (2026-12-14, the PO's V1 decision): Opinion System has no AI of its own. The visitor is invited
 * to summarise the page with their own AI, with a ready-made request, and told plainly that the AI's answers aren't checked
 * by Opinion System (only the reviews and score on the page count). ChatGPT, Claude and Perplexity open in a new tab with
 * the request filled in. Gemini can't receive one: the request is copied, a toast confirms it, and its row explains the two
 * steps (open Gemini, paste). Opens from the button in Les avis, the no-reviews card and the floating menu.
 */

const muted = "#5b6b85";

const models: AiModel[] = ["chatgpt", "claude", "gemini", "perplexity"];
const modelName: Record<AiModel, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", lechat: "Le Chat", perplexity: "Perplexity" };
/** The AIs' web links with the request filled in. Gemini has none. */
const aiUrl: Partial<Record<AiModel, (prompt: string) => string>> = {
  chatgpt: (prompt) => `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`,
  claude: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
  perplexity: (prompt) => `https://www.perplexity.ai/search?q=${encodeURIComponent(prompt)}`,
};
const geminiUrl = "https://gemini.google.com/app";

const noSubscribe = () => () => {};
const publishedUrl = () => `${window.location.origin}${window.location.pathname}`;

/** Tracking: which AI was chosen (and, for Gemini, each copy). Never any text. */
function track(ai: AiModel, kind: "open" | "copy") {
  const layer = (window as unknown as { dataLayer?: object[] }).dataLayer;
  layer?.push({ event: "ask_ai", ai, kind, placement: "summary" });
}

/** Copies text, with the old fallback where the clipboard API is missing (a page opened over plain http). */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

const sparkle = (size: number) => <AutoAwesome sx={{ fontSize: size, color: tokens.vertOs, flexShrink: 0 }} />;

/**
 * « Résumer avec votre IA »: a light green button, the sparkle in a white tile, « 4 assistants au choix », the four AIs' logos on the right, and the Réputation
 * score's shine sweeping across it every 5 s while it is on screen (never with reduced motion).
 */
export function AskAiButton({ sx }: { sx?: object }) {
  const { openAssistant } = useCertificate();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const shineRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const button = buttonRef.current;
    const shine = shineRef.current;
    if (!button || !shine || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let animation: Animation | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) return animation?.pause();
        if (animation) return animation.play();
        animation = shine.animate(
          [
            { opacity: 0, transform: "translateX(-78%)", easing: "cubic-bezier(.25,.6,.45,1)" },
            { opacity: 1, transform: "translateX(-40%)", offset: 0.1 },
            { opacity: 0.9, transform: "translateX(31%)", offset: 0.29 },
            { opacity: 0, transform: "translateX(78%)", offset: 0.42 },
            { opacity: 0, transform: "translateX(78%)" },
          ],
          { duration: 5000, iterations: Infinity },
        );
      },
      { threshold: 0.6 },
    );
    observer.observe(button);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }, []);
  return (
    <ButtonBase
      ref={buttonRef}
      onClick={() => openAssistant()}
      aria-haspopup="dialog"
      sx={{
        position: "relative",
        overflow: "hidden",
        isolation: "isolate",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "flex-start",
        gap: { xs: 1, sm: 1.25 },
        minHeight: 52,
        py: "7px",
        pl: { xs: 1.75, sm: 1 },
        pr: { xs: 1.5, sm: 1.75 },
        borderRadius: "8px",
        border: "1px solid rgba(67, 182, 163, 0.45)",
        bgcolor: "rgba(67, 182, 163, 0.08)",
        color: tokens.bleuFonce,
        fontFamily: "inherit",
        textAlign: "left",
        transition: "background-color 150ms ease",
        "&:hover": { bgcolor: "rgba(67, 182, 163, 0.14)" },
        "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
        ...sx,
      }}
    >
      {/* The shine: white with a green tint at its edges, under the content. */}
      <Box
        ref={shineRef}
        component="span"
        aria-hidden
        sx={{
          position: "absolute",
          inset: "-55%",
          zIndex: -1,
          pointerEvents: "none",
          opacity: 0,
          background: "linear-gradient(108deg, transparent 28%, rgba(67,182,163,0.16) 40%, rgba(255,255,255,0.95) 48%, rgba(67,182,163,0.14) 56%, transparent 70%)",
        }}
      />
      {/* Phones: no sparkle square, so the title stays whole beside the logos (they already say "AI"). */}
      <Box component="span" sx={{ width: 34, height: 34, borderRadius: "8px", bgcolor: tokens.blanc, boxShadow: "0 1px 4px rgba(67, 182, 163, 0.25)", display: { xs: "none", sm: "grid" }, placeItems: "center", flexShrink: 0 }}>
        {sparkle(19)}
      </Box>
      <Box component="span" sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
        <Box component="span" sx={{ fontSize: 14, fontWeight: 600 }}>Résumer avec votre IA</Box>
        <Box component="span" sx={{ fontSize: 12, color: muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>4 assistants au choix</Box>
      </Box>
      {/* 2026-12-14 (user's pick): the four AIs' logos on the right, in small white rounds that overlap. */}
      <Box component="span" role="img" aria-label="ChatGPT, Claude, Gemini, Perplexity" sx={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
        {models.map((model, index) => (
          <Box key={model} component="span" sx={{ width: { xs: 23, sm: 26 }, height: { xs: 23, sm: 26 }, ml: index ? { xs: "-7px", sm: "-6px" } : 0, borderRadius: "50%", bgcolor: tokens.blanc, border: `1px solid ${tokens.grisMoyen1}`, boxShadow: "0 1px 2px rgba(4, 27, 68, 0.08)", display: "grid", placeItems: "center" }}>
            <AiLogo model={model} sx={{ fontSize: { xs: 12.5, sm: 14 } }} />
          </Box>
        ))}
      </Box>
      <Chevron sx={{ ml: 0.25 }} />
    </ButtonBase>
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
const doneSx = { borderColor: tokens.vertOs, bgcolor: tokens.successLight2, "&:hover": { borderColor: tokens.vertOs, bgcolor: tokens.successLight2 } } as const;
const stepNumber = (n: number) => (
  <Box component="span" aria-hidden sx={{ flexShrink: 0, width: 22, height: 22, borderRadius: "50%", bgcolor: tokens.bleuFonce, color: tokens.blanc, fontSize: 12, fontWeight: 600, display: "grid", placeItems: "center" }}>
    {n}
  </Box>
);

export function AssistantSheet() {
  const { agency, team, reviews, panel, setPanel } = useCertificate();
  const { questions } = useAiQuestions(agency, team, reviews);
  // Phones and tablets paste with a long press, computers with the keyboard.
  const touch = useMediaQuery("(pointer: coarse)", { noSsr: true });
  const open = panel === "assistant";
  const pageUrl = useSyncExternalStore(noSubscribe, publishedUrl, () => "");
  const prompt =
    (reviews.length ? questions.find((question) => question.key === "reviews")?.prompt(pageUrl) : undefined) ??
    `Résume la page Opinion System de ${agency.name} (${agency.city}) : ${pageUrl}`;
  // The AIs opened from this opening of the sheet, and whether Gemini's steps are shown.
  const [opened, setOpened] = useState<AiModel[]>([]);
  const [geminiSteps, setGeminiSteps] = useState(false);
  const [toast, setToast] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOpened([]);
      setGeminiSteps(false);
    }
  }

  const copyForGemini = () => {
    void copyText(prompt);
    setGeminiSteps(true);
    setToast(false);
    // A fresh toast each time (closing then opening restarts its timer).
    window.setTimeout(() => setToast(true), 0);
    track("gemini", "copy");
  };

  const intro = reviews.length
    ? `Choisissez votre assistant. Il s’ouvre avec une demande prête pour résumer les ${reviews.length.toLocaleString("fr-FR")} avis de ${agency.name}.`
    : `Choisissez votre assistant. Il s’ouvre avec une demande prête pour résumer la page de ${agency.name}.`;

  return (
    <>
      <ResponsiveSheet open={open} onClose={() => setPanel(null)} title="Résumer avec votre IA" leading={sparkle(22)} closeLabel="Fermer" centered dialogWidth={480}>
        <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.75 }}>
          <Typography sx={{ fontSize: 14, lineHeight: 1.5, color: tokens.bleuFonce }}>{intro}</Typography>

          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 1 }}>
            {models.map((model) => {
              const name = modelName[model];
              const build = aiUrl[model];
              if (build) {
                const done = opened.includes(model);
                return (
                  <li key={model}>
                    <ButtonBase
                      component="a"
                      href={build(prompt)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${name} (nouvel onglet)`}
                      onClick={() => {
                        setOpened((current) => (current.includes(model) ? current : [...current, model]));
                        track(model, "open");
                      }}
                      sx={{ ...rowSx, ...(done ? doneSx : {}) }}
                    >
                      {done ? <CheckRounded aria-hidden sx={{ fontSize: 22, color: tokens.vertOs }} /> : <AiLogo model={model} sx={{ fontSize: 22 }} />}
                      <Box component="span" sx={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{done ? `${name} s’est ouvert` : name}</Box>
                      {!done && <OpenInNewRounded aria-hidden sx={{ fontSize: 18, color: muted }} />}
                    </ButtonBase>
                  </li>
                );
              }
              // Gemini: copy first, then the two steps.
              return (
                <li key={model}>
                  {geminiSteps ? (
                    <Box sx={{ border: `1px solid ${tokens.vertOs}`, borderRadius: tokens.radius.ui, bgcolor: "#f3fcf8", p: 2, display: "flex", flexDirection: "column", gap: 1.25 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                        <AiLogo model={model} sx={{ fontSize: 22 }} />
                        <Typography component="span" sx={{ flex: 1, fontSize: 15, fontWeight: 600, color: tokens.bleuFonce }}>{name}</Typography>
                        <Typography component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, fontSize: 12.5, fontWeight: 600, color: "#1f8a78" }}>
                          <CheckRounded aria-hidden sx={{ fontSize: 17 }} />
                          Demande copiée
                        </Typography>
                      </Box>
                      <Typography sx={{ fontSize: 13.5, lineHeight: 1.5, color: tokens.bleuFonce }}>Gemini ne reçoit pas la demande automatiquement : il faut la coller.</Typography>
                      <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 1, fontSize: 13.5, lineHeight: 1.45, color: tokens.bleuFonce }}>
                        <Box component="li" sx={{ display: "flex", gap: 1.25 }}>{stepNumber(1)}<span>Ouvrez Gemini avec le bouton jaune.</span></Box>
                        <Box component="li" sx={{ display: "flex", gap: 1.25 }}>
                          {stepNumber(2)}
                          {touch ? (
                            <span>Dans Gemini, appuyez longuement dans le champ de saisie, puis sur <b>Coller</b>.</span>
                          ) : (
                            <span>Dans Gemini, cliquez dans le champ de saisie et collez avec <b>Ctrl + V</b> (<b>⌘ + V</b> sur Mac).</span>
                          )}
                        </Box>
                      </Box>
                      <CtaButton href={geminiUrl} target="_blank" rel="noopener noreferrer" onClick={() => track(model, "open")} sx={{ width: "100%" }}>
                        Ouvrir Gemini
                      </CtaButton>
                      <Typography sx={{ fontSize: 12, color: muted, textAlign: "center" }}>
                        Rien ne s’est collé ?{" "}
                        <Link component="button" type="button" onClick={copyForGemini} sx={{ fontSize: "inherit", fontWeight: 600, color: tokens.bleu600, verticalAlign: "baseline" }}>
                          Copier à nouveau
                        </Link>
                      </Typography>
                    </Box>
                  ) : (
                    <ButtonBase onClick={copyForGemini} aria-label={`${name} : copier la demande, puis la coller dans Gemini`} sx={rowSx}>
                      <AiLogo model={model} sx={{ fontSize: 22 }} />
                      <Box component="span" sx={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{name}</Box>
                      <Box component="span" sx={{ fontSize: 12, color: muted }}>copier, puis coller</Box>
                      <ContentCopyRounded aria-hidden sx={{ fontSize: 17, color: muted }} />
                    </ButtonBase>
                  )}
                </li>
              );
            })}
          </Box>

          {/* What the visitor's AI says isn't ours: said before they go, for those who keep asking it questions. */}
          <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start", p: 1.5, borderRadius: tokens.radius.ui, bgcolor: tokens.grisClair1, border: `1px solid ${tokens.grisMoyen1}` }}>
            <InfoOutlined aria-hidden sx={{ flexShrink: 0, fontSize: 19, color: muted, mt: "1px" }} />
            <Typography sx={{ fontSize: 13, lineHeight: 1.5, color: tokens.bleuFonce }}>
              <Box component="b" sx={{ display: "block", fontWeight: 600 }}>Bon à savoir</Box>
              Opinion System ne contrôle pas les réponses des IA. Elles peuvent être incomplètes ou inexactes, surtout si vous posez d’autres questions. Les avis et la note affichés sur cette page font foi.
            </Typography>
          </Box>
        </Box>
      </ResponsiveSheet>
      <Snackbar
        open={toast}
        autoHideDuration={4500}
        onClose={(_, reason) => reason !== "clickaway" && setToast(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ zIndex: 2000 }}
        slotProps={{ content: { sx: { bgcolor: tokens.bleuFonce, color: tokens.blanc, borderRadius: tokens.radius.ui, fontSize: 14, boxShadow: "0 6px 20px rgba(4,27,68,.3)" } } }}
        message={
          <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1.25 }}>
            <CheckRounded aria-hidden sx={{ fontSize: 19, color: tokens.vertOs2 }} />
            <span>
              <b>Demande copiée.</b> Il ne reste qu’à la coller dans Gemini.
            </span>
          </Box>
        }
      />
    </>
  );
}
