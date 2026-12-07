"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { tokens } from "@/theme/theme";
import { AiLogo, aiModels, type AiModel } from "@/variants/finale-blanc/components/ui/AiLogo";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { useAiQuestions, type AiQuestion } from "@/variants/finale-blanc/cases";

// Case 7 (2026-11-26): the ready-made questions depend on the client (reviews, sector, team, agencies): see useAiQuestions.
// « custom » is always offered last, in the sheet.
type Question = string;
const CUSTOM_MAX = 200;

/**
 * Where each AI receives a ready-made question. These are the AIs' own web links: on a phone where the AI's app is
 * installed, iOS and Android hand the link to the app; otherwise it opens in the browser.
 * Gemini has no official way to receive one: the question is copied and Gemini opens empty, for the visitor to paste it.
 */
const aiUrl: Record<AiModel, ((prompt: string) => string) | null> = {
  chatgpt: (prompt) => `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`,
  claude: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
  gemini: null,
  lechat: (prompt) => `https://chat.mistral.ai/chat?q=${encodeURIComponent(prompt)}`,
  perplexity: (prompt) => `https://www.perplexity.ai/search?q=${encodeURIComponent(prompt)}`,
};
const geminiUrl = "https://gemini.google.com/app";

const focusSx = { "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 } } as const;

/** "1. Choisissez votre IA": the 5 AIs as tiles (logo over the name), one chosen. */
function AiChoice({ value, onChange, labelId }: { value: AiModel; onChange: (model: AiModel) => void; labelId: string }) {
  const tm = useTranslations("Assistant.models");
  return (
    <Box role="radiogroup" aria-labelledby={labelId} sx={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 1 }}>
      {aiModels.map((model) => {
        const selected = value === model;
        return (
          <ButtonBase
            key={model}
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(model)}
            sx={{
              flexDirection: "column",
              gap: 0.75,
              minWidth: 0,
              px: 0.25,
              pt: 1.5,
              pb: 1.25,
              borderRadius: "12px",
              border: `1px solid ${selected ? tokens.bleuFonce : tokens.grisMoyen1}`,
              boxShadow: selected ? `inset 0 0 0 1px ${tokens.bleuFonce}` : "none",
              bgcolor: selected ? tokens.grisClair1 : tokens.blanc,
              fontFamily: "inherit",
              transition: "border-color 150ms ease, background-color 150ms ease",
              "&:hover": { bgcolor: tokens.grisClair1 },
              ...focusSx,
            }}
          >
            <AiLogo model={model} sx={{ fontSize: 24 }} />
            <Box component="span" sx={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: { xs: 11.5, sm: 13 }, fontWeight: selected ? 600 : 500, color: tokens.bleuFonce }}>
              {tm(model)}
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/**
 * "2. Votre question" (2026-12-07, option D): the ready-made questions as pills over one field, as in the AIs' own apps.
 * A pill fills the field with its question; typing in the field makes the question the visitor's own (« custom »).
 * No box in a box, no « Poser ma propre question » line.
 */
function QuestionField({ list, value, onChange, custom, onCustomChange, labelId }: { list: AiQuestion[]; value: Question; onChange: (question: Question) => void; custom: string; onCustomChange: (text: string) => void; labelId: string }) {
  const t = useTranslations("VarianteFinale.askAi");
  const hintId = useId();
  const text = value === "custom" ? custom : list.find((item) => item.key === value)?.label ?? "";
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
      <Box role="radiogroup" aria-label="Suggestions" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {list.map((item) => {
          const selected = value === item.key;
          return (
            <ButtonBase
              key={item.key}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(item.key)}
              sx={{
                px: 1.5, py: 0.875, borderRadius: "999px", textAlign: "left", fontFamily: "inherit", fontSize: 14, fontWeight: 500, lineHeight: 1.3,
                border: `1px solid ${selected ? tokens.bleuFonce : tokens.grisMoyen1}`, bgcolor: selected ? tokens.bleuFonce : tokens.blanc, color: selected ? tokens.blanc : tokens.bleuFonce,
                transition: "background-color 150ms ease, border-color 150ms ease",
                "&:hover": { bgcolor: selected ? tokens.bleuFonce : tokens.grisClair1 },
                ...focusSx,
              }}
            >
              {item.label}
            </ButtonBase>
          );
        })}
      </Box>
      <TextField
        fullWidth
        multiline
        minRows={2}
        placeholder={t("customPlaceholder")}
        value={text}
        onChange={(event) => {
          onChange("custom");
          onCustomChange(event.target.value);
        }}
        slotProps={{ htmlInput: { maxLength: CUSTOM_MAX, "aria-labelledby": labelId, "aria-describedby": hintId } }}
        sx={{
          "& .MuiOutlinedInput-root": { borderRadius: "12px", fontSize: 15, lineHeight: 1.45, color: tokens.bleuFonce, bgcolor: tokens.blanc },
          "& .MuiOutlinedInput-notchedOutline": { borderColor: tokens.grisMoyen1 },
          "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": { borderColor: tokens.gris },
          "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: tokens.bleuFonce, borderWidth: "1.5px" },
        }}
      />
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 2, mt: -0.5, fontSize: 12.5, lineHeight: 1.4, color: tokens.gris }}>
        <span id={hintId}>{t("customHint")}</span>
        <Box component="span" sx={{ flexShrink: 0 }}>{text.length}/{CUSTOM_MAX}</Box>
      </Box>
    </Box>
  );
}

/**
 * The "Demandez à votre IA" sheet: what it is, then the AI and the question; the button opens that AI
 * (its app on a phone where it is installed) with the question ready to send. Opened by the card and by the floating card.
 */
function AskYourAiSheet({ list, reads, question, setQuestion, onCopied }: { list: AiQuestion[]; reads: string; question: Question; setQuestion: (question: Question) => void; onCopied: () => void }) {
  const t = useTranslations("VarianteFinale.askAi");
  const tm = useTranslations("Assistant.models");
  const { agency, panel, setPanel, assistantModel: model, setAssistantModel } = useCertificate();
  const [custom, setCustom] = useState("");
  const aiLabelId = useId();
  const questionLabelId = useId();
  const close = () => setPanel(null);

  const ready = question !== "custom" || custom.trim().length > 0;
  // The page as published, without the hash or the query (built on the client, at the tap).
  const prompt = () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    const ready = list.find((item) => item.key === question) ?? list[0];
    return question === "custom" ? t("prompts.custom", { question: custom.trim(), name: agency.name, city: agency.city, url }) : ready.prompt(url);
  };
  const build = aiUrl[model];

  const stepTitle = { fontSize: 16, fontWeight: 600, lineHeight: 1.4, color: tokens.bleuFonce } as const;

  return (
    <ResponsiveSheet
      open={panel === "assistant"}
      onClose={close}
      title={t("sheetTitle")}
      closeLabel={t("close")}
      footer={
        <Box sx={{ p: 2, pt: 1.5, flexShrink: 0, borderTop: `1px solid ${tokens.grisMoyen1}`, display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography sx={{ fontSize: 12.5, lineHeight: 1.45, color: tokens.gris }}>{model === "gemini" ? t("noteCopy") : t("note", { model: tm(model) })}</Typography>
          {/* 2026-12-07: no « Fermer » (the × at the top closes it); « Ouvrir … » takes the full width. */}
          <Box sx={{ display: "flex", "& > *": { flex: 1 } }}>
            {/* A real link, so the phone can hand it to the AI's app. */}
            <CtaButton
              href={build ? "#" : geminiUrl}
              target="_blank"
              rel="noopener noreferrer"
              disabled={!ready}
              onClick={(event: React.MouseEvent<HTMLElement>) => {
                const text = prompt();
                if (build) {
                  event.currentTarget.setAttribute("href", build(text));
                } else {
                  void navigator.clipboard?.writeText(text);
                  onCopied();
                }
                close();
              }}
            >
              {t("openButton", { model: tm(model) })}
            </CtaButton>
          </Box>
        </Box>
      }
    >
      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Typography sx={{ fontSize: 14, lineHeight: 1.55, color: tokens.bleuFonce }}>
          Posez vos questions sur <Box component="strong" sx={{ fontWeight: 600 }}>{agency.name} · {agency.city}</Box> à l’IA que vous utilisez déjà. Elle lit cette page ({reads}) pour vous répondre.
        </Typography>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography id={aiLabelId} component="h3" sx={stepTitle}>{t("stepAi")}</Typography>
          <AiChoice value={model} onChange={setAssistantModel} labelId={aiLabelId} />
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography id={questionLabelId} component="h3" sx={stepTitle}>{t("stepQuestionField")}</Typography>
          <QuestionField list={list} value={question} onChange={setQuestion} custom={custom} onCustomChange={setCustom} labelId={questionLabelId} />
        </Box>
      </Box>
    </ResponsiveSheet>
  );
}

/** Anchor of the card. */
export const askYourAiId = "demander-ia";


/**
 * "Demandez à votre IA" (its own card, under the hero), in the style of "Vous êtes une entreprise ?": side by side at every size,
 * the pitch on the left, the 5 AIs as white tiles on the right, the ready-made questions as pills. Every part opens the sheet:
 * a tile with that AI chosen, a pill with that question chosen.
 * Phones: compact (no description, a short button, small logo tiles 3 + 2, no question pills: the sheet has them).
 * Tablets: the same with the description and named tiles. From 900 px: two halves, the 5 tiles in a row with the pills under them.
 */
export function AskYourAi() {
  const t = useTranslations("VarianteFinale.askAi");
  const tm = useTranslations("Assistant.models");
  const { agency, team, reviews, openAssistant } = useCertificate();
  const { questions: list, reads } = useAiQuestions(agency, team, reviews);
  const [question, setQuestion] = useState<Question>(list[0].key);
  const [copied, setCopied] = useState(false);
  const titleId = useId();

  return (
    <Box
      component="section"
      id={askYourAiId}
      aria-labelledby={titleId}
      sx={{
        position: "relative",
        scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`,
        borderRadius: "20px",
        overflow: "hidden",
        boxShadow: tokens.shadowCardSoft,
        // A white card like the others (2026-12-02), the text in the page's navy.
        bgcolor: tokens.blanc,
        color: tokens.bleuFonce,
        display: "grid",
        // Phones and tablets (2026-12-02): one column, the title, the tiles in a row, the button. Desktop: two halves.
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1fr)" },
        gridTemplateRows: { xs: "auto", md: "1fr auto auto 1fr" },
        gridTemplateAreas: { xs: '"pitch" "tiles" "cta"', md: '"pitch ." "pitch tiles" "pitch cta" "pitch ."' },
      }}
    >
      {/* 2026-11-26: no yellow button and no chevron on the right, on every screen size: the whole card opens the sheet, and the
          title is followed by « Demandez à votre IA › ». The logo tiles and the question pills stay their own buttons above it. */}
      <Box
        component="button"
        type="button"
        onClick={() => openAssistant()}
        aria-haspopup="dialog"
        aria-label={t("cta")}
        sx={{ display: "block", position: "absolute", inset: 0, zIndex: 1, m: 0, p: 0, border: 0, borderRadius: "inherit", bgcolor: "transparent", cursor: "pointer", "&:focus-visible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: -3 } }}
      />

      <Box sx={{ gridArea: "pitch", position: "relative", minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: { xs: 1, md: 1.5 }, px: { xs: 2, sm: 3, md: 4.5 }, pt: { xs: 2.5, sm: 3, md: 4.5 }, pb: { xs: 0, md: 4.5 } }}>
        <Typography id={titleId} component="h2" sx={{ fontSize: { xs: 18, sm: 22, md: 28 }, "@media (max-width:374.95px)": { fontSize: 16 }, fontWeight: 700, lineHeight: 1.2, letterSpacing: { xs: "-0.3px", md: "-0.5px" }, textWrap: "balance" }}>{t("heading", { name: agency.name })}</Typography>
        <Typography sx={{ display: { xs: "none", sm: "block" }, fontSize: 14, lineHeight: 1.6, color: tokens.gris }}>Choisissez votre IA et une question : elle lit cette page ({reads}) et vous répond en quelques secondes.</Typography>
      </Box>

      {/* The 5 in a row: logos only on phones, with their names from tablets; from 900 px every other one a little lower. */}
      <Box
        component="ul"
        aria-label={t("listLabel")}
        sx={{
          gridArea: "tiles",
          position: "relative",
          zIndex: 2,
          alignSelf: "center",
          justifySelf: { xs: "stretch", md: "center" },
          listStyle: "none",
          m: 0,
          px: { xs: 2, sm: 3, md: 4.5 },
          pt: { xs: 2, sm: 2.5, md: 0 },
          pb: { xs: 0, md: 1.75 },
          display: "flex",
          flexWrap: "nowrap",
          justifyContent: { xs: "space-between", md: "center" },
          gap: { xs: 0.75, sm: 1, md: 1.25 },
        }}
      >
        {aiModels.map((model, index) => (
          <Box component="li" key={model} sx={{ width: { xs: 46, sm: 66, md: 76 } }}>
            <ButtonBase
              onClick={() => openAssistant(model)}
              aria-haspopup="dialog"
              aria-label={t("askWith", { model: tm(model) })}
              sx={{
                width: "100%",
                height: { xs: 46, sm: 66, md: 84 },
                flexDirection: "column",
                gap: { sm: 0.75, md: 1 },
                borderRadius: { xs: "12px", md: "14px" },
                bgcolor: tokens.blanc,
                color: tokens.bleuFonce,
                fontFamily: "inherit",
                border: `1px solid ${tokens.grisMoyen1}`,
                boxShadow: "0 6px 16px rgba(4, 27, 68, 0.08)",
                transform: { md: index % 2 ? "translateY(14px)" : "none" },
                transition: "box-shadow 200ms ease",
                "&:hover": { boxShadow: `0 10px 24px rgba(4, 27, 68, 0.14), 0 0 0 2px ${tokens.vertOs}` },
                "&.Mui-focusVisible": { outline: `3px solid ${tokens.bleuFonce}`, outlineOffset: 2 },
              }}
            >
              <AiLogo model={model} sx={{ fontSize: { xs: 22, sm: 24, md: 30 } }} />
              <Box component="span" sx={{ display: { xs: "none", sm: "block" }, maxWidth: "100%", px: 0.25, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: { sm: 10, md: 11 }, fontWeight: 600 }}>{tm(model)}</Box>
            </ButtonBase>
          </Box>
        ))}
      </Box>

      {/* 2026-12-02: « Demandez à votre IA » as a secondary (outlined) button under the tiles (desktop: the width of the right half, like Lire les
          avis in Démarche Qualité), instead of the line under the title and the question pills. */}
      <Box sx={{ gridArea: "cta", position: "relative", zIndex: 2, display: "flex", justifyContent: "center", px: { xs: 2, sm: 3, md: 4.5 }, pt: { xs: 2, sm: 2.5, md: 3.5 }, pb: { xs: 2, sm: 3, md: 0 } }}>
        <CtaButton variant="secondary" onClick={() => openAssistant()} aria-haspopup="dialog" sx={{ width: "100%", px: 2.5, bgcolor: tokens.blanc }}>
          {t("eyebrow")}
        </CtaButton>
      </Box>

      <AskYourAiSheet list={list} reads={reads} question={question} setQuestion={setQuestion} onCopied={() => setCopied(true)} />
      <Snackbar open={copied} autoHideDuration={4000} onClose={() => setCopied(false)} message={t("copied")} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
    </Box>
  );
}
