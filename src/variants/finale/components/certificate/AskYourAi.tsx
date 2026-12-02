"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Radio from "@mui/material/Radio";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { tokens } from "@/theme/theme";
import { AiLogo, aiModels, type AiModel } from "@/variants/finale/components/ui/AiLogo";
import { CtaButton } from "@/variants/finale/components/ui/CtaButton";
import { ResponsiveSheet } from "@/variants/finale/components/ui/ResponsiveSheet";
import { useAiQuestions, type AiQuestion } from "@/variants/finale/cases";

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

/** "2. Choisissez votre question": the 3 ready-made questions and "Poser ma propre question" (a field opens under it). */
function QuestionChoice({ list, value, onChange, custom, onCustomChange, labelId }: { list: AiQuestion[]; value: Question; onChange: (question: Question) => void; custom: string; onCustomChange: (text: string) => void; labelId: string }) {
  const t = useTranslations("VarianteFinale.askAi");
  const name = useId();
  return (
    <Box role="radiogroup" aria-labelledby={labelId} sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {[...list.map((item) => item.key), "custom"].map((question) => {
        const selected = value === question;
        return (
          <Box key={question} sx={{ borderRadius: "12px", border: `1px solid ${selected ? tokens.bleuFonce : tokens.grisMoyen1}`, boxShadow: selected ? `inset 0 0 0 1px ${tokens.bleuFonce}` : "none", bgcolor: selected ? tokens.grisClair1 : tokens.blanc, transition: "border-color 150ms ease, background-color 150ms ease" }}>
            <Box component="label" sx={{ display: "flex", alignItems: "center", gap: 0.5, pl: 0.5, pr: 1.5, minHeight: 52, cursor: "pointer" }}>
              <Radio name={name} checked={selected} onChange={() => onChange(question)} sx={{ color: tokens.gris, "&.Mui-checked": { color: tokens.bleuFonce } }} />
              <Typography component="span" sx={{ fontSize: 15, fontWeight: selected ? 600 : 500, color: tokens.bleuFonce }}>{question === "custom" ? t("questions.custom") : list.find((item) => item.key === question)?.label}</Typography>
            </Box>
            {question === "custom" && selected && (
              <Box sx={{ px: 1.5, pb: 1.5 }}>
                <TextField
                  autoFocus
                  fullWidth
                  multiline
                  minRows={2}
                  label={t("customLabel")}
                  placeholder={t("customPlaceholder")}
                  value={custom}
                  onChange={(event) => onCustomChange(event.target.value)}
                  helperText={`${custom.length}/${CUSTOM_MAX}`}
                  slotProps={{ htmlInput: { maxLength: CUSTOM_MAX }, formHelperText: { sx: { textAlign: "right" } } }}
                  sx={{ "& .MuiInputBase-root": { bgcolor: tokens.blanc } }}
                />
              </Box>
            )}
          </Box>
        );
      })}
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
          <Box sx={{ display: "flex", gap: 1.5, "& > *": { flex: 1 } }}>
            <CtaButton variant="secondary" icon={null} onClick={close}>
              {t("close")}
            </CtaButton>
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
          <Typography id={questionLabelId} component="h3" sx={stepTitle}>{t("stepQuestion")}</Typography>
          <QuestionChoice list={list} value={question} onChange={setQuestion} custom={custom} onCustomChange={setCustom} labelId={questionLabelId} />
        </Box>
      </Box>
    </ResponsiveSheet>
  );
}

/** Anchor of the card. */
export const askYourAiId = "demander-ia";


/**
 * "Demandez à votre IA" (2026-12-02): a white card like the others. The eyebrow and the title on top, the 5 AIs' logos in a
 * row (each opens the sheet with that AI chosen), then « Poser une question », which opens the sheet. The sheet is unchanged.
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
        scrollMarginTop: `calc(var(--certificate-header-height, ${tokens.headerHeight}px) + 16px)`,
        borderRadius: "20px",
        boxShadow: tokens.shadowCardSoft,
        bgcolor: tokens.blanc,
        color: tokens.bleuFonce,
        px: { xs: 2, md: 3 },
        py: { xs: 2, md: 3 },
        display: "flex",
        flexDirection: "column",
        gap: { xs: 2, md: 2.5 },
      }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography component="p" sx={{ display: "flex", alignItems: "center", gap: 0.75, fontSize: { xs: 11, md: 12 }, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: tokens.vertOs }}>
          <AutoAwesome sx={{ fontSize: 15 }} />
          {t("eyebrow")}
        </Typography>
        <Typography id={titleId} component="h2" sx={{ fontSize: { xs: 19, md: 24 }, fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.3px", textWrap: "balance" }}>{t("heading", { name: agency.name })}</Typography>
      </Box>

      {/* The logos alone, no tiles and no names (their names are spoken), then the button: one under the other on phones,
          on one line from tablets (the logos on the left, the button on the right). */}
      <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, alignItems: { sm: "center" }, justifyContent: "space-between", gap: 2 }}>
      <Box component="ul" aria-label={t("listLabel")} sx={{ listStyle: "none", m: 0, p: 0, display: "flex", justifyContent: { xs: "space-between", sm: "flex-start" }, gap: { sm: 3, md: 4 }, px: { xs: 0.5, sm: 0 } }}>
        {aiModels.map((model) => (
          <li key={model}>
            <ButtonBase
              onClick={() => openAssistant(model)}
              aria-haspopup="dialog"
              aria-label={t("askWith", { model: tm(model) })}
              sx={{ width: 48, height: 48, borderRadius: "12px", "&:hover": { bgcolor: tokens.grisClair1 }, "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}` } }}
            >
              <AiLogo model={model} sx={{ fontSize: 32 }} />
            </ButtonBase>
          </li>
        ))}
      </Box>

      <Box sx={{ display: "flex", justifyContent: "flex-end", flexShrink: 0 }}>
        <CtaButton variant="secondary" onClick={() => openAssistant()} aria-haspopup="dialog" sx={{ width: { xs: "100%", sm: "auto" }, minWidth: { sm: 220 }, px: 2.5, bgcolor: tokens.blanc }}>
          Poser une question
        </CtaButton>
      </Box>
      </Box>

      <AskYourAiSheet list={list} reads={reads} question={question} setQuestion={setQuestion} onCopied={() => setCopied(true)} />
      <Snackbar open={copied} autoHideDuration={4000} onClose={() => setCopied(false)} message={t("copied")} anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
    </Box>
  );
}
