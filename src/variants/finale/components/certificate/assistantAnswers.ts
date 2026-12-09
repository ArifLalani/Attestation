import type { Agency, Collaborator, Criterion, Review, WeekHours } from "@/data/types";
import { activitiesWithReviews } from "@/data/activities";
import { formatCount, formatScore } from "@/lib/format";
import { frenchTime } from "@/lib/hours";
import { normalize } from "@/lib/assistant";
import type { ReviewFilters } from "@/lib/reviewFilters";
import { isPublic, summarize } from "@/lib/scoring";

/**
 * « Assistant IA » (2026-12-09, Lincoln's recommendation): Opinion System's own AI, simulated for the prototype.
 * Every answer is built from the page's own data (reviews, team, hours, address), so it always matches what the page shows,
 * and cites the reviews it rests on. A question it can't answer from the page says so and points to the company.
 */

export type Intent =
  | { kind: "summary" }
  | { kind: "strengths" }
  | { kind: "weaknesses" }
  | { kind: "activity"; id: string; label: string }
  | { kind: "criterion"; criterion: Criterion }
  | { kind: "team" }
  | { kind: "person"; id: string }
  | { kind: "hours" }
  | { kind: "verified" }
  | { kind: "recent" }
  | { kind: "fallback" };

export interface Suggestion {
  label: string;
  intent: Intent;
}

/** A line of text: plain strings and **bold** parts. */
export type Rich = string;

export interface AnswerSection {
  title: string;
  items: { text: string; count?: number }[];
}

export type AnswerAction =
  | { kind: "reviews"; label: string; filters: Partial<ReviewFilters> }
  | { kind: "contact"; label: string }
  | { kind: "call"; label: string; phone: string }
  | { kind: "directions"; label: string; address: string }
  | { kind: "section"; label: string; section: "agences" };

export interface Answer {
  paragraphs: Rich[];
  sections: AnswerSection[];
  /** Text after the sections (e.g. under the hours). */
  notes: Rich[];
  cited: { review: Review; passage: string }[];
  actions: AnswerAction[];
}

const criterionGood: Record<Criterion, string> = {
  accueil: "Accueil chaleureux",
  conseil: "Qualité des conseils",
  competence: "Compétence et sérieux",
  reactivite: "Réactivité et disponibilité",
  suivi: "Suivi du dossier",
  transparence: "Transparence",
  honoraires: "Honoraires jugés justes",
};
const criterionBad: Record<Criterion, string> = {
  accueil: "Accueil à revoir",
  conseil: "Conseils jugés insuffisants",
  competence: "Manque de professionnalisme",
  reactivite: "Difficile à joindre, réponses lentes",
  suivi: "Suivi du dossier irrégulier",
  transparence: "Manque de transparence",
  honoraires: "Honoraires jugés élevés",
};
const criterionPhrase: Record<Criterion, string> = {
  accueil: "l’accueil",
  conseil: "le conseil",
  competence: "la compétence",
  reactivite: "la réactivité",
  suivi: "le suivi",
  transparence: "la transparence",
  honoraires: "les honoraires",
};

const has = (text: string, words: string[]) => words.some((word) => text.includes(word));
const positive = (review: Review) => review.rating >= 4;
const negative = (review: Review) => review.rating < 3;
const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);
const score = (value: number) => `${formatScore(value)}/5`;
const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`);

const criterionWords: [Criterion, string[]][] = [
  ["honoraires", ["honoraire", "prix", "frais", "tarif", " cher ", " chere ", "commission", " cout"]],
  ["reactivite", ["reacti", "rapide", "rapidite", "delai", "repond", "disponib", "joignable", "joindre"]],
  ["accueil", ["accueil", "sympa", "aimable", "gentil", "chaleureu"]],
  ["conseil", [" conseil ", " conseils "]],
  ["competence", ["competen", "professionnel", "serieux", "expert"]],
  ["suivi", [" suivi"]],
  ["transparence", ["transparen", "honnete"]],
];

/** What a question is about. Words are matched without accents or case. */
export function detectIntent(question: string, agency: Agency, team: Collaborator[], reviews: Review[]): Intent {
  const text = ` ${normalize(question)} `;

  // A person of the team, by full name, or a first or last name only one person has.
  const parts = team.map((person) => normalize(person.name).trim().split(" "));
  for (const [index, person] of team.entries()) {
    const [first, ...rest] = parts[index];
    const last = rest.join(" ");
    const unique = (name: string, at: number) => parts.filter((other) => other[at] === name).length === 1;
    if (text.includes(` ${first} ${last} `) || (unique(first, 0) && text.includes(` ${first} `)) || (last.length > 3 && text.includes(` ${last} `))) {
      return { kind: "person", id: person.id };
    }
  }

  if (has(text, ["horaire", "ouvert", "ferme", "adresse", " ou est", " ou se trouve", "acces", "venir", "itineraire", "parking", "telephone", "appeler", "contacter", "rendez vous", " rdv "])) return { kind: "hours" };
  if (has(text, ["label", "opinion system", "controle", "verifie", "fiable", "faux avis", "authentique", "certifi", "confiance", "vrais avis"])) return { kind: "verified" };
  if (has(text, ["point faible", "points faibles", "negatif", "defaut", "reproche", "probleme", "plainte", "mauvais", "ameliorer", "critique", "inconvenient"])) return { kind: "weaknesses" };
  if (has(text, ["point fort", "points forts", "positif", "avantage", "qualite", "apprecie", "aime"])) return { kind: "strengths" };

  // An activity or one of its categories, by name (« la gestion locative », « syndic », « permis B »).
  for (const activity of activitiesWithReviews(agency, reviews)) {
    const names = [activity.label, ...activity.categories.map((item) => item.label)].map((name) => ` ${normalize(name).trim()} `);
    const extra = activity.id === "copropriete" ? [" copro", " syndic"] : activity.id === "transaction" ? [" vendre ", " acheter ", " vente ", " achat ", " estimation", " estimer "] : [];
    if (has(text, [...names, ...extra])) return { kind: "activity", id: activity.id, label: activity.label };
  }

  for (const [criterion, words] of criterionWords) if (has(text, words)) return { kind: "criterion", criterion };
  if (has(text, ["equipe", "conseiller", "negociat", "collaborat", "personnel", "moniteur", " qui "])) return { kind: "team" };
  if (has(text, ["recent", "dernier", "derniere", "evolution", "tendance", "ce mois", "cette annee", "en ce moment", "6 mois", "six mois"])) return { kind: "recent" };
  if (has(text, ["resum", "avis", "pense", "general", "note", "score", "recommand", "synthese", "en bref", "client", "satisf"])) return { kind: "summary" };
  return { kind: "fallback" };
}

/** Criteria most cited in a set of reviews, with how many reviews cite each. */
function topCriteria(reviews: Review[], limit: number, exclude: Criterion[] = []) {
  const counts = new Map<Criterion, number>();
  for (const review of reviews) for (const criterion of review.criteria) counts.set(criterion, (counts.get(criterion) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([criterion]) => !exclude.includes(criterion))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([criterion, count]) => ({ criterion, count }));
}

/** Words that show a sentence is about a criterion, to quote the right one. */
const passageWords: Record<Criterion, string[]> = {
  accueil: ["accueil", "ecoute", "humeur", "merci"],
  conseil: ["conseil", "estimation", "argument", "explique", "pertinent"],
  competence: ["professionn", "serieu", "competen", "precis", "detaille"],
  reactivite: ["joindre", "rapide", "reacti", "delai", "repon", "disponib", "relance", "semaines"],
  suivi: ["suivi", "relance", "retour", "sans suite", "compte rendu", "comptes rendus"],
  transparence: ["transparen", "explication", "clair", "lisible"],
  honoraires: ["prix", "honoraire", "charges", "frais", "cher"],
};

/** The sentence of a comment worth quoting: the one about the criterion, else the middle one (the substance). */
function passageOf(review: Review, criterion?: Criterion) {
  const sentences = (review.comment ?? "").split(/(?<=[.!?])\s+/).filter(Boolean);
  const matching = criterion ? sentences.find((sentence) => has(normalize(sentence), passageWords[criterion])) : undefined;
  return matching ?? sentences[1] ?? sentences[0] ?? "";
}

/** The most recent reviews of a set that have a comment, the ones mentioning a criterion first; never the same sentence twice. */
function cite(reviews: Review[], count: number, criterion?: Criterion) {
  const seen = new Set<string>();
  const cited: { review: Review; passage: string }[] = [];
  const sorted = reviews
    .filter((review) => review.comment)
    .sort((a, b) => Number(criterion ? b.criteria.includes(criterion) : 0) - Number(criterion ? a.criteria.includes(criterion) : 0) || a.daysAgo - b.daysAgo);
  for (const review of sorted) {
    if (cited.length >= count) break;
    const passage = passageOf(review, criterion);
    if (seen.has(passage)) continue;
    seen.add(passage);
    cited.push({ review, passage });
  }
  return cited;
}

/** Strengths and weaknesses of a set of reviews: a criterion is one or the other, never both. */
function strengthsAndWeaknesses(reviews: Review[]) {
  const strengths = topCriteria(reviews.filter(positive), 3);
  const weaknesses = topCriteria(reviews.filter(negative), 2, strengths.map((entry) => entry.criterion));
  return { strengths, weaknesses };
}

/** The activity most of a set of reviews are about (« surtout en gestion de copropriété »). */
function mainActivity(agency: Agency, reviews: Review[]) {
  const [first] = activitiesWithReviews(agency, reviews).sort((a, b) => b.count - a.count);
  return first && percent(first.count, reviews.length) >= 40 ? first : undefined;
}

const days = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const rangesText = (ranges: [string, string][]) => (ranges.length ? ranges.map(([from, to]) => `${frenchTime(from)} – ${frenchTime(to)}`).join(", ") : "fermé");

/** The week's hours, days with the same hours side by side (« Lundi – Vendredi »). */
function weekLines(hours: WeekHours) {
  const lines: { text: string }[] = [];
  let start = 0;
  for (let day = 1; day <= 7; day++) {
    if (day < 7 && rangesText(hours[day] ?? []) === rangesText(hours[start] ?? [])) continue;
    const label = day - 1 === start ? days[start] : `${days[start]} – ${days[day - 1]}`;
    lines.push({ text: `${label} : ${rangesText(hours[start] ?? [])}` });
    start = day;
  }
  return lines;
}

export interface AnswerData {
  agency: Agency;
  team: Collaborator[];
  reviews: Review[];
  /** The sector's word for the customers (clients, assurés, élèves). */
  people: string;
}

export function buildAnswer(intent: Intent, { agency, team, reviews, people }: AnswerData): Answer {
  const answer: Answer = { paragraphs: [], sections: [], notes: [], cited: [], actions: [] };
  const all = summarize(reviews);
  const name = agency.name;
  const contactActions: AnswerAction[] = [
    { kind: "contact", label: "Contacter l’agence" },
    { kind: "call", label: agency.phone, phone: agency.phone },
  ];
  const noReviews = () => {
    answer.paragraphs.push(`${name} n’a pas encore d’avis publiés : les premiers apparaîtront dès qu’ils auront été contrôlés par Opinion System.`);
    answer.actions.push(...contactActions);
    return answer;
  };
  const pushStrengths = (subset: Review[]) => {
    const { strengths, weaknesses } = strengthsAndWeaknesses(subset);
    if (strengths.length) answer.sections.push({ title: "Points forts", items: strengths.map((entry) => ({ text: criterionGood[entry.criterion], count: entry.count })) });
    if (weaknesses.length) answer.sections.push({ title: "Points faibles", items: weaknesses.map((entry) => ({ text: criterionBad[entry.criterion], count: entry.count })) });
    return { strengths, weaknesses };
  };

  switch (intent.kind) {
    case "summary": {
      if (!all.average) return noReviews();
      answer.paragraphs.push(`Les ${people} sont ${all.average >= 4.3 ? "**très satisfaits**" : all.average >= 3.8 ? "**satisfaits**" : "**partagés**"} : **${score(all.average)}** sur ${formatCount(all.count)} avis, et ${percent(reviews.filter(positive).length, all.count)} % des avis donnent 4 ou 5 étoiles.`);
      const { strengths, weaknesses } = pushStrengths(reviews);
      answer.cited = [...cite(reviews.filter(positive), 1, strengths[0]?.criterion), ...cite(reviews.filter(negative), 1, weaknesses[0]?.criterion)];
      if (weaknesses[0]) answer.actions.push({ kind: "reviews", label: `Voir les avis sur ${criterionPhrase[weaknesses[0].criterion]}`, filters: { criteria: [weaknesses[0].criterion] } });
      return answer;
    }
    case "strengths": {
      if (!all.average) return noReviews();
      const { strengths } = strengthsAndWeaknesses(reviews);
      answer.paragraphs.push(`Ce que les ${people} citent le plus dans leurs avis positifs (${formatCount(reviews.filter(positive).length)} avis à 4 ou 5 étoiles) :`);
      answer.sections.push({ title: "Points forts", items: strengths.map((entry) => ({ text: criterionGood[entry.criterion], count: entry.count })) });
      answer.cited = cite(reviews.filter(positive), 2, strengths[0]?.criterion);
      if (strengths[0]) answer.actions.push({ kind: "reviews", label: `Voir les avis sur ${criterionPhrase[strengths[0].criterion]}`, filters: { criteria: [strengths[0].criterion] } });
      return answer;
    }
    case "weaknesses": {
      if (!all.average) return noReviews();
      const negatives = reviews.filter(negative);
      if (!negatives.length) {
        answer.paragraphs.push(`Aucun avis à moins de 3 étoiles : les ${people} n’ont pas signalé de point faible.`);
        return answer;
      }
      const { weaknesses } = strengthsAndWeaknesses(reviews);
      const main = mainActivity(agency, negatives);
      const replied = percent(negatives.filter((review) => review.reply).length, negatives.length);
      answer.paragraphs.push(`Les avis négatifs sont **rares** : ${formatCount(negatives.length)} sur ${formatCount(all.count)} (${percent(negatives.length, all.count)} %).${main ? ` La plupart concernent l’activité **${main.label}**.` : ""}`);
      answer.sections.push({ title: "Points faibles", items: weaknesses.map((entry) => ({ text: criterionBad[entry.criterion], count: entry.count })) });
      if (replied) answer.notes.push(`L’agence a répondu publiquement à ${replied} % de ces avis.`);
      answer.cited = cite(negatives, 2, weaknesses[0]?.criterion);
      if (weaknesses[0]) answer.actions.push({ kind: "reviews", label: `Voir les avis sur ${criterionPhrase[weaknesses[0].criterion]}`, filters: { criteria: [weaknesses[0].criterion] } });
      return answer;
    }
    case "activity": {
      const subset = reviews.filter((review) => review.activity === intent.id);
      const summary = summarize(subset);
      if (!summary.average || !isPublic(summary.count, agency.publicThreshold)) {
        answer.paragraphs.push(`Il n’y a pas encore assez d’avis sur **${intent.label.toLowerCase()}** pour en tirer une tendance.`);
        answer.actions.push(...contactActions);
        return answer;
      }
      answer.paragraphs.push(`**${intent.label}** : **${score(summary.average)}** sur ${formatCount(summary.count)} avis, ${percent(subset.filter(positive).length, summary.count)} % à 4 ou 5 étoiles.`);
      const { strengths, weaknesses } = pushStrengths(subset);
      answer.cited = [...cite(subset.filter(positive), 1, strengths[0]?.criterion), ...cite(subset.filter(negative), 1, weaknesses[0]?.criterion)];
      answer.actions.push({ kind: "reviews", label: `Voir les ${formatCount(summary.count)} avis`, filters: { activities: [intent.id] } });
      return answer;
    }
    case "criterion": {
      const subset = reviews.filter((review) => review.criteria.includes(intent.criterion));
      const summary = summarize(subset);
      const phrase = criterionPhrase[intent.criterion];
      if (!summary.average) {
        answer.paragraphs.push(`Aucun avis ne parle de ${phrase} pour l’instant.`);
        return answer;
      }
      const verdict = summary.average >= 4.2 ? "un **point fort**" : summary.average >= 3.5 ? "un sujet **plutôt bien noté**" : "un **point à améliorer**";
      answer.paragraphs.push(`${formatCount(summary.count)} avis parlent de ${phrase}, avec une note moyenne de **${score(summary.average)}** : c’est ${verdict}.`);
      answer.cited = [...cite(subset.filter(positive), 1, intent.criterion), ...cite(subset.filter(negative), 1, intent.criterion)];
      answer.actions.push({ kind: "reviews", label: `Voir les ${formatCount(summary.count)} avis`, filters: { criteria: [intent.criterion] } });
      return answer;
    }
    case "team": {
      if (!team.length) {
        answer.paragraphs.push(`La page de ${name} ne présente pas son équipe.`);
        answer.actions.push(...contactActions);
        return answer;
      }
      const ranked = team
        .map((person) => ({ person, ...summarize(reviews.filter((review) => review.collaboratorId === person.id)) }))
        .filter((entry) => entry.average !== null && isPublic(entry.count, agency.publicThreshold))
        .sort((a, b) => b.average! - a.average! || b.count - a.count);
      const praised = topCriteria(reviews.filter((review) => review.collaboratorId && positive(review)), 2).map((entry) => criterionPhrase[entry.criterion]);
      answer.paragraphs.push(`L’équipe compte **${team.length} ${team.length > 1 ? "personnes" : "personne"}**.${praised.length ? ` Les ${people} saluent surtout ${list(praised)}.` : ""}`);
      if (ranked.length) answer.sections.push({ title: "Les mieux notés", items: ranked.slice(0, 3).map((entry) => ({ text: `${entry.person.name}, ${entry.person.role.toLowerCase()} : ${score(entry.average!)}`, count: entry.count })) });
      answer.cited = cite(reviews.filter((review) => review.collaboratorId && positive(review)), 1);
      answer.actions.push({ kind: "section", label: "Voir l’équipe", section: "agences" });
      return answer;
    }
    case "person": {
      const person = team.find((member) => member.id === intent.id)!;
      const subset = reviews.filter((review) => review.collaboratorId === person.id);
      const summary = summarize(subset);
      if (!summary.average || !isPublic(summary.count, agency.publicThreshold)) {
        answer.paragraphs.push(`${person.name} n’a pas encore assez d’avis pour avoir une note publique.`);
        return answer;
      }
      const cited = topCriteria(subset.filter(positive), 2).map((entry) => criterionPhrase[entry.criterion]);
      answer.paragraphs.push(`**${person.name}**, ${person.role.toLowerCase()} : **${score(summary.average)}** sur ${formatCount(summary.count)} avis.${cited.length ? ` Ses ${people} citent surtout ${list(cited)}.` : ""}`);
      answer.cited = cite(subset, 2);
      answer.actions.push({ kind: "reviews", label: `Voir ses ${formatCount(summary.count)} avis`, filters: { collaboratorId: person.id } });
      return answer;
    }
    case "hours": {
      answer.paragraphs.push(`${name} se trouve au **${agency.address}**.`);
      answer.sections.push({ title: "Horaires", items: weekLines(agency.hours) });
      answer.notes.push("Les horaires peuvent changer les jours fériés : ils sont indiqués sur la page.");
      answer.actions.push({ kind: "directions", label: "Itinéraire", address: agency.address }, { kind: "call", label: agency.phone, phone: agency.phone });
      return answer;
    }
    case "verified": {
      const controle = summarize(reviews.filter((review) => review.status === "controle"));
      answer.paragraphs.push("Le label Opinion System garantit que **chaque avis vient d’un vrai client**, invité après sa prestation, et qu’il est contrôlé avant d’être publié, bon ou mauvais. L’entreprise ne peut ni modifier ni supprimer un avis.");
      if (controle.average) answer.paragraphs.push(`${name} a **${formatCount(controle.count)} avis contrôlés**, notés **${score(controle.average)}** en moyenne.`);
      if (controle.average) answer.actions.push({ kind: "reviews", label: "Voir les avis contrôlés", filters: { type: "controle" } });
      return answer;
    }
    case "recent": {
      if (!all.average) return noReviews();
      const half = reviews.filter((review) => review.daysAgo < 183);
      const recent = summarize(half);
      if (!recent.average) {
        answer.paragraphs.push("Aucun avis sur les 6 derniers mois.");
        return answer;
      }
      const delta = recent.average - all.average;
      answer.paragraphs.push(`Sur les 6 derniers mois : **${score(recent.average)}** sur ${formatCount(recent.count)} avis, ${delta > 0.05 ? "**en hausse**" : delta < -0.05 ? "**en baisse**" : "**stable**"} par rapport à la note globale (${score(all.average)}).`);
      pushStrengths(half);
      answer.cited = cite(half, 2);
      answer.actions.push({ kind: "reviews", label: "Voir les avis de l’année", filters: { period: "year" } });
      return answer;
    }
    case "fallback":
      answer.paragraphs.push(`Je n’ai pas cette information : ni les avis ni la page de ${name} n’en parlent.`, "Le plus sûr est de poser la question directement à l’agence :");
      answer.actions.push(...contactActions);
      return answer;
  }
}

/**
 * The suggestions, from the page's data (at most 6): summary, strengths, weaknesses, the second activity (the first is
 * what most reviews are about anyway), the team (2 people or more), hours and access. Without reviews: the label first.
 */
export function suggestionsFor(agency: Agency, team: Collaborator[], reviews: Review[]): Suggestion[] {
  const items: Suggestion[] = [];
  if (reviews.length) {
    items.push({ label: "Résumer les avis", intent: { kind: "summary" } }, { label: "Points forts", intent: { kind: "strengths" } }, { label: "Points faibles", intent: { kind: "weaknesses" } });
    const activities = activitiesWithReviews(agency, reviews).sort((a, b) => b.count - a.count);
    const activity = activities[1] ?? (activities.length > 1 ? activities[0] : undefined);
    if (activity) items.push({ label: activity.label, intent: { kind: "activity", id: activity.id, label: activity.label } });
  } else {
    items.push({ label: "Que garantit le label Opinion System ?", intent: { kind: "verified" } });
  }
  if (team.length >= 2) items.push({ label: reviews.length ? "Avis sur l’équipe" : "Présenter l’équipe", intent: { kind: "team" } });
  items.push({ label: "Horaires et accès", intent: { kind: "hours" } });
  return items.slice(0, 6);
}

/** Follow-ups after an answer: what wasn't asked yet, plus the last 6 months. */
export function followUpsFor(suggestions: Suggestion[], asked: Intent[], reviews: Review[]): Suggestion[] {
  const done = new Set(asked.map((intent) => JSON.stringify(intent)));
  const extra: Suggestion[] = reviews.length ? [{ label: "Avis des 6 derniers mois", intent: { kind: "recent" } }] : [];
  return [...extra, ...suggestions].filter((item) => !done.has(JSON.stringify(item.intent))).slice(0, 4);
}
