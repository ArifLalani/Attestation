"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Link from "@mui/material/Link";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import AccessTimeRounded from "@mui/icons-material/AccessTimeRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import StarBorderRounded from "@mui/icons-material/StarBorderRounded";
import VerifiedUserOutlined from "@mui/icons-material/VerifiedUserOutlined";
import WarningAmberRounded from "@mui/icons-material/WarningAmberRounded";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { CtaButton } from "@/variants/finale-blanc/components/ui/CtaButton";
import { ResponsiveSheet } from "@/variants/finale-blanc/components/ui/ResponsiveSheet";
import { opinionSystemLinks } from "@/data/opinionSystem";
import { companyActivities } from "@/data/activities";
import { tokens } from "@/theme/theme";
import { CountryFlag } from "@/variants/finale-blanc/components/ui/CountryFlag";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DESCRIPTION_MAX = 80;

/** Countries offered in Pays, with the dialling code shown in the optional mobile field. */
const countries = [
  { code: "FR", name: "France", dial: "+33" },
  { code: "BE", name: "Belgique", dial: "+32" },
  { code: "CH", name: "Suisse", dial: "+41" },
  { code: "LU", name: "Luxembourg", dial: "+352" },
  { code: "MC", name: "Monaco", dial: "+377" },
  { code: "CA", name: "Canada", dial: "+1" },
  { code: "ES", name: "Espagne", dial: "+34" },
  { code: "IT", name: "Italie", dial: "+39" },
  { code: "DE", name: "Allemagne", dial: "+49" },
  { code: "GB", name: "Royaume-Uni", dial: "+44" },
] as const;
type CountryCode = (typeof countries)[number]["code"];

type Step = "conditions" | "form" | "sent";
/** The form, or one of its lists (desktop: a second page of the side sheet; phones: a second sheet). */
type List = "country" | "activity" | "category";

const emptyForm = {
  email: "",
  firstName: "",
  lastName: "",
  country: "FR" as CountryCode | "",
  /** The company’s activité professionnelle (its questionnaire follows it). */
  product: "" as string,
  /** 2026-12-14: the activity’s catégorie, chosen right after it. */
  category: "" as string,
  description: "",
  /** Optional (2026-12-14): only asked when the visitor presses « Ajouter votre mobile ». */
  phone: "",
  robot: false,
};

/** A request sent from this page: one per company, activité and catégorie (the 60-day rule applies to that pair). */
type SentRequest = { firstName: string; email: string; product: string; category: string };

/**
 * 2026-12-14: the picker look (Réputation) on the form fields, with MUI's label on the line: light grey fill, soft
 * border, grey label, semi-bold value. The label straddles the border on its own (white sheet above, grey field below).
 */
const fieldSx = {
  "& .MuiOutlinedInput-root": { borderRadius: tokens.radius.ui, bgcolor: tokens.grisClair1 },
  "& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)": { height: 56 },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: tokens.grisMoyen1 },
  "& .MuiOutlinedInput-root:hover:not(.Mui-focused):not(.Mui-error):not(.Mui-disabled) .MuiOutlinedInput-notchedOutline": { borderColor: tokens.bleu30 },
  "& .MuiInputBase-input, & .MuiSelect-select": { fontSize: 16, fontWeight: 600, color: tokens.bleuFonce },
  "& .MuiInputLabel-root:not(.Mui-error):not(.Mui-focused)": { color: tokens.gris },
  "& .MuiInputLabel-root": { fontWeight: 500 },
  "& .MuiInputLabel-asterisk": { color: "inherit" },
  "& .Mui-disabled": { cursor: "not-allowed" },
  "& .MuiOutlinedInput-root.Mui-disabled": { bgcolor: tokens.grisClair2 },
  "& .MuiOutlinedInput-root.Mui-disabled .MuiOutlinedInput-notchedOutline": { borderColor: tokens.grisMoyen1 },
  "& .MuiInputLabel-root.Mui-disabled": { color: "#b3bfcb" },
  "& .MuiFormHelperText-root": { mx: 0.5 },
} as const;

/** A plain list of choices (Pays, Activité professionnelle): the chosen one tinted with a check, like the team list. */
function OptionList<T extends string>({ options, value, onChoose, label }: { options: { value: T; label: string; hint?: string; leading?: React.ReactNode }[]; value: string; onChoose: (value: T) => void; label: string }) {
  return (
    <Box component="ul" role="listbox" aria-label={label} sx={{ listStyle: "none", m: 0, py: 1, px: 0 }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <li key={option.value}>
            <ButtonBase
              role="option"
              aria-selected={selected}
              onClick={() => onChoose(option.value)}
              sx={{
                width: "100%",
                justifyContent: "flex-start",
                gap: 1.5,
                px: 2,
                py: 1,
                minHeight: 52,
                textAlign: "left",
                bgcolor: selected ? tokens.bleu10 : "transparent",
                "&:hover": { bgcolor: selected ? tokens.bleu10 : tokens.bleu5 },
                "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: -2 },
              }}
            >
              {option.leading}
              {/* 2026-12-09: the dialling code right after the country, not pushed to the far right. */}
              <Typography sx={{ flex: 1, fontSize: 16, fontWeight: selected ? 600 : 500, color: tokens.bleuFonce }}>
                {option.label}
                {option.hint && <Box component="span" sx={{ ml: 1, fontSize: 14, fontWeight: 400, color: tokens.gris }}>{option.hint}</Box>}
              </Typography>
              {selected && <CheckRounded sx={{ color: tokens.bleuFonce }} />}
            </ButtonBase>
          </li>
        );
      })}
    </Box>
  );
}

const muted = "#5b6b85";
/** 2026-12-09: the small « new window » icon after a link to another site. */
const extSx = { fontSize: "1em", ml: 0.25, verticalAlign: "-0.15em" } as const;

type PathState = "info" | "done" | "now" | "todo";
type PathStep = { icon: React.ReactNode; title: React.ReactNode; text: React.ReactNode; state?: PathState; badge?: string };

/**
 * 2026-12-09: the request's path, icons joined by a line. Screen 1 shows it as « Comment ça marche »; the
 * confirmation shows the same path as a tracker (done, in progress, still to come).
 */
function RequestPath({ steps, label }: { steps: PathStep[]; label?: string }) {
  return (
    <Box component="ol" aria-label={label} sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column" }}>
      {steps.map((step, index) => {
        const state = step.state ?? "info";
        const last = index === steps.length - 1;
        const dot =
          state === "done"
            ? { border: tokens.vertOs, bg: tokens.vertOs, color: tokens.blanc }
            : state === "now"
              ? { border: tokens.bleu600, bg: "#eaf3ff", color: tokens.bleu600 }
              : state === "todo"
                ? { border: tokens.grisMoyen1, bg: tokens.grisClair1, color: tokens.gris }
                : { border: tokens.vertOs, bg: tokens.successLight2, color: tokens.vertOs };
        return (
          <Box
            component="li"
            key={index}
            aria-current={state === "now" ? "step" : undefined}
            sx={{
              position: "relative",
              display: "grid",
              gridTemplateColumns: "36px 1fr",
              columnGap: 1.5,
              pb: last ? 0 : 1.75,
              // The line to the next step; green once this step is done.
              "&::before": last
                ? undefined
                : { content: '""', position: "absolute", left: 17, top: 38, bottom: 2, width: 2, borderRadius: 1, bgcolor: state === "done" ? tokens.vertOs : tokens.grisMoyen1 },
            }}
          >
            <Box
              aria-hidden
              sx={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: `1.5px solid ${dot.border}`,
                bgcolor: dot.bg,
                color: dot.color,
                display: "grid",
                placeItems: "center",
                boxShadow: state === "now" ? "0 0 0 4px rgba(28, 100, 180, 0.12)" : "none",
                "& svg": { fontSize: 19 },
              }}
            >
              {step.icon}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ pt: "1px", fontSize: 14, fontWeight: 600, lineHeight: 1.35, color: state === "todo" ? muted : tokens.bleuFonce }}>
                {step.title}
                {step.badge && (
                  <Box component="span" sx={{ display: "inline-block", ml: 0.75, px: 1, borderRadius: "10px", bgcolor: "#eaf3ff", color: tokens.bleu600, fontSize: 11, fontWeight: 600, lineHeight: "18px", verticalAlign: "1px", whiteSpace: "nowrap" }}>
                    {step.badge}
                  </Box>
                )}
              </Typography>
              <Typography sx={{ mt: "1px", fontSize: 13, lineHeight: 1.45, color: muted, overflowWrap: "anywhere" }}>{step.text}</Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * "Recevoir un questionnaire" (2026-12-09, was « Déposer un avis »): today's "Recevoir un questionnaire" flow in the page's elements. Step 1, the two conditions
 * (Fermer / Continuer). Step 2 (2026-12-14), all required but the mobile: « Vos coordonnées » (the e-mail used with the company, name,
 * pays, an optional mobile behind « Ajouter votre mobile ») and « Votre achat » (activité, its catégorie, description), the "robot" box and the data notice. One request per
 * activité + catégorie every 60 days. Then a confirmation, shown again when the button is pressed after sending. Nothing is sent.
 */
export function ReviewRequestSheet() {
  const t = useTranslations("ReviewRequest");
  const { agency, panel, setPanel } = useCertificate();
  const open = panel === "reviewRequest";
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState<Step>("conditions");
  const [touched, setTouched] = useState(false);
  // 2026-12-14: the mobile field stays hidden behind « Ajouter votre mobile » until the visitor asks for it.
  const [phoneOpen, setPhoneOpen] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);
  const [wasOpen, setWasOpen] = useState(open);
  // 2026-12-14: the requests sent from this page, by company, each for one activité + catégorie. A second request for the
  // same pair is refused (60 days) and can open the first one's tracker. Kept while the page is open (nothing is really sent).
  const [sentRequests, setSentRequests] = useState<Record<string, SentRequest[]>>({});
  const companyRequests = sentRequests[agency.id] ?? [];
  // The request the tracker shows.
  const [tracked, setTracked] = useState<SentRequest | null>(null);
  const [returning, setReturning] = useState(false);
  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  // Pays, Activité professionnelle and Catégorie: desktop slides the side sheet to the list (like Filtres); phones open a second sheet.
  const [list, setList] = useState<List | null>(null);
  // The list last opened: keeps its title and rows while its sheet slides away.
  const [lastList, setLastList] = useState<List>("country");
  const countryRef = useRef<HTMLDivElement>(null);
  const activityRef = useRef<HTMLDivElement>(null);
  const categoryRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const shownList = useRef<List | null>(list);
  const set = (patch: Partial<typeof emptyForm>) => setForm((current) => ({ ...current, ...patch }));

  // Back on the form, the focus returns to the field that opened the list.
  useEffect(() => {
    const previous = shownList.current;
    if (previous === list) return;
    shownList.current = list;
    if (!list && previous) ({ country: countryRef, activity: activityRef, category: categoryRef })[previous].current?.querySelector<HTMLElement>('[role="combobox"]')?.focus({ preventScroll: true });
  }, [list]);

  // Each step starts at the top of the sheet.
  useEffect(() => {
    contentRef.current?.parentElement?.scrollTo({ top: 0 });
  }, [step]);

  // Each opening starts from the conditions (2026-12-14: another activité or catégorie can still be asked for). After a
  // request, the visitor's details stay filled in and the purchase is cleared.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setList(null);
      setTouched(false);
      setReturning(false);
      if (step === "sent") setForm((current) => ({ ...emptyForm, email: current.email, firstName: current.firstName, lastName: current.lastName, country: current.country, phone: current.phone }));
      setStep("conditions");
    }
  }

  const activities = companyActivities(agency);
  const activity = activities.find((item) => item.id === form.product);
  const categories = activity?.categories ?? [];
  const purchaseLabel = (request: Pick<SentRequest, "product" | "category">) => {
    const chosen = activities.find((item) => item.id === request.product);
    return [chosen?.label, chosen?.categories.find((item) => item.id === request.category)?.label].filter(Boolean).join(" · ");
  };
  // 2026-12-14: one request per activité + catégorie every 60 days; checked as soon as the pair is chosen.
  const duplicate = form.product && form.category ? companyRequests.find((request) => request.product === form.product && request.category === form.category) : undefined;

  const errors = {
    email: !emailPattern.test(form.email.trim()),
    firstName: !form.firstName.trim(),
    lastName: !form.lastName.trim(),
    description: !form.description.trim(),
    // Optional: only a number that was typed is checked.
    phone: phoneOpen && form.phone.trim() !== "" && form.phone.replace(/D/g, "").length < 6,
  };
  const valid = !Object.values(errors).some(Boolean) && form.country && form.product && form.category && form.robot && !duplicate;
  const close = () => setPanel(null);
  const send = () => {
    setTouched(true);
    if (!valid) return;
    const request = { firstName: form.firstName.trim(), email: form.email.trim(), product: form.product, category: form.category };
    setSentRequests((current) => ({ ...current, [agency.id]: [...(current[agency.id] ?? []), request] }));
    setTracked(request);
    setReturning(false);
    setStep("sent");
  };
  const showTracker = (request: SentRequest) => {
    setTracked(request);
    setReturning(true);
    setStep("sent");
  };
  const errorText = (key: keyof typeof errors) => {
    if (!touched || !errors[key]) return undefined;
    if (key === "email" && form.email) return t("invalidEmail");
    if (key === "phone") return t("phoneInvalid");
    return t("required");
  };
  const field = (key: "email" | "firstName" | "lastName" | "phone" | "description") => ({
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => set({ [key]: event.target.value }),
    required: true,
    error: Boolean(errorText(key)),
    helperText: errorText(key),
    fullWidth: true,
  });

  const countryOptions = countries.map((item) => ({ value: item.code, label: item.name, leading: <CountryFlag code={item.code} /> }));
  // The company’s own activités professionnelles (2026-11-27).
  const activityOptions = activities.map((item) => ({ value: item.id, label: item.label }));
  const categoryOptions = categories.map((item) => ({ value: item.id, label: item.label }));
  // A new activité clears the catégorie; an activité with a single catégorie chooses it straight away.
  const chooseActivity = (product: string) => {
    if (product === form.product) return;
    const only = activities.find((item) => item.id === product)?.categories;
    set({ product, category: only?.length === 1 ? only[0].id : "" });
  };
  const lists: Record<List, { title: string; content: React.ReactNode }> = {
    country: {
      title: t("countryTitle"),
      content: <OptionList options={countryOptions} value={form.country} label={t("countryTitle")} onChoose={(code) => { set({ country: code }); setList(null); }} />,
    },
    activity: {
      title: t("activityTitle"),
      content: <OptionList options={activityOptions} value={form.product} label={t("activityTitle")} onChoose={(product) => { chooseActivity(product); setList(null); }} />,
    },
    category: {
      title: t("categoryTitle"),
      content: <OptionList options={categoryOptions} value={form.category} label={t("categoryTitle")} onChoose={(category) => { set({ category }); setList(null); }} />,
    },
  };
  const openList = (which: List) => {
    setLastList(which);
    setList(which);
  };
  const activityMissing = touched && !form.product;
  const categoryMissing = touched && Boolean(form.product) && !form.category;

  // 2026-12-07 (JF): one button, on the right on desktop, full width on phones; no « Fermer » (the × closes it).
  const footerButtons = (primary: React.ReactNode) => <Box sx={{ display: "flex", justifyContent: "flex-end" }}>{primary}</Box>;
  const buttonSx = { width: { xs: "100%", md: "auto" }, minWidth: { md: 180 }, px: 3 } as const;

  const conditions = (
    <Box ref={contentRef} sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.3, color: tokens.bleuFonce }}>
        {t("conditionsTitle", { agency: agency.name })}
      </Typography>
      {/* 2026-12-09 (option A): how it works, why it matters, then who can ask. */}
      <Typography component="h4" sx={{ mb: -0.5, fontSize: 12, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", color: tokens.gris }}>
        {t("howTitle")}
      </Typography>
      <RequestPath
        steps={[
          { icon: <DescriptionOutlined />, title: t("how1Title"), text: t("how1Text") },
          { icon: <VerifiedUserOutlined />, title: t("how2Title"), text: t("how2Text", { agency: agency.name }) },
          { icon: <MailOutlineRounded />, title: t("how3Title"), text: t("how3Text") },
          { icon: <StarBorderRounded />, title: t("how4Title"), text: t("how4Text") },
        ]}
      />
      <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start", p: 1.5, borderRadius: tokens.radius.ui, bgcolor: tokens.successLight2, border: "1px solid rgba(67, 182, 163, 0.35)" }}>
        <VerifiedUserOutlined aria-hidden sx={{ flexShrink: 0, fontSize: 22, color: tokens.vertOs }} />
        <Typography sx={{ fontSize: 13.5, lineHeight: 1.5, color: tokens.bleuFonce }}>
          {t.rich("proof", { agency: agency.name, b: (chunks) => <Box component="strong" sx={{ fontWeight: 600 }}>{chunks}</Box> })}
        </Typography>
      </Box>
      <Box sx={{ pt: 1.75, borderTop: `1px solid ${tokens.grisMoyen1}`, display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography component="h4" sx={{ fontSize: 14, fontWeight: 600, color: tokens.bleuFonce }}>{t("whoTitle")}</Typography>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 0.75 }}>
          {(["who1", "who2"] as const).map((key) => (
            <Box component="li" key={key} sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
              <CheckRounded aria-hidden sx={{ flexShrink: 0, mt: "2px", fontSize: 17, color: tokens.vertOs }} />
              <Typography sx={{ fontSize: 13.5, lineHeight: 1.45, color: tokens.bleuFonce }}>{t(key)}</Typography>
            </Box>
          ))}
        </Box>
        <Typography sx={{ fontSize: 13, lineHeight: 1.45, color: tokens.gris }}>
          {t.rich("whoEnd", {
            link: (chunks) => (
              <Link href={opinionSystemLinks.directory} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 600, color: tokens.bleu600 }}>
                {chunks}
                <OpenInNewRounded aria-hidden sx={extSx} />
              </Link>
            ),
          })}
        </Typography>
      </Box>
    </Box>
  );

  const sectionTitleSx = { fontSize: 16, fontWeight: 600, lineHeight: 1.4, color: tokens.bleuFonce } as const;
  const hintSx = { mt: -1, mx: 0.5, fontSize: 12.5, lineHeight: 1.45, color: muted } as const;
  // 2026-12-14: the form in two groups, every field required: who you are (the e-mail used with the company proves you
  // are a customer), then what you bought (activité, then its catégorie, then a description). The mobile is optional.
  const details = (
    <Box ref={contentRef} component="form" noValidate onSubmit={(event) => { event.preventDefault(); send(); }} sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2, ...fieldSx }}>
      <Typography component="h3" sx={sectionTitleSx}>{t("coordsTitle")}</Typography>
      <TextField label={t("email")} type="email" autoComplete="email" inputMode="email" {...field("email")} />
      {!errorText("email") && <Typography sx={hintSx}>{t("emailHelp", { agency: agency.name })}</Typography>}
      <Box sx={{ display: "flex", gap: 1.5 }}>
        <TextField label={t("firstName")} autoComplete="given-name" {...field("firstName")} />
        <TextField label={t("lastName")} autoComplete="family-name" {...field("lastName")} />
      </Box>
      {/* Pays, Activité and Catégorie: desktop opens the dropdown; phones open the list sheet instead
          (the select never opens its own menu there). */}
      <TextField
        ref={countryRef}
        select
        required
        fullWidth
        label={t("country")}
        value={form.country}
        onChange={(event) => set({ country: event.target.value as CountryCode })}
        slotProps={{
          select: {
            ...(desktop ? {} : { open: false, onOpen: () => openList("country") }),
            renderValue: (code) => {
              const item = countries.find((entry) => entry.code === code);
              return item ? (
                <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1.25 }}>
                  <CountryFlag code={item.code} />
                  {item.name}
                </Box>
              ) : "";
            },
          },
        }}
      >
        {countries.map((item) => (
          <MenuItem key={item.code} value={item.code} sx={{ gap: 1.25, fontSize: 15 }}>
            <CountryFlag code={item.code} />
            <Box component="span">{item.name}</Box>
          </MenuItem>
        ))}
      </TextField>
      {/* 2026-12-14: the mobile is optional, so it waits behind a small button; pressing it opens the field, ready to type,
          with the country's dialling code. The × removes it again. */}
      {phoneOpen ? (
        <TextField
          label={t("mobile")}
          type="tel"
          autoComplete="tel-national"
          inputMode="tel"
          inputRef={phoneRef}
          {...field("phone")}
          required={false}
          helperText={errorText("phone") ?? t("phoneHelp")}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Box component="span" sx={{ fontSize: 16, fontWeight: 600, color: tokens.bleuFonce }}>{countries.find((item) => item.code === form.country)?.dial ?? "+"}</Box>
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton edge="end" size="small" aria-label={t("removePhone")} onClick={() => { set({ phone: "" }); setPhoneOpen(false); }} sx={{ color: tokens.gris, "&:hover": { color: tokens.bleuFonce } }}>
                    <CloseRounded fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      ) : (
        <ButtonBase
          onClick={() => { setPhoneOpen(true); requestAnimationFrame(() => phoneRef.current?.focus()); }}
          sx={{ alignSelf: "flex-start", mt: -0.5, gap: 0.75, px: 1, py: 0.75, ml: -1, borderRadius: tokens.radius.ui, fontFamily: "inherit", fontSize: 14, fontWeight: 600, color: tokens.bleu600, "&:hover": { bgcolor: tokens.bleu5 }, "&.Mui-focusVisible": { outline: `2px solid ${tokens.bleuFonce}`, outlineOffset: 2 } }}
        >
          <AddRounded aria-hidden sx={{ fontSize: 20 }} />
          {t("addPhone")}
          <Box component="span" sx={{ fontWeight: 400, color: muted }}>{t("optional")}</Box>
        </ButtonBase>
      )}

      <Typography component="h3" sx={{ ...sectionTitleSx, pt: 2, borderTop: `1px solid ${tokens.grisMoyen1}` }}>{t("purchaseTitle")}</Typography>
      <TextField
        ref={activityRef}
        select
        required
        fullWidth
        label={t("activity")}
        value={form.product}
        error={activityMissing}
        helperText={activityMissing ? t("required") : undefined}
        onChange={(event) => chooseActivity(event.target.value)}
        slotProps={{ select: desktop ? {} : { open: false, onOpen: () => openList("activity") } }}
      >
        {activityOptions.map((option) => (
          <MenuItem key={option.value} value={option.value} sx={{ fontSize: 15 }}>{option.label}</MenuItem>
        ))}
      </TextField>
      <TextField
        ref={categoryRef}
        select
        required
        fullWidth
        disabled={!form.product}
        label={t("category")}
        value={form.category}
        error={categoryMissing}
        helperText={categoryMissing ? t("required") : !form.product ? t("categoryFirst") : undefined}
        onChange={(event) => set({ category: event.target.value })}
        slotProps={{ select: desktop ? {} : { open: false, onOpen: () => openList("category") } }}
        sx={duplicate ? { "& .MuiOutlinedInput-notchedOutline, & .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": { borderColor: `${tokens.jaune600} !important` } } : undefined}
      >
        {categoryOptions.map((option) => (
          <MenuItem key={option.value} value={option.value} sx={{ fontSize: 15 }}>{option.label}</MenuItem>
        ))}
      </TextField>
      {duplicate && (
        // 2026-12-14: the same activité + catégorie was asked for less than 60 days ago: say so before the description.
        <Box role="alert" sx={{ mt: -0.5, display: "flex", gap: 1.25, alignItems: "flex-start", p: 1.5, borderRadius: tokens.radius.ui, bgcolor: "#fff8e1", border: "1px solid #f4dd8c" }}>
          <WarningAmberRounded aria-hidden sx={{ flexShrink: 0, fontSize: 22, color: tokens.jaune600 }} />
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75, fontSize: 13.5, lineHeight: 1.5, color: tokens.bleuFonce }}>
            <Typography component="p" sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.4 }}>{t("duplicateTitle", { purchase: purchaseLabel(duplicate) })}</Typography>
            <Typography sx={{ fontSize: "inherit", lineHeight: "inherit" }}>{t("duplicateText")}</Typography>
            <Typography sx={{ fontSize: "inherit", lineHeight: "inherit" }}>{t("duplicateMail")}</Typography>
            <Link component="button" type="button" onClick={() => showTracker(duplicate)} sx={{ alignSelf: "flex-start", fontSize: 14, fontWeight: 600, color: tokens.bleuFonce, textDecorationColor: "currentColor" }}>
              {t("duplicateLink")}
            </Link>
          </Box>
        </Box>
      )}
      <TextField
        label={t("description")}
        multiline
        minRows={3}
        {...field("description")}
        disabled={Boolean(duplicate)}
        // An example on the left, the count on the right; an error replaces both.
        helperText={errorText("description") ?? (
          <Box component="span" sx={{ display: "flex", gap: 2, justifyContent: "space-between" }}>
            <span>{t("descriptionExample")}</span>
            <Box component="span" sx={{ flexShrink: 0 }}>{`${form.description.length}/${DESCRIPTION_MAX}`}</Box>
          </Box>
        )}
        slotProps={{ htmlInput: { maxLength: DESCRIPTION_MAX } }}
      />

      {/* Stand-in for the reCAPTCHA box of the current form. */}
      <Box>
      <Box
        component="label"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          alignSelf: "flex-start",
          minWidth: 260,
          pl: 0.5,
          pr: 2,
          py: 1,
          borderRadius: "8px",
          border: `1px solid ${touched && !form.robot ? tokens.errorMain : tokens.grisMoyen1}`,
          bgcolor: tokens.grisClair1,
          cursor: "pointer",
        }}
      >
        <Checkbox checked={form.robot} onChange={(event) => set({ robot: event.target.checked })} sx={{ "&.Mui-checked": { color: tokens.vertOs } }} />
        <Typography sx={{ flex: 1, fontSize: 14, color: tokens.bleuFonce }}>{t("robot")}</Typography>
        <Typography component="span" sx={{ fontSize: 10, color: tokens.gris }}>reCAPTCHA</Typography>
      </Box>
      {touched && !form.robot && <FormHelperText error sx={{ mx: "14px" }}>{t("robotRequired")}</FormHelperText>}
      </Box>

      <Typography sx={{ fontSize: 12, lineHeight: 1.5, color: tokens.gris }}>
        {t.rich("legal", {
          link: (chunks) => (
            <Link href={opinionSystemLinks.privacy} target="_blank" rel="noopener noreferrer" sx={{ color: tokens.bleu600 }}>
              {chunks}
              <OpenInNewRounded aria-hidden sx={extSx} />
            </Link>
          ),
        })}
      </Typography>
    </Box>
  );

  return (
    <ResponsiveSheet
      open={open}
      onClose={close}
      title={step === "sent" ? t("sentTitle") : t("surveyTitle")}
      // 2026-12-09: the form has a back arrow to « Comment ça marche »; what was typed is kept.
      // 2026-12-14: the tracker opened from the « déjà envoyée » notice goes back to the form.
      onBack={step === "form" ? () => setStep("conditions") : step === "sent" && returning ? () => setStep("form") : undefined}
      backLabel={step === "sent" ? t("backToForm") : t("backToSteps")}
      closeLabel={t("close")}
      // 2026-12-07 (JF): a pop-up on desktop (Pays and Activité professionnelle are dropdowns there); phones keep the sheet.
      centered
      subPage={{
        open: list !== null,
        title: lists[lastList].title,
        backLabel: t("backToForm"),
        onBack: () => setList(null),
        children: lists[lastList].content,
      }}
      footer={
        <Box sx={{ p: 2, pt: 1.5, flexShrink: 0, borderTop: `1px solid ${tokens.grisMoyen1}` }}>
          {step === "sent" ? (
            footerButtons(<CtaButton icon={null} onClick={close} sx={buttonSx}>{t("finish")}</CtaButton>)
          ) : step === "conditions" ? (
            footerButtons(<CtaButton onClick={() => setStep("form")} sx={buttonSx}>{t("continue")}</CtaButton>)
          ) : (
            footerButtons(<CtaButton onClick={send} disabled={Boolean(duplicate)} sx={buttonSx}>{t("sendRequest")}</CtaButton>)
          )}
        </Box>
      }
    >
      {step === "sent" ? (
        // 2026-12-09: the same path as screen 1, now showing where the request is (verification in progress).
        <Box ref={contentRef} sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
          <Box sx={{ pt: 0.5, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75, textAlign: "center" }}>
            <CheckCircleRounded aria-hidden sx={{ fontSize: 56, color: tokens.vertOs }} />
            <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, color: tokens.bleuFonce }}>
              {returning ? t("alreadySentTitle") : t("sentThanks", { firstName: tracked?.firstName ?? form.firstName.trim() })}
            </Typography>
            <Typography sx={{ fontSize: 14, lineHeight: 1.5, color: muted }}>
              {t(returning ? "alreadySentLead" : "sentLead", { agency: agency.name, purchase: tracked ? purchaseLabel(tracked) : "" })}
            </Typography>
          </Box>
          <RequestPath
            steps={[
              { icon: <CheckRounded />, title: t("track1Title"), text: t("track1Text"), state: "done" },
              { icon: <AccessTimeRounded />, title: t("track2Title"), text: t("track2Text", { agency: agency.name }), state: "now", badge: t("track2Badge") },
              { icon: <MailOutlineRounded />, title: t("track3Title"), text: t("track3Text", { email: tracked?.email ?? form.email.trim() }), state: "todo" },
              { icon: <StarBorderRounded />, title: t("track4Title"), text: t("track4Text"), state: "todo" },
            ]}
          />
          <Typography sx={{ fontSize: 13, color: tokens.gris, textAlign: "center" }}>{t("spamTip")}</Typography>
        </Box>
      ) : step === "conditions" ? (
        conditions
      ) : (
        details
      )}
      {/* Phones: the lists in a second sheet over the form (desktop uses the second page above). */}
      {!desktop && (
        <ResponsiveSheet
          open={open && list !== null}
          onClose={() => setList(null)}
          title={lists[lastList].title}
          closeLabel={t("close")}
        >
          {lists[lastList].content}
        </ResponsiveSheet>
      )}
    </ResponsiveSheet>
  );
}
