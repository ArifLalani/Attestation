"use client";

import AutoAwesome from "@mui/icons-material/AutoAwesome";
import ArrowUpwardRounded from "@mui/icons-material/ArrowUpwardRounded";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import StarRounded from "@mui/icons-material/StarRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Rating from "@mui/material/Rating";
import Snackbar from "@mui/material/Snackbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { emptyFilters, useCertificate } from "@/components/certificate/CertificateContext";
import { activityLabel } from "@/data/activities";
import { formatScore } from "@/lib/format";
import { tokens } from "@/theme/theme";
import { AiLogo, type AiModel } from "@/variants/finale-blanc/components/ui/AiLogo";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { Chevron } from "@/variants/finale-blanc/components/ui/Chevron";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { useAiQuestions, useCaseData } from "@/variants/finale-blanc/cases";
import { useRelativeDate } from "@/variants/finale-blanc/components/reviews/ReviewCard";
import { buildAnswer, detectIntent, followUpsFor, suggestionsFor, type Answer, type AnswerAction, type Intent } from "./assistantAnswers";

/**
 * « Assistant IA » (2026-12-09, after Lincoln's email and the mockups of concept 11).
 * Opinion System's own AI is the main path: the visitor asks it anything about the company, it answers from the page's data
 * and cites the reviews. The visitor's own AI is the second path, small, under the field: it only summarises the page.
 * Opens from « Demander à l'IA » in Les avis (desktop: the header; phones: the foot) and from the floating button.
 * The answers are simulated for the prototype (assistantAnswers.ts).
 */

const muted = "#5b6b85";
const soft = "#8ea1b2";
const body = "#2c3d5c";
const MAX = 200;

/** The visitor's own AIs: their web links with the summary prompt. Gemini can't receive one: it is copied and Gemini opens. */
const externalModels: AiModel[] = ["chatgpt", "claude", "gemini", "perplexity"];
const modelName: Record<AiModel, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", lechat: "Le Chat", perplexity: "Perplexity" };
const aiUrl: Partial<Record<AiModel, (prompt: string) => string>> = {
  chatgpt: (prompt) => `https://chatgpt.com/?hints=search&q=${encodeURIComponent(prompt)}`,
  claude: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
  perplexity: (prompt) => `https://www.perplexity.ai/search?q=${encodeURIComponent(prompt)}`,
};
const geminiUrl = "https://gemini.google.com/app";

const noSubscribe = () => () => {};
const publishedUrl = () => `${window.location.origin}${window.location.pathname}`;

/** Tracking: which AI (ours or the visitor's), a suggestion or a question typed. The intent only, never the text typed. */
function track(ai: AiModel | "ours", kind: "summary" | "suggestion" | "question", topic?: string) {
  const layer = (window as unknown as { dataLayer?: object[] }).dataLayer;
  layer?.push({ event: "ask_ai", ai, kind, topic, placement: "assistant" });
}

const sparkle = (size: number) => <AutoAwesome sx={{ fontSize: size, color: tokens.vertOs, flexShrink: 0 }} />;

/** « Demander à l'IA »: the site's outlined button, the green sparkle first. */
/**
 * 2026-12-09 (« more eye-catching », mockups 2 + 3): a light green button, the sparkle in a white tile, a line saying what
 * it gives, and the Réputation score's shine sweeping across it every 5 s while it is on screen (never with reduced motion).
 */
export function AskAiButton({ sx }: { sx?: object }) {
  const { openAssistant, reviews } = useCertificate();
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
  const count = reviews.length.toLocaleString("fr-FR");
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
        gap: 1.25,
        minHeight: 52,
        py: "7px",
        pl: 1,
        pr: 1.75,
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
      <Box component="span" sx={{ width: 34, height: 34, borderRadius: "8px", bgcolor: tokens.blanc, boxShadow: "0 1px 4px rgba(67, 182, 163, 0.25)", display: "grid", placeItems: "center", flexShrink: 0 }}>
        {sparkle(19)}
      </Box>
      <Box component="span" sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
        <Box component="span" sx={{ fontSize: 14, fontWeight: 600 }}>Demander à l’IA</Box>
        <Box component="span" sx={{ fontSize: 12, color: muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {reviews.length ? (
            <>
              <Box component="span" sx={{ display: { md: "none" } }}>{count} avis résumés en un instant</Box>
              <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>Résumé des avis en quelques secondes</Box>
            </>
          ) : (
            "Réponses en quelques secondes"
          )}
        </Box>
      </Box>
      <Chevron sx={{ ml: 0.5 }} />
    </ButtonBase>
  );
}

interface Message {
  id: number;
  question: string;
  intent: Intent;
  answer?: Answer;
}

/** **bold** parts of an answer's text. */
function rich(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, index) =>
    part.startsWith("**") ? <Box component="b" key={index} sx={{ fontWeight: 600 }}>{part.slice(2, -2)}</Box> : <Fragment key={index}>{part}</Fragment>,
  );
}

export function AssistantSheet() {
  const { agency, team, reviews, panel, setPanel, filters, setFilters, goToSection } = useCertificate();
  const { sector } = useCaseData();
  const { questions } = useAiQuestions(agency, team, reviews);
  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  const open = panel === "assistant";
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [copied, setCopied] = useState(false);
  const pageUrl = useSyncExternalStore(noSubscribe, publishedUrl, () => "");
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const nextId = useRef(1);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const suggestions = useMemo(() => suggestionsFor(agency, team, reviews), [agency, team, reviews]);
  const pending = messages.some((message) => !message.answer);
  const conversation = messages.length > 0;
  const followUps = followUpsFor(suggestions, messages.map((message) => message.intent), reviews);
  const summaryPrompt = questions.find((question) => question.key === "reviews")?.prompt(pageUrl) ?? `Résume la page de ${agency.name} à ${agency.city} : ${pageUrl}`;

  // Desktop: the cursor goes in the field once the sheet has slid in (phones: no keyboard over the suggestions).
  useEffect(() => {
    if (!open || !desktop) return;
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 300);
    return () => window.clearTimeout(timer);
  }, [open, desktop]);

  /** Brings a question to the top of the sheet, so its answer reads from the start. */
  const reveal = (id: number) =>
    requestAnimationFrame(() => {
      const element = document.getElementById(`assistant-q-${id}`);
      const scroller = contentRef.current?.parentElement;
      if (!element || !scroller) return;
      scroller.scrollTo({ top: scroller.scrollTop + element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 16, behavior: "smooth" });
    });

  // Back in the sheet (e.g. from « Tous les avis »): the last question at the top, where the visitor left it.
  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    if (!open || !lastId) return;
    const timer = window.setTimeout(() => {
      const element = document.getElementById(`assistant-q-${lastId}`);
      const scroller = contentRef.current?.parentElement;
      if (element && scroller) scroller.scrollTop += element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 16;
    }, 50);
    return () => window.clearTimeout(timer);
    // Only when the sheet opens, not on each new question (ask() scrolls itself).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const ask = (question: string, intent?: Intent) => {
    const trimmed = question.trim();
    if (!trimmed || pending) return;
    const resolved = intent ?? detectIntent(trimmed, agency, team, reviews);
    track("ours", intent ? "suggestion" : "question", resolved.kind);
    const id = nextId.current++;
    setMessages((list) => [...list, { id, question: trimmed, intent: resolved }]);
    setText("");
    reveal(id);
    // A short pause, as a real answer would take.
    timers.current.push(
      window.setTimeout(() => {
        const answer = buildAnswer(resolved, { agency, team, reviews, people: sector.people });
        setMessages((list) => list.map((message) => (message.id === id ? { ...message, answer } : message)));
        // Again once the answer is there: the question goes up to the top, its answer under it.
        reveal(id);
      }, 900),
    );
  };

  const runAction = (action: AnswerAction) => {
    if (action.kind === "contact") setPanel("contact");
    if (action.kind === "section") {
      setPanel(null);
      goToSection(action.section);
    }
    if (action.kind === "reviews") {
      // The reviews the answer rests on, in the « Tous les avis » sheet; its back arrow returns here.
      const before = filters;
      setFilters({ ...emptyFilters, ...action.filters });
      setPanel(null);
      window.dispatchEvent(
        new CustomEvent("open-all-reviews", {
          detail: {
            backLabel: "Retour à l’assistant",
            onBack: () => {
              setFilters(before);
              setPanel("assistant");
            },
            onClose: () => setFilters(before),
          },
        }),
      );
    }
  };

  const title = (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1.25 }}>
      {sparkle(22)}
      Assistant IA
    </Box>
  );

  const restart = conversation ? (
    <Tooltip title="Nouvelle conversation">
      <IconButton
        onClick={() => {
          timers.current.forEach((timer) => window.clearTimeout(timer));
          setMessages([]);
        }}
        aria-label="Nouvelle conversation"
        sx={{ color: tokens.bleuFonce, m: -0.5, mr: 0.5 }}
      >
        <RefreshRounded />
      </IconButton>
    </Tooltip>
  ) : null;

  const footer = (
    <Box sx={{ borderTop: `1px solid ${tokens.grisMoyen1}`, px: 2, pt: 1.5, pb: "calc(14px + env(safe-area-inset-bottom, 0px))", flexShrink: 0, bgcolor: tokens.blanc }}>
      {conversation && followUps.length > 0 && (
        <Box sx={{ display: "flex", gap: 1, mb: 1.25, overflowX: "auto", scrollbarWidth: "none", mx: -2, px: 2, "&::-webkit-scrollbar": { display: "none" } }}>
          {followUps.map((item) => (
            <SiteChip key={item.label} label={item.label} disabled={pending} onClick={() => ask(item.label, item.intent)} />
          ))}
        </Box>
      )}

      <Box
        component="form"
        role="search"
        aria-label="Poser une question à notre IA"
        onSubmit={(event: React.FormEvent) => {
          event.preventDefault();
          ask(text);
        }}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          height: 48,
          pl: 1.75,
          pr: 0.75,
          borderRadius: "8px",
          border: `1px solid ${tokens.grisMoyen1}`,
          bgcolor: tokens.blanc,
          transition: "border-color 150ms ease, box-shadow 150ms ease",
          "&:focus-within": { borderColor: tokens.vertOs, boxShadow: `0 0 0 3px rgba(67, 182, 163, 0.15), inset 0 0 0 0.5px ${tokens.vertOs}` },
        }}
      >
        {sparkle(18)}
        <Box
          component="input"
          ref={inputRef}
          type="text"
          enterKeyHint="send"
          autoComplete="off"
          maxLength={MAX}
          value={text}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setText(event.target.value)}
          placeholder={conversation ? "Posez une autre question…" : "Posez votre question à notre IA…"}
          aria-label="Votre question"
          sx={{ flex: 1, minWidth: 0, height: "100%", p: 0, border: 0, outline: 0, bgcolor: "transparent", font: "inherit", fontSize: { xs: 16, md: 15 }, color: tokens.bleuFonce, "&::placeholder": { color: soft, opacity: 1 } }}
        />
        <ButtonBase
          type="submit"
          disabled={!text.trim() || pending}
          aria-label="Envoyer"
          sx={{
            width: 36,
            height: 36,
            borderRadius: "6px",
            flexShrink: 0,
            bgcolor: tokens.jaune400,
            color: tokens.bleuFonce,
            transition: "background-color 150ms ease",
            "&:hover": { bgcolor: "#f5cc00" },
            "&.Mui-disabled": { bgcolor: tokens.grisClair2, color: soft },
            "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
          }}
        >
          <ArrowUpwardRounded sx={{ fontSize: 20 }} />
        </ButtonBase>
      </Box>

      {conversation ? (
        <Typography sx={{ fontSize: 12, lineHeight: 1.4, color: soft, mt: 1 }}>
          L’IA peut se tromper : chaque réponse cite les avis sur lesquels elle s’appuie.
        </Typography>
      ) : (
        // The visitor's own AI, small and second: it only summarises the page.
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 1.5 }}>
          <Typography component="span" sx={{ fontSize: 12.5, color: muted, mr: 0.5 }}>
            ou résumer la page avec
          </Typography>
          {externalModels.map((model) => {
            const build = aiUrl[model];
            return (
              <Tooltip key={model} title={modelName[model]}>
                <ButtonBase
                  component="a"
                  href={build ? build(summaryPrompt) : geminiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Résumer la page avec ${modelName[model]}`}
                  onClick={() => {
                    if (!build) {
                      void navigator.clipboard?.writeText(summaryPrompt);
                      setCopied(true);
                    }
                    track(model, "summary");
                  }}
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: "6px",
                    bgcolor: tokens.grisClair2,
                    transition: "background-color 150ms ease",
                    "&:hover": { bgcolor: tokens.grisMoyen1 },
                    "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
                  }}
                >
                  <AiLogo model={model} sx={{ fontSize: 17 }} />
                </ButtonBase>
              </Tooltip>
            );
          })}
        </Box>
      )}
    </Box>
  );

  return (
    <>
      <ResponsiveSheet open={open} onClose={() => setPanel(null)} title={title} closeLabel="Fermer" actions={restart} footer={footer} fullHeight side>
        <Box ref={contentRef} sx={{ p: 2, pb: conversation ? 4 : 2 }}>
          {/* Welcome: what each path does, said once, then the suggestions. */}
          <Typography sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.5, color: tokens.bleuFonce }}>
            Posez vos questions à notre IA, ou résumez la page avec la vôtre.
          </Typography>
          <Typography sx={{ fontSize: 14, lineHeight: 1.55, color: muted, mt: 0.75 }}>
            {reviews.length
              ? `Notre IA a lu les ${reviews.length.toLocaleString("fr-FR")} avis de ${agency.name} et connaît ses horaires, son adresse${team.length ? " et son équipe" : ""}. Elle répond aux questions précises en citant les avis.`
              : `Notre IA connaît les horaires, l’adresse${team.length ? " et l’équipe" : ""} de ${agency.name}, et ce que garantit son label Opinion System. Elle répond aux questions précises.`}
          </Typography>

          {!conversation && (
            <>
              <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600, color: tokens.bleuFonce, mt: 2.75, mb: 1.25 }}>
                Suggestions
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {suggestions.map((item) => (
                  <SiteChip key={item.label} label={item.label} onClick={() => ask(item.label, item.intent)} />
                ))}
              </Box>
            </>
          )}

          {/* The conversation. */}
          {messages.map((message) => (
            <Box key={message.id} id={`assistant-q-${message.id}`} sx={{ mt: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1.75 }}>
                <Box sx={{ maxWidth: "85%", bgcolor: tokens.grisClair2, color: tokens.bleuFonce, borderRadius: tokens.radius.ui, px: 1.75, py: 1.1, fontSize: 14, fontWeight: 500, lineHeight: 1.45, overflowWrap: "anywhere" }}>
                  {message.question}
                </Box>
              </Box>
              <Box aria-live="polite">{message.answer ? <AnswerView answer={message.answer} onAction={runAction} /> : <Typing />}</Box>
            </Box>
          ))}
        </Box>
      </ResponsiveSheet>
      <Snackbar open={copied} autoHideDuration={4000} onClose={() => setCopied(false)} message="Demande copiée : collez-la dans Gemini." anchorOrigin={{ vertical: "bottom", horizontal: "center" }} />
    </>
  );
}

/** The site's suggestion chip (as in Filtres): light grey, 8 px corners. */
function SiteChip({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <ButtonBase
      type="button"
      onClick={onClick}
      disabled={disabled}
      sx={{
        height: 36,
        px: 1.5,
        flexShrink: 0,
        borderRadius: "8px",
        border: `1px solid ${tokens.grisMoyen1}`,
        bgcolor: "#f7fafc",
        color: tokens.bleuFonce,
        fontFamily: "inherit",
        fontSize: 14,
        fontWeight: 500,
        whiteSpace: "nowrap",
        transition: "background-color 150ms ease",
        "&:hover": { bgcolor: tokens.grisClair2 },
        "&.Mui-disabled": { opacity: 0.5 },
        "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleu600}`, outlineOffset: 2 },
      }}
    >
      {label}
    </ButtonBase>
  );
}

function Typing() {
  return (
    <Box role="status" aria-label="Notre IA écrit…" sx={{ display: "flex", gap: 0.625, py: 1 }}>
      {[0, 1, 2].map((dot) => (
        <Box
          key={dot}
          sx={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            bgcolor: soft,
            animation: "assistant-dot 1s ease-in-out infinite",
            animationDelay: `${dot * 0.15}s`,
            "@keyframes assistant-dot": { "0%, 80%, 100%": { opacity: 0.3, transform: "none" }, "40%": { opacity: 1, transform: "translateY(-3px)" } },
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        />
      ))}
    </Box>
  );
}

function AnswerView({ answer, onAction }: { answer: Answer; onAction: (action: AnswerAction) => void }) {
  const relativeDate = useRelativeDate();
  return (
    <Box sx={{ color: tokens.bleuFonce }}>
      {answer.paragraphs.map((paragraph, index) => (
        <Typography key={index} sx={{ fontSize: 14.5, lineHeight: 1.6, color: tokens.bleuFonce, mt: index ? 1 : 0 }}>
          {rich(paragraph)}
        </Typography>
      ))}

      {answer.sections.map((section) => (
        <Box key={section.title}>
          <Typography component="h4" sx={{ fontSize: 16, fontWeight: 600, color: tokens.bleuFonce, mt: 2.25, mb: 0.75 }}>
            {section.title}
          </Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 0.75 }}>
            {section.items.map((item) => (
              <Box component="li" key={item.text} sx={{ display: "flex", gap: 1, fontSize: 14, lineHeight: 1.5, color: body }}>
                <Box component="span" aria-hidden sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: section.title === "Points faibles" ? soft : tokens.vertOs, flexShrink: 0, mt: "8px" }} />
                <span>
                  {item.text}
                  {item.count !== undefined && (
                    <Box component="span" sx={{ color: soft }}>
                      {" "}({item.count.toLocaleString("fr-FR")} avis)
                    </Box>
                  )}
                </span>
              </Box>
            ))}
          </Box>
        </Box>
      ))}

      {answer.notes.map((note) => (
        <Typography key={note} sx={{ fontSize: 14, lineHeight: 1.55, color: muted, mt: 1.5 }}>
          {rich(note)}
        </Typography>
      ))}

      {answer.cited.length > 0 && (
        <>
          <Typography component="h4" sx={{ fontSize: 16, fontWeight: 600, color: tokens.bleuFonce, mt: 2.25, mb: 1 }}>
            Avis cités
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {answer.cited.map(({ review, passage }) => (
              <Box key={review.id} sx={{ border: `1px solid ${tokens.grisMoyen1}`, borderRadius: tokens.radius.ui, px: 1.75, py: 1.5 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Typography sx={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{review.authorName}</Typography>
                  <Rating
                    value={review.rating}
                    precision={0.1}
                    readOnly
                    icon={<StarRounded fontSize="inherit" />}
                    emptyIcon={<StarRounded fontSize="inherit" />}
                    sx={{ fontSize: 15, "& .MuiRating-iconFilled": { color: tokens.rating }, "& .MuiRating-iconEmpty": { color: "#c3d5ea" } }}
                  />
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: tokens.bleuFonce }}>{formatScore(review.rating)}</Typography>
                </Box>
                <Typography sx={{ fontSize: 13.5, lineHeight: 1.5, color: body, mt: 0.75 }}>
                  «&nbsp;
                  <Box component="mark" sx={{ bgcolor: "rgba(255, 213, 0, 0.32)", color: "inherit", borderRadius: "3px", px: "1px" }}>
                    {passage.replace(/'/g, "’")}
                  </Box>
                  &nbsp;»
                </Typography>
                <Typography sx={{ fontSize: 12, color: soft, mt: 0.5 }}>
                  {activityLabel(review.activity)} · {relativeDate(review.daysAgo)}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}

      {answer.actions.length > 0 && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
          {answer.actions.map((action) => {
            if (action.kind === "call")
              return (
                <CtaButton key={action.kind} variant="secondary" icon={null} href={`tel:${action.phone.replace(/\s/g, "")}`} startIcon={<PhoneOutlined />} sx={{ width: "auto", px: 2.5 }}>
                  {action.label}
                </CtaButton>
              );
            if (action.kind === "directions")
              return (
                <CtaButton key={action.kind} variant="secondary" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(action.address)}`} target="_blank" rel="noopener noreferrer" sx={{ width: "auto", px: 2.5 }}>
                  {action.label}
                </CtaButton>
              );
            return (
              <CtaButton key={action.kind} variant={action.kind === "contact" ? "primary" : "secondary"} onClick={() => onAction(action)} sx={{ width: "auto", px: 2.5 }}>
                {action.label}
              </CtaButton>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
