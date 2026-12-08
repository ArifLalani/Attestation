"use client";

import AutoAwesome from "@mui/icons-material/AutoAwesome";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { tokens } from "@/theme/theme";
import { AiLogo, aiModels, type AiModel } from "@/variants/finale-blanc/components/ui/AiLogo";
import { useAiQuestions } from "@/variants/finale-blanc/cases";

/**
 * « Demandez à votre IA », 2026-12-08 (email after the meeting with Reda and Jean-François; layout « Le champ décide »).
 * Opinion System has no AI of its own: every question goes to the visitor's own AI, through that AI's web link (its app on a
 * phone where it is installed). One bar at the foot of the Réputation card, level with the reviews:
 * - the field empty, an AI button summarises the reviews in that AI (« ou résumer avec »);
 * - a question typed (or a ready-made one chosen), the same buttons send it (« Demander à »);
 * - Entrée before choosing an AI points at the buttons (« Choisissez votre IA »).
 * Four AIs (no Le Chat), light grey buttons with each logo in its colour. No sheet.
 */
const barModels = aiModels.filter((model) => model !== "lechat");
const CUSTOM_MAX = 200;

/** The AIs' own links. Gemini can't receive a question: it is copied and Gemini opens empty, for the visitor to paste it. */
const aiUrl: Record<AiModel, ((prompt: string) => string) | null> = {
  chatgpt: (prompt) => `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`,
  claude: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
  gemini: null,
  lechat: (prompt) => `https://chat.mistral.ai/chat?q=${encodeURIComponent(prompt)}`,
  perplexity: (prompt) => `https://www.perplexity.ai/search?q=${encodeURIComponent(prompt)}`,
};
const geminiUrl = "https://gemini.google.com/app";

/** Anchor of the bar (the floating « Demander à l'IA » scrolls to it). */
export const askYourAiId = "demander-ia";
const fieldId = `${askYourAiId}-question`;

const noSubscribe = () => () => {};
const publishedUrl = () => `${window.location.origin}${window.location.pathname}`;

/** The floating « Demander à l'IA »: brings the bar to the middle of the screen and puts the cursor in the field. */
export function focusAskAi() {
  const bar = document.getElementById(askYourAiId);
  const field = document.getElementById(fieldId) as HTMLInputElement | null;
  if (!bar || !field) return;
  bar.scrollIntoView({ behavior: "smooth", block: "center" });
  window.setTimeout(() => field.focus({ preventScroll: true }), 400);
}

/**
 * Tracking (kept, per the email): which AI, a summary or a question, a ready-made question or the visitor's own.
 * Never the text typed. Goes to the tag manager's data layer when the page has one.
 */
function track(ai: AiModel, kind: "summary" | "suggestion" | "question", suggestion?: string) {
  const layer = (window as unknown as { dataLayer?: object[] }).dataLayer;
  layer?.push({ event: "ask_ai", ai, kind, suggestion, placement: "reputation" });
}

export function AskYourAi() {
  const t = useTranslations("VarianteFinale.askAi");
  const tm = useTranslations("Assistant.models");
  const { agency, team, reviews } = useCertificate();
  const { questions } = useAiQuestions(agency, team, reviews);
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up("md"));
  const headingId = useId();
  const [text, setText] = useState("");
  // The ready-made questions show once the field has been used, and stay while it is empty or holds one of them,
  // so they don't vanish under the thumb on the way to an AI button.
  const [touched, setTouched] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [copied, setCopied] = useState(false);
  // The page as published, without the hash or the query (empty on the server, read in the browser).
  const pageUrl = useSyncExternalStore(noSubscribe, publishedUrl, () => "");
  useEffect(() => {
    if (!nudge) return;
    const timer = window.setTimeout(() => setNudge(false), 2500);
    return () => window.clearTimeout(timer);
  }, [nudge]);

  const hasReviews = reviews.length > 0;
  const summary = questions.find((question) => question.key === "reviews");
  const suggestions = questions.filter((question) => question.key !== "reviews");
  const question = text.trim();
  const chosen = suggestions.find((item) => item.label === question);
  const summarising = !question && Boolean(summary);
  const showSuggestions = touched && (!question || Boolean(chosen));

  const prompt = () => {
    if (chosen) return chosen.prompt(pageUrl);
    if (question) return t("prompts.custom", { question, name: agency.name, city: agency.city, url: pageUrl });
    return summary?.prompt(pageUrl) ?? "";
  };
  const label = nudge ? t("chooseAi") : summarising ? (wide ? t("summarizeWith") : t("summarizeWithLong")) : t("askTo");

  return (
    <Box
      id={askYourAiId}
      component="form"
      role="search"
      aria-labelledby={headingId}
      // Entrée: the AI is still to choose.
      onSubmit={(event: React.FormEvent) => {
        event.preventDefault();
        if (question) setNudge(true);
      }}
      sx={{ borderTop: `1px solid ${tokens.grisMoyen1}`, pt: { xs: 2.25, md: 2.5 }, color: tokens.bleuFonce }}
    >
      <Typography id={headingId} component="h3" sx={{ fontSize: { xs: 15, md: 16 }, fontWeight: 600, lineHeight: 1.4, mb: { xs: 1.25, md: 1.5 } }}>
        {hasReviews ? t("barHeading") : t("barHeadingNoReviews", { name: agency.name })}{" "}
        <Box component="span" sx={{ display: { xs: "block", md: "inline" }, mt: { xs: 0.25, md: 0 }, fontSize: { xs: 13.5, md: 16 }, fontWeight: 400, color: "#5b6b85" }}>{t("barSub")}</Box>
      </Typography>

      <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, alignItems: { md: "center" }, gap: { xs: 0, md: 1.5 } }}>
        <Box
          component="label"
          htmlFor={fieldId}
          sx={{
            flex: { md: 1 },
            minWidth: 0,
            display: "flex",
            alignItems: "center",
            gap: 1.25,
            height: { xs: 48, md: 45 },
            px: 1.75,
            borderRadius: "8px",
            border: `1.5px solid ${tokens.vertOs}`,
            bgcolor: tokens.blanc,
            cursor: "text",
            transition: "box-shadow 150ms ease",
            "&:focus-within": { borderWidth: "2px", px: "13px", boxShadow: "0 0 0 3px rgba(67, 182, 163, 0.15)" },
          }}
        >
          <AutoAwesome sx={{ fontSize: 18, color: tokens.vertOs, flexShrink: 0 }} />
          <Box
            component="input"
            id={fieldId}
            type="text"
            enterKeyHint="go"
            autoComplete="off"
            maxLength={CUSTOM_MAX}
            value={text}
            placeholder={wide ? t("placeholder", { name: agency.name }) : t("placeholderShort")}
            aria-labelledby={headingId}
            onFocus={() => setTouched(true)}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setText(event.target.value)}
            sx={{ flex: 1, minWidth: 0, height: "100%", p: 0, border: 0, outline: 0, bgcolor: "transparent", font: "inherit", fontSize: { xs: 16, md: 14 }, color: tokens.bleuFonce, "&::placeholder": { color: tokens.gris, opacity: 1 } }}
          />
        </Box>

        {/* Phones: the ready-made questions under the field, before the AIs. */}
        {showSuggestions && !wide && <Suggestions items={suggestions.map((item) => item.label)} active={chosen?.label} onPick={setText} />}

        <Box
          component="span"
          aria-live="polite"
          sx={{
            mt: { xs: 1.75, md: 0 },
            mb: { xs: 1, md: 0 },
            minWidth: { md: 118 },
            textAlign: { md: "right" },
            flexShrink: 0,
            fontSize: { xs: 13, md: 13.5 },
            whiteSpace: "nowrap",
            fontWeight: summarising && !nudge ? 400 : 600,
            color: nudge ? tokens.vertOs : summarising ? "#5b6b85" : tokens.bleuFonce,
          }}
        >
          {label}
        </Box>

        <Box component="ul" aria-label={t("listLabel")} sx={{ listStyle: "none", m: 0, p: 0, display: { xs: "grid", md: "flex" }, gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: { xs: 0.75, md: 1 }, flexShrink: 0 }}>
          {barModels.map((model) => {
            const build = aiUrl[model];
            const name = tm(model);
            return (
              <li key={model}>
                <ButtonBase
                  component="a"
                  href={build ? build(prompt()) : geminiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={summarising ? t("summaryWith", { model: name }) : t("askWith", { model: name })}
                  onClick={() => {
                    if (!build) {
                      void navigator.clipboard?.writeText(prompt());
                      setCopied(true);
                    }
                    track(model, summarising ? "summary" : chosen ? "suggestion" : "question", chosen?.key);
                  }}
                  sx={{
                    width: "100%",
                    height: { xs: 64, md: 45 },
                    flexDirection: { xs: "column", md: "row" },
                    gap: { xs: 0.75, md: 1 },
                    px: { xs: 0.5, md: 1.75 },
                    borderRadius: "8px",
                    bgcolor: tokens.grisClair2,
                    color: tokens.bleuFonce,
                    fontFamily: "inherit",
                    fontSize: { xs: 12, md: 14 },
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    boxShadow: nudge ? `inset 0 0 0 2px ${tokens.vertOs}` : "none",
                    transition: "background-color 150ms ease, box-shadow 150ms ease",
                    "&:hover": { bgcolor: tokens.grisMoyen1 },
                    "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
                  }}
                >
                  <AiLogo model={model} sx={{ fontSize: { xs: 22, md: 20 } }} />
                  {name}
                </ButtonBase>
              </li>
            );
          })}
        </Box>
      </Box>

      {/* Desktop: the ready-made questions under the bar. */}
      {showSuggestions && wide && <Suggestions items={suggestions.map((item) => item.label)} active={chosen?.label} onPick={setText} />}

      <Snackbar open={copied} autoHideDuration={4000} onClose={() => setCopied(false)} message={t("copied")} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
    </Box>
  );
}

/** Ready-made questions: a tap writes the question in the field; the AI buttons then send it. */
function Suggestions({ items, active, onPick }: { items: string[]; active?: string; onPick: (text: string) => void }) {
  const t = useTranslations("VarianteFinale.askAi");
  return (
    <Box
      component="ul"
      aria-label={t("questionsLabel")}
      sx={{
        listStyle: "none",
        m: 0,
        p: 0,
        mt: 1.25,
        display: "flex",
        gap: 1,
        // Phones: one line that scrolls sideways.
        flexWrap: { xs: "nowrap", md: "wrap" },
        overflowX: { xs: "auto", md: "visible" },
        scrollbarWidth: "none",
        mx: { xs: -1.5, md: 0 },
        px: { xs: 1.5, md: 0 },
      }}
    >
      {items.map((item) => {
        const selected = item === active;
        return (
          <li key={item}>
            <ButtonBase
              type="button"
              // Keeps the cursor in the field.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(selected ? "" : item)}
              aria-pressed={selected}
              sx={{
                height: 32,
                px: 1.5,
                borderRadius: "16px",
                border: `1px solid ${selected ? tokens.bleuFonce : tokens.grisMoyen1}`,
                bgcolor: selected ? tokens.bleuFonce : tokens.blanc,
                color: selected ? tokens.blanc : tokens.bleuFonce,
                fontFamily: "inherit",
                fontSize: 13,
                fontWeight: 500,
                whiteSpace: "nowrap",
                "&:hover": { bgcolor: selected ? tokens.bleuFonce : tokens.grisClair1 },
                "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
              }}
            >
              {item}
            </ButtonBase>
          </li>
        );
      })}
    </Box>
  );
}
