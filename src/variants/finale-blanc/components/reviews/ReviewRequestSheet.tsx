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
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import AccessTimeRounded from "@mui/icons-material/AccessTimeRounded";
import Check from "@mui/icons-material/Check";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import StarBorderRounded from "@mui/icons-material/StarBorderRounded";
import VerifiedUserOutlined from "@mui/icons-material/VerifiedUserOutlined";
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

/** Countries offered in Pays, with the dialling code shown in the phone field. */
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
type List = "country" | "activity";

const emptyForm = {
  email: "",
  firstName: "",
  lastName: "",
  country: "FR" as CountryCode | "",
  phone: "",
  /** The company’s activité professionnelle (its questionnaire follows it). */
  product: "" as string,
  description: "",
  robot: false,
};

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
              {selected && <Check sx={{ color: tokens.bleuFonce }} />}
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
 * (Fermer / Continuer). Step 2, the e-mail used with the agency, then the details used to check the purchase if that
 * e-mail isn't found (name, pays, téléphone, activité professionnelle, description), the "robot" box and the data
 * notice (Fermer / Envoyer). Then a confirmation, shown again when the button is pressed after sending. Nothing is sent.
 */
export function ReviewRequestSheet() {
  const t = useTranslations("ReviewRequest");
  const { agency, panel, setPanel } = useCertificate();
  const open = panel === "reviewRequest";
  const [form, setForm] = useState(emptyForm);
  const [step, setStep] = useState<Step>("conditions");
  const [touched, setTouched] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  // 2026-12-09: the requests sent from this page, by company. Opening it again shows where the request is
  // instead of a new form. Kept while the page is open (nothing is really sent).
  const [sentRequests, setSentRequests] = useState<Record<string, { firstName: string; email: string }>>({});
  const sentRequest = sentRequests[agency.id];
  const [returning, setReturning] = useState(false);
  const desktop = useMediaQuery("(min-width:900px)", { noSsr: true });
  // Pays and Activité professionnelle: desktop slides the side sheet to the list (like Filtres); phones open a second sheet.
  const [list, setList] = useState<List | null>(null);
  // The list last opened: keeps its title and rows while its sheet slides away.
  const [lastList, setLastList] = useState<List>("country");
  const countryRef = useRef<HTMLDivElement>(null);
  const activityRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const shownList = useRef<List | null>(list);
  const country = countries.find((item) => item.code === form.country);
  const set = (patch: Partial<typeof emptyForm>) => setForm((current) => ({ ...current, ...patch }));

  // Back on the form, the focus returns to the field that opened the list.
  useEffect(() => {
    const previous = shownList.current;
    if (previous === list) return;
    shownList.current = list;
    if (!list && previous) (previous === "country" ? countryRef : activityRef).current?.querySelector<HTMLElement>('[role="combobox"]')?.focus({ preventScroll: true });
  }, [list]);

  // Each step starts at the top of the sheet.
  useEffect(() => {
    contentRef.current?.parentElement?.scrollTo({ top: 0 });
  }, [step]);

  // Each opening starts from the conditions, or from the tracker when a request was already sent for this company.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setList(null);
      setTouched(false);
      setReturning(Boolean(sentRequest));
      setStep(sentRequest ? "sent" : "conditions");
      if (!sentRequest && step === "sent") setForm(emptyForm);
    }
  }

  const errors = {
    email: !emailPattern.test(form.email.trim()),
    firstName: !form.firstName.trim(),
    lastName: !form.lastName.trim(),
    // 2026-12-09: the phone is optional (the e-mail is required); only a number that was typed is checked.
    phone: form.phone.trim() !== "" && form.phone.replace(/\D/g, "").length < 6,
    description: !form.description.trim(),
  };
  const valid = !Object.values(errors).some(Boolean) && form.country && form.product && form.robot;
  const close = () => setPanel(null);
  const send = () => {
    setTouched(true);
    if (!valid) return;
    setSentRequests((current) => ({ ...current, [agency.id]: { firstName: form.firstName.trim(), email: form.email.trim() } }));
    setReturning(false);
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

  const countryOptions = countries.map((item) => ({ value: item.code, label: item.name, hint: item.dial, leading: <CountryFlag code={item.code} /> }));
  // The company’s own activités professionnelles (2026-11-27).
  const activityOptions = companyActivities(agency).map((activity) => ({ value: activity.id, label: activity.label }));
  const countryList = (
    <OptionList options={countryOptions} value={form.country} label={t("countryTitle")} onChoose={(code) => { set({ country: code }); setList(null); }} />
  );
  const activityList = (
    <OptionList options={activityOptions} value={form.product} label={t("activityTitle")} onChoose={(product) => { set({ product }); setList(null); }} />
  );
  const openList = (which: List) => {
    setLastList(which);
    setList(which);
  };
  const activityMissing = touched && !form.product;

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

  const details = (
    <Box ref={contentRef} component="form" noValidate onSubmit={(event) => { event.preventDefault(); send(); }} sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2, "& .MuiOutlinedInput-root": { borderRadius: tokens.radius.ui, bgcolor: tokens.blanc }, "& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)": { height: 56 } }}>
      <Typography component="h3" sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.4, color: tokens.bleuFonce }}>
        {t("emailLead", { agency: agency.name })}
      </Typography>
      <TextField label={t("email")} type="email" autoComplete="email" inputMode="email" {...field("email")} />

      <Box sx={{ pt: 1, borderTop: `1px solid ${tokens.grisMoyen1}`, mt: 0.5 }}>
        <Typography component="h3" sx={{ pt: 1, fontSize: 16, fontWeight: 600, color: tokens.bleuFonce }}>{t("moreTitle")}</Typography>
        <Typography sx={{ mt: 0.5, fontSize: 13, lineHeight: 1.45, color: tokens.gris }}>{t("moreText")}</Typography>
      </Box>
      <Box sx={{ display: "flex", gap: 1.5 }}>
        <TextField label={t("firstName")} autoComplete="given-name" {...field("firstName")} />
        <TextField label={t("lastName")} autoComplete="family-name" {...field("lastName")} />
      </Box>
      {/* 2026-12-09: Pays and Activité are the same 56 px white field as the others. Desktop opens the dropdown;
          phones open the list sheet instead (the select never opens its own menu there). */}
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
            <Box component="span" sx={{ fontSize: 13, color: tokens.gris }}>{item.dial}</Box>
          </MenuItem>
        ))}
      </TextField>
      <TextField
        label={t("phone")}
        type="tel"
        autoComplete="tel-national"
        inputMode="tel"
        {...field("phone")}
        required={false}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Box component="span" sx={{ fontSize: 16, fontWeight: 600, color: tokens.bleuFonce }}>{country?.dial ?? "+"}</Box>
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <Tooltip title={t("phoneHelp")} enterTouchDelay={0} leaveTouchDelay={5000} arrow>
                  <IconButton edge="end" size="small" aria-label={t("phoneHelpLabel")} sx={{ my: "-6px", color: tokens.gris }}>
                    <InfoOutlined fontSize="small" />
                  </IconButton>
                </Tooltip>
              </InputAdornment>
            ),
          },
        }}
      />
      <TextField
        ref={activityRef}
        select
        required
        fullWidth
        label={t("activity")}
        value={form.product}
        error={activityMissing}
        helperText={activityMissing ? t("required") : undefined}
        onChange={(event) => set({ product: event.target.value })}
        slotProps={{ select: desktop ? {} : { open: false, onOpen: () => openList("activity") } }}
      >
        {activityOptions.map((option) => (
          <MenuItem key={option.value} value={option.value} sx={{ fontSize: 15 }}>{option.label}</MenuItem>
        ))}
      </TextField>
      <TextField
        label={t("description")}
        multiline
        minRows={3}
        {...field("description")}
        helperText={errorText("description") ?? `${form.description.length}/${DESCRIPTION_MAX}`}
        slotProps={{ htmlInput: { maxLength: DESCRIPTION_MAX }, formHelperText: { sx: { textAlign: errorText("description") ? "left" : "right" } } }}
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
      onBack={step === "form" ? () => setStep("conditions") : undefined}
      backLabel={t("backToSteps")}
      closeLabel={t("close")}
      // 2026-12-07 (JF): a pop-up on desktop (Pays and Activité professionnelle are dropdowns there); phones keep the sheet.
      centered
      subPage={{
        open: list !== null,
        title: lastList === "activity" ? t("activityTitle") : t("countryTitle"),
        backLabel: t("backToForm"),
        onBack: () => setList(null),
        children: lastList === "activity" ? activityList : countryList,
      }}
      footer={
        <Box sx={{ p: 2, pt: 1.5, flexShrink: 0, borderTop: `1px solid ${tokens.grisMoyen1}` }}>
          {step === "sent" ? (
            footerButtons(<CtaButton icon={null} onClick={close} sx={buttonSx}>{t("finish")}</CtaButton>)
          ) : step === "conditions" ? (
            footerButtons(<CtaButton onClick={() => setStep("form")} sx={buttonSx}>{t("continue")}</CtaButton>)
          ) : (
            footerButtons(<CtaButton onClick={send} sx={buttonSx}>{t("sendRequest")}</CtaButton>)
          )}
        </Box>
      }
    >
      {step === "sent" ? (
        // 2026-12-09: the same path as screen 1, now showing where the request is (check within 48 h).
        <Box ref={contentRef} sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
          <Box sx={{ pt: 0.5, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75, textAlign: "center" }}>
            <CheckCircleRounded aria-hidden sx={{ fontSize: 56, color: tokens.vertOs }} />
            <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600, color: tokens.bleuFonce }}>
              {returning ? t("alreadySentTitle") : t("sentThanks", { firstName: sentRequest?.firstName ?? form.firstName.trim() })}
            </Typography>
            <Typography sx={{ fontSize: 14, lineHeight: 1.5, color: muted }}>
              {t(returning ? "alreadySentLead" : "sentLead", { agency: agency.name })}
            </Typography>
          </Box>
          <RequestPath
            steps={[
              { icon: <CheckRounded />, title: t("track1Title"), text: t("track1Text"), state: "done" },
              { icon: <AccessTimeRounded />, title: t("track2Title"), text: t("track2Text", { agency: agency.name }), state: "now", badge: t("track2Badge") },
              { icon: <MailOutlineRounded />, title: t("track3Title"), text: t("track3Text", { email: sentRequest?.email ?? form.email.trim() }), state: "todo" },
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
          title={lastList === "activity" ? t("activityTitle") : t("countryTitle")}
          closeLabel={t("close")}
        >
          {lastList === "activity" ? activityList : countryList}
        </ResponsiveSheet>
      )}
    </ResponsiveSheet>
  );
}
