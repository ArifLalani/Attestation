"use client";

/**
 * Use cases (2026-11-26): the edge states of the certificate page, each one a demo client built from the La Boîte Immo data.
 * Open them at /fr-fr/variantes/finale-cartes/cas/<slug>. The default page (/finale/20871) is the « normal » case: real estate,
 * a logo, a photo, a team of 6, 5 agencies, 2 500 reviews.
 */

import { createContext, useContext, useMemo } from "react";
import { agencies as lbiAgencies, getAgency, mainAgencyId } from "@/data/agencies";
import { getAgencyDataset, type AgencyDataset } from "@/data/reviews";
import { assignActivity, companyActivities } from "@/data/activities";
import { isPublic, summarize } from "@/lib/scoring";
import type { Agency, Collaborator, Criterion, Review, WeekHours } from "@/data/types";

// ---------------------------------------------------------------------------------------------------------------------
// Sectors: the words follow the client's trade (table agreed 2026-11-26).

export type SectorId = "immobilier" | "assurance" | "auto-ecole" | "services";

export interface SectorProfile {
  id: SectorId;
  /** « agence » or « établissement » (lower case, singular). */
  place: string;
  /** Plural. */
  places: string;
  /** « Notre agence » / « Notre établissement ». */
  ourPlace: string;
  /** « Nos agences » / « Nos établissements ». */
  ourPlaces: string;
  /** The tab in the header. */
  tab: string;
  /** Who writes the reviews: « clients », « assurés », « élèves », « intervenants ». */
  people: string;
  /** The team, as the trade calls it: « Négociateurs », « Conseillers », « Moniteurs », « Équipe ». */
  team: string;
  /** The hero's two lines over the photo. */
  kicker: string;
  tagline: string;
  /** One sector question per review criterion (Case 7: the best-rated criterion picks the question). */
  questions: Record<Criterion, string>;
}

const realEstateQuestions: Record<Criterion, string> = {
  accueil: "Comment est l’accueil en agence ?",
  conseil: "Les conseils sont-ils pertinents ?",
  competence: "L’équipe est-elle compétente ?",
  reactivite: "L’agence est-elle réactive ?",
  suivi: "Comment se passe le suivi du dossier ?",
  transparence: "L’agence est-elle transparente ?",
  honoraires: "Les honoraires sont-ils justifiés ?",
};

export const sectors: Record<SectorId, SectorProfile> = {
  immobilier: {
    id: "immobilier", place: "agence", places: "agences", ourPlace: "Notre agence", ourPlaces: "Nos agences", tab: "Agence",
    people: "clients", team: "Négociateurs",
    kicker: "Une équipe. De vraies expériences.", tagline: "Votre projet mérite d’être entre de bonnes mains.",
    questions: realEstateQuestions,
  },
  assurance: {
    id: "assurance", place: "agence", places: "agences", ourPlace: "Notre agence", ourPlaces: "Nos agences", tab: "Agence",
    people: "assurés", team: "Conseillers",
    kicker: "Des conseillers. De vrais avis d’assurés.", tagline: "Votre protection mérite d’être entre de bonnes mains.",
    questions: {
      accueil: "Comment est l’accueil en agence ?",
      conseil: "Les conseils sont-ils adaptés à mes besoins ?",
      competence: "Les conseillers sont-ils compétents ?",
      reactivite: "Comment sont gérés les sinistres ?",
      suivi: "Comment sont gérés les sinistres ?",
      transparence: "Les contrats sont-ils clairs ?",
      honoraires: "Bon rapport qualité/prix ?",
    },
  },
  "auto-ecole": {
    id: "auto-ecole", place: "établissement", places: "établissements", ourPlace: "Notre établissement", ourPlaces: "Nos établissements", tab: "Établissement",
    people: "élèves", team: "Moniteurs",
    kicker: "Des moniteurs. De vrais avis d’élèves.", tagline: "Votre permis mérite d’être entre de bonnes mains.",
    questions: {
      accueil: "Comment est l’accueil ?",
      conseil: "Les moniteurs sont-ils pédagogues ?",
      competence: "Les moniteurs sont-ils pédagogues ?",
      reactivite: "Les délais pour passer le permis ?",
      suivi: "Comment se passe le suivi de la formation ?",
      transparence: "Les tarifs sont-ils clairs ?",
      honoraires: "Rapport qualité/prix ?",
    },
  },
  services: {
    id: "services", place: "établissement", places: "établissements", ourPlace: "Notre établissement", ourPlaces: "Nos établissements", tab: "Établissement",
    people: "clients", team: "Équipe",
    kicker: "Une équipe. De vraies expériences.", tagline: "Votre quotidien mérite d’être entre de bonnes mains.",
    questions: {
      accueil: "Comment est l’accueil ?",
      conseil: "Les conseils sont-ils utiles ?",
      competence: "Les intervenants sont-ils compétents ?",
      reactivite: "L’entreprise est-elle réactive ?",
      suivi: "Comment se passe le suivi ?",
      transparence: "L’entreprise est-elle transparente ?",
      honoraires: "Bon rapport qualité/prix ?",
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------------
// Demo data helpers.

const round1 = (value: number) => Math.round(value * 10) / 10;

/**
 * A smaller dataset cut from La Boîte Immo's: `count` reviews spread over the whole history, their ratings shifted so the
 * average lands on `average`. Reviews that point to someone outside `team` lose that link (and their reply).
 */
function derive(count: number, average: number, team: Collaborator[], salt = 0, activities: string[] = []): AgencyDataset {
  // Outside real estate (2026-11-27), each review moves to one of the company’s own activities and categories.
  const offered = activities.length ? companyActivities({ activities } as Agency) : [];
  const source = getAgencyDataset(getAgency(mainAgencyId)!).reviews;
  const step = source.length / Math.max(1, count);
  const picked: Review[] = [];
  for (let i = 0; i < count; i++) picked.push(source[Math.min(source.length - 1, Math.floor(i * step + (salt % Math.max(1, Math.floor(step)))))]);
  const ids = new Set(team.map((member) => member.id));
  // A made-up team (Case 4, 2026-11-27): each La Boîte Immo person's reviews go to one of the new people, so they get scores too.
  const sourceIds = lbiTeam().map((member) => member.id);
  const newTeam = team.length > 0 && !team.some((member) => sourceIds.includes(member.id));
  const owner = (id: string | undefined) => {
    if (!id) return undefined;
    if (ids.has(id)) return id;
    const index = sourceIds.indexOf(id);
    return newTeam && index >= 0 ? team[index % team.length].id : undefined;
  };
  const reviews = picked.map((review, index) => {
    const linked = owner(review.collaboratorId);
    const replier = owner(review.reply?.collaboratorId);
    const reply = review.reply && replier ? { ...review.reply, collaboratorId: replier } : undefined;
    const moved = { ...review, id: `${review.id}-c${salt}-${index}`, collaboratorId: linked, reply };
    return offered.length ? assignActivity(moved, offered, index + salt * 1000) : moved;
  });
  return { team, reviews: shiftAverage(reviews, average) };
}

/** Moves every rating by the same step until the average lands on `average`. */
function shiftAverage(reviews: Review[], average: number): Review[] {
  for (let pass = 0; pass < 12 && reviews.length; pass++) {
    const mean = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    const delta = average - mean;
    if (Math.abs(delta) < 0.02) break;
    reviews = reviews.map((review) => ({ ...review, rating: Math.min(5, Math.max(0.5, round1(review.rating + delta))) }));
  }
  return reviews;
}

const coreRealEstate = ["transaction", "gestion-locative", "copropriete"];


const lbi = getAgency(mainAgencyId)!;
const lbiTeam = () => getAgencyDataset(lbi).team;

const lbiGroupSlug = "groupe-la-boite-immo";
const lbiGroupLink = { name: lbi.name, href: `/fr-fr/variantes/finale-cartes/cas/${lbiGroupSlug}` };

export function parentGroupFor(agency: Agency, useCase: UseCase | null) {
  if (useCase?.parentGroup) return useCase.parentGroup;
  const lbiScenarios = ["1-sans-logo", "5-sans-equipe", "8-sans-photo", "9-plus-de-5"];
  if (lbiAgencies.some(({ id }) => id === agency.id) || (useCase && lbiScenarios.includes(useCase.slug))) {
    return lbiGroupLink;
  }
}

/** A group an agency belongs to, for « Nos groupes » in its sheet: its page, logo, number of agencies and score. */
export interface GroupSummary { name: string; href: string; logo?: string; agencies: number; average: number | null; count: number }

const groupSummaries = new Map<string, GroupSummary>();

/**
 * The groups an agency belongs to (2026-12-07). The demo has one each: La Boîte Immo's agencies its group, Nestenn's
 * agencies Nestenn. Built from the group's own page (same agencies, reviews and score), once, when a sheet asks for it.
 */
export function groupsFor(agency: Agency, useCase: UseCase | null): GroupSummary[] {
  const link = parentGroupFor(agency, useCase);
  if (!link) return [];
  const slug = link.href.split("/").pop()!;
  let summary = groupSummaries.get(slug);
  if (!summary) {
    const group = buildCase(slug);
    if (!group) return [];
    const stats = summarize(group.dataset.reviews);
    summary = {
      name: group.agency.name, href: link.href, logo: group.agency.logo || undefined, agencies: group.extraAgencies?.length ?? 0,
      average: isPublic(stats.count, group.agency.publicThreshold) ? stats.average : null, count: stats.count,
    };
    groupSummaries.set(slug, summary);
  }
  return [summary];
}

/** Six to fourteen more La Boîte Immo agencies around Toulon and Marseille, for Case 9 (more than 5 agencies). */
const extraPlaces: [string, string, number, number][] = [
  ["Sanary-sur-Mer", "4 Quai Wilson, 83110 Sanary-sur-Mer, France", 43.1192, 5.8013],
  ["Bandol", "18 All. Jean Moulin, 83150 Bandol, France", 43.1366, 5.7536],
  ["La Seyne-sur-Mer", "9 Pl. Martel Esprit, 83500 La Seyne-sur-Mer, France", 43.1009, 5.8786],
  ["Six-Fours-les-Plages", "51 Av. du Maréchal Juin, 83140 Six-Fours-les-Plages, France", 43.0937, 5.8395],
  ["Ollioules", "2 Pl. Jean Jaurès, 83190 Ollioules, France", 43.1395, 5.8473],
  ["La Valette-du-Var", "7 Av. Pablo Picasso, 83160 La Valette-du-Var, France", 43.1375, 5.9831],
  ["La Garde", "26 Rue Raspail, 83130 La Garde, France", 43.1246, 6.0109],
  ["Le Pradet", "3 Pl. du Général de Gaulle, 83220 Le Pradet, France", 43.1059, 6.0213],
  ["Bormes-les-Mimosas", "1 Pl. Saint-François, 83230 Bormes-les-Mimosas, France", 43.1508, 6.3418],
  ["Cogolin", "12 Rue Nationale, 83310 Cogolin, France", 43.2526, 6.5299],
  ["Sainte-Maxime", "5 Av. Charles de Gaulle, 83120 Sainte-Maxime, France", 43.3093, 6.6359],
  ["Brignoles", "14 Pl. Carami, 83170 Brignoles, France", 43.4058, 6.0616],
  ["Aubagne", "8 Cours Maréchal Foch, 13400 Aubagne, France", 43.2927, 5.5708],
  ["Marseille 8e", "120 Av. du Prado, 13008 Marseille, France", 43.2731, 5.3925],
];

function extraAgencies(): Agency[] {
  return extraPlaces.map(([city, address, lat, lng], index) => ({
    ...lbiAgencies[1 + (index % 4)],
    id: `cas9-${index + 1}`,
    city,
    address,
    geo: { lat, lng },
    phone: `+33 4 65 71 2${5 + Math.floor(index / 10)} ${String((index % 10) * 10).padStart(2, "0")}`,
    email: `${city.toLowerCase().normalize("NFD").replace(/[^a-z]+/g, "")}@lbi.fr`,
    sisterAgencyIds: [],
  }));
}

// ---------------------------------------------------------------------------------------------------------------------
// The cases.

export interface UseCase {
  slug: string;
  /** Case number and short title, for the index and the screenshots. */
  title: string;
  agency: Agency;
  dataset: AgencyDataset;
  sector: SectorId;
  /** Other agencies of the client that are not in the La Boîte Immo data. */
  extraAgencies?: Agency[];
  /** Case 7: the criterion the sector question comes from, when the demo should show a given one. */
  criterion?: Criterion;
  /** The review quoted in the hero without a photo, written for the sector (the demo reviews are about real estate). */
  quote?: { comment: string; authorName: string; productLabel: string; daysAgo: number };
  /** The client’s own figures (Case 10), shown in Démarche Qualité instead of the ones worked out from the demo reviews. Percent. */
  rates?: { satisfaction: number; recommendation: number };
  /** The client’s own two lines over the hero photo (Case 10), instead of the sector’s. */
  hero?: { kicker: string; tagline: string };
  /** A group (Case 10, 2026-11-30): a head office and its agencies. The hero shows no city, the tab reads « Agences »,
   *  and « Voici où nous trouver » lists the agencies right away, each opening its summary. */
  group?: boolean;
  /** Some group certificates list branch locations only. */
  showHeadOffice?: boolean;
  /** The group certificate linked from an individual agency's network list. */
  parentGroup?: { name: string; href: string };
  /** The client's own data for its other agencies (Case 10), instead of the small made-up sets. */
  datasetOf?: (agency: Agency) => AgencyDataset | undefined;
  /** Where an agency's own page is (Case 10, 2026-11-30), for « Voir la page de l'agence » and its review links. */
  pageOf?: (agency: Agency) => string | undefined;
  /** A group (Case 10): its reviews from agencies the page doesn't list, under one label. */
  network?: { id: string; label: string };
}

const noPhotos = { coverPhoto: "", photos: [] as string[] };

// Each company’s activités professionnelles (2026-11-27): its own pick from its sector’s catalogue (src/data/activities.ts).
const babychouActivities = ["garde-enfants", "sortie-ecole", "aide-devoirs"];
const generaliActivities = ["assurance-auto", "assurance-habitation", "sante-prevoyance", "assurance-emprunteur", "sinistre"];
const soloActivities = ["transaction", "gestion-locative"];
const dubardActivities = ["permis-b", "conduite-accompagnee", "code", "permis-moto"];

// Case 10 (2026-11-30): Nestenn Immobilier, a real network (nestenn.com), its head office at La Garde and five agencies
// around Toulon. Photos and logo from nestenn.com (public/images/nestenn). Agency emails other than La Garde’s are guesses.
const nestennActivities = [...coreRealEstate, "immobilier-luxe", "immobilier-entreprise", "viager", "conciergerie"];
const nestennHours: WeekHours = [0, 1, 2, 3, 4].map((): [string, string][] => [["09:00", "12:00"], ["14:00", "19:00"]]).concat([[["09:00", "12:00"]], []]);
const nestennPlaces: [string, string, string, string, string, number, number][] = [
  ["la-garde", "La Garde", "245 Avenue Sadi Carnot, 83130 La Garde, France", "+33 4 94 31 45 01", "lagarde", 43.1243, 6.0118],
  ["la-crau", "La Crau", "100 Avenue de Toulon, 83260 La Crau, France", "+33 4 89 29 12 52", "lacrau", 43.149, 6.0705],
  ["le-pradet", "Le Pradet", "4 Rue Joseph Lantrua, 83220 Le Pradet, France", "+33 4 94 35 10 10", "lepradet", 43.1057, 6.0225],
  ["la-seyne-sur-mer", "La Seyne-sur-Mer", "107 Avenue Pablo Neruda, 83500 La Seyne-sur-Mer, France", "+33 4 94 14 37 03", "laseyne", 43.096, 5.88],
  ["la-londe-les-maures", "La Londe-les-Maures", "119 Avenue Albert Roux, 83250 La Londe-les-Maures, France", "+33 4 83 69 14 55", "lalonde", 43.1375, 6.2345],
  // 2026-11-30: the network's other agencies around Toulon (nestenn.com), so the agency filter lists a real network.
  ["toulon", "Toulon", "64 Rue Victor Clappier, 83000 Toulon, France", "+33 4 94 22 24 40", "toulon", 43.125, 5.929],
  ["toulon-le-mourillon", "Toulon Le Mourillon", "216 Boulevard Cunéo, 83000 Toulon, France", "+33 4 94 62 44 24", "toulonmourillon", 43.111, 5.944],
  ["six-fours-les-plages", "Six-Fours-les-Plages", "210 Boulevard des Écoles, 83140 Six-Fours-les-Plages, France", "+33 4 94 90 62 68", "six-fours", 43.094, 5.839],
  ["hyeres", "Hyères", "51 Avenue Gambetta, 83400 Hyères, France", "+33 4 94 00 34 41", "hyeres", 43.119, 6.129],
  ["carqueiranne", "Carqueiranne", "39 Avenue Général de Gaulle, 83320 Carqueiranne, France", "+33 4 94 00 19 20", "carqueiranne", 43.095, 6.074],
  ["bandol", "Bandol", "9 Rue de la République, 83150 Bandol, France", "+33 4 23 14 73 29", "bandol", 43.136, 5.753],
];
/**
 * A bigger network for the demo (2026-11-30, « pretend the group has over 250 agencies »): 4 made-up agencies in each of
 * 60 French towns, with the real agencies' storefronts. Only on the group's page; each has a page of its own.
 */
const demoTowns: [string, string, number, number][] = [
  ["Paris", "75001", 48.8566, 2.3522], ["Marseille", "13001", 43.2965, 5.3698], ["Lyon", "69001", 45.764, 4.8357], ["Toulouse", "31000", 43.6047, 1.4442],
  ["Nice", "06000", 43.7102, 7.262], ["Nantes", "44000", 47.2184, -1.5536], ["Montpellier", "34000", 43.6108, 3.8767], ["Strasbourg", "67000", 48.5734, 7.7521],
  ["Bordeaux", "33000", 44.8378, -0.5792], ["Lille", "59000", 50.6292, 3.0573], ["Rennes", "35000", 48.1173, -1.6778], ["Reims", "51100", 49.2583, 4.0317],
  ["Saint-Étienne", "42000", 45.4397, 4.3872], ["Le Havre", "76600", 49.4944, 0.1079], ["Grenoble", "38000", 45.1885, 5.7245], ["Dijon", "21000", 47.322, 5.0415],
  ["Angers", "49000", 47.4784, -0.5632], ["Nîmes", "30000", 43.8367, 4.3601], ["Villeurbanne", "69100", 45.7719, 4.8902], ["Clermont-Ferrand", "63000", 45.7772, 3.087],
  ["Le Mans", "72000", 48.0061, 0.1996], ["Aix-en-Provence", "13100", 43.5297, 5.4474], ["Brest", "29200", 48.3904, -4.4861], ["Tours", "37000", 47.3941, 0.6848],
  ["Amiens", "80000", 49.8941, 2.2958], ["Limoges", "87000", 45.8336, 1.2611], ["Annecy", "74000", 45.8992, 6.1294], ["Perpignan", "66000", 42.6887, 2.8948],
  ["Metz", "57000", 49.1193, 6.1757], ["Besançon", "25000", 47.2378, 6.0241], ["Orléans", "45000", 47.9029, 1.9093], ["Rouen", "76000", 49.4432, 1.0999],
  ["Mulhouse", "68100", 47.7508, 7.3359], ["Caen", "14000", 49.1829, -0.3707], ["Nancy", "54000", 48.6921, 6.1844], ["Avignon", "84000", 43.9493, 4.8055],
  ["Cannes", "06400", 43.5528, 7.0174], ["Antibes", "06600", 43.5808, 7.1251], ["Fréjus", "83600", 43.4331, 6.7369], ["Saint-Raphaël", "83700", 43.4252, 6.7684],
  ["Draguignan", "83300", 43.5366, 6.4646], ["Brignoles", "83170", 43.4058, 6.0614], ["Sanary-sur-Mer", "83110", 43.1192, 5.8007], ["Ollioules", "83190", 43.1394, 5.8476],
  ["La Valette-du-Var", "83160", 43.1376, 5.9831], ["Sainte-Maxime", "83120", 43.3089, 6.6358], ["Saint-Tropez", "83990", 43.2727, 6.6406], ["Aubagne", "13400", 43.2927, 5.5708],
  ["La Ciotat", "13600", 43.1748, 5.6046], ["Martigues", "13500", 43.4045, 5.0476], ["Arles", "13200", 43.6768, 4.6303], ["Salon-de-Provence", "13300", 43.6404, 5.0973],
  ["Pau", "64000", 43.2951, -0.3708], ["Bayonne", "64100", 43.4929, -1.4748], ["La Rochelle", "17000", 46.1603, -1.1511], ["Poitiers", "86000", 46.5802, 0.3404],
  ["Ajaccio", "20000", 41.9192, 8.7386], ["Bastia", "20200", 42.6977, 9.4508], ["Valence", "26000", 44.9334, 4.8924], ["Chambéry", "73000", 45.5646, 5.9178],
];
const demoQuarters = ["Centre", "Gare", "Nord", "Sud"];
const demoStreets = ["Rue de la République", "Avenue Jean Jaurès", "Boulevard Gambetta", "Rue Victor Hugo", "Avenue de la Libération", "Rue Pasteur", "Cours Lafayette", "Place de la Mairie"];
const slugify = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pair = (n: number) => String(10 + (n % 89)).padStart(2, "0");
/** [slug, place name, address, phone, mailbox, lat, lng, photo slug] of the made-up agencies. */
const nestennDemoPlaces: [string, string, string, string, string, number, number, string][] = demoTowns.flatMap(([town, postcode, lat, lng], t) =>
  demoQuarters.map((quarter, q): [string, string, string, string, string, number, number, string] => {
    const n = t * 4 + q;
    const slug = `demo-${slugify(town)}-${slugify(quarter)}`;
    const offset = [[0, 0], [0.012, 0.016], [0.022, -0.01], [-0.018, 0.008]][q];
    return [slug, `${town} ${quarter}`, `${3 + ((n * 17) % 180)} ${demoStreets[n % demoStreets.length]}, ${postcode} ${town}, France`,
      `+33 ${[1, 4, 5, 2, 3][n % 5]} ${pair(n * 7)} ${pair(n * 13)} ${pair(n * 29)} ${pair(n * 31)}`,
      slug.replace(/^demo-/, "").replace(/-/g, ""), lat + offset[0], lng + offset[1], nestennPlaces[n % nestennPlaces.length][0]];
  }));

/**
 * How many reviews each agency has (2026-11-30): every one of the group's 70 000 reviews belongs to one of its agencies
 * (no « Autres agences du réseau »), between about 120 and 440 each, adding up to exactly 70 000.
 */
const nestennTotal = 70000;
const nestennCounts = (() => {
  const raw = Array.from({ length: nestennPlaces.length + nestennDemoPlaces.length }, (_, i) => 120 + ((i * 37) % 320));
  const sum = raw.reduce((a, b) => a + b, 0);
  const counts = raw.map((value) => Math.floor((value * nestennTotal) / sum));
  let left = nestennTotal - counts.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % counts.length, left--) counts[i]++;
  return counts;
})();

/** Each Nestenn agency's reviews, the same on the group's page and on the agency's own page (computed once). */
const nestennData = new Map<string, AgencyDataset>();

const demoFirstNames: [string, "f" | "m"][] = [
  ["Julie", "f"], ["Thomas", "m"], ["Léa", "f"], ["Maxime", "m"], ["Manon", "f"], ["Antoine", "m"], ["Pauline", "f"], ["Julien", "m"],
  ["Laura", "f"], ["Romain", "m"], ["Marion", "f"], ["Kevin", "m"], ["Céline", "f"], ["Quentin", "m"], ["Anaïs", "f"], ["Florian", "m"],
  ["Elodie", "f"], ["Guillaume", "m"], ["Mathilde", "f"], ["Alexandre", "m"], ["Audrey", "f"], ["Benjamin", "m"], ["Charlotte", "f"],
  ["Damien", "m"], ["Émilie", "f"], ["François", "m"], ["Hélène", "f"], ["Jérôme", "m"], ["Lucie", "f"], ["Olivier", "m"], ["Sophie", "f"],
];
const demoLastNames = ["Martin", "Bernard", "Dubois", "Moreau", "Lefebvre", "Garnier", "Faure", "Rousseau", "Blanc", "Guerin", "Muller",
  "Henry", "Roussel", "Nicolas", "Perrot", "Morin", "Mathieu", "Clement", "Gauthier", "Dumont", "Lopez", "Fontaine", "Chevalier",
  "Robin", "Masson", "Sanchez", "Boyer", "Denis", "Lemaire", "Duval", "Joly", "Gautier", "Roger", "Roche", "Roy", "Noel", "Meyer"];
/** Roles past the first three people: mostly négociateurs, some gestion locative, assistants and financing advisers. */
const demoRole = (index: number, gender: "f" | "m") => {
  const f = gender === "f";
  if (index % 11 === 4) return f ? "Assistante commerciale" : "Assistant commercial";
  if (index % 7 === 2) return f ? "Gestionnaire locative" : "Gestionnaire locatif";
  if (index % 17 === 9) return f ? "Conseillère en financement" : "Conseiller en financement";
  return f ? "Négociatrice immobilière" : "Négociateur immobilier";
};
/**
 * How many people work at an agency (2026-12-04): as many as its reviews can give a score to. Only Opinion System's reviews
 * name a person; about 24 of them each on average (2026-12-04: half the first teams), so most people have a score and a newcomer
 * or two don't yet (4 to 15 people).
 */
const nestennTeamSize = (linked: number) => Math.min(15, Math.max(4, Math.round(linked / 24)));

/**
 * Who handled each review that names someone (2026-12-04), spread the way it is in an agency: the last ~10 % are newcomers
 * with 0 to 4 reviews (« Pas encore de note »); everyone else has at least 5, a couple of top sellers (négociateurs) far more, the rest between.
 * The order is shuffled so a person's reviews are spread over the years.
 */
function nestennOwners(team: Collaborator[], linked: number, seed: number): string[] {
  const newcomers = Math.max(1, Math.round(team.length * 0.1));
  const settled = team.length - newcomers;
  const counts = team.map((_, i) => (i >= settled ? (i * 3 + seed) % 5 : 0));
  let left = linked - counts.reduce((a, b) => a + b, 0);
  const floor = Math.min(5, Math.floor(left / Math.max(1, settled)));
  for (let i = 0; i < settled; i++) counts[i] = floor;
  left -= floor * settled;
  const weights = team.slice(0, settled).map((person, i) => (/^Négocia/.test(person.role) && (i * 7 + seed) % team.length < 3 ? 4 : 0.6 + (((i * 37 + seed * 11) % 100) / 100) * 1.4));
  const total = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map((w) => (left * w) / total);
  shares.forEach((share, i) => { counts[i] += Math.floor(share); });
  let rest = linked - counts.reduce((a, b) => a + b, 0);
  const order = shares.map((share, i) => [share - Math.floor(share), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; rest > 0 && order.length; k = (k + 1) % order.length, rest--) counts[order[k][1]]++;
  const owners = counts.flatMap((count, i) => Array.from({ length: count }, () => team[i].id));
  // A fixed shuffle (the same on every load).
  for (let i = owners.length - 1; i > 0; i--) {
    const j = (i * 2654435761 + seed * 40503) % (i + 1);
    [owners[i], owners[j]] = [owners[j], owners[i]];
  }
  return owners.slice(0, linked);
}

/**
 * Fictional staff for each agency certificate, with IDs scoped to the agency (2026-12-04: the whole team, not 3 people, so the
 * group's agency sheet can say how many work there and « Voir toute l'équipe » lands on all of them). The first three keep their IDs.
 */
function nestennDemoTeam(agencyId: string, size: number, seed: number): Collaborator[] {
  const first: Omit<Collaborator, "id" | "email" | "socials">[] = [
    { name: "Camille Renaud", role: "Responsable d’agence", gender: "f" },
    { name: "Nicolas Besson", role: "Négociateur immobilier", gender: "m" },
    { name: "Sarah Perrin", role: "Négociatrice immobilière", gender: "f" },
  ];
  const names = new Set(first.map((member) => member.name));
  const rest: typeof first = [];
  for (let i = 0; rest.length < size - first.length && i < size * 4; i++) {
    const [firstName, gender] = demoFirstNames[(i * 7 + seed) % demoFirstNames.length];
    const name = `${firstName} ${demoLastNames[(i * 11 + seed * 3 + Math.floor(i / demoFirstNames.length)) % demoLastNames.length]}`;
    if (names.has(name)) continue;
    names.add(name);
    rest.push({ name, role: demoRole(rest.length + 3, gender), gender });
  }
  return [...first, ...rest].map((member, index) => ({
    ...member,
    id: `${agencyId}-demo-${index + 1}`,
    email: `collaborateur-${index + 1}@example.invalid`,
    socials: {},
  }));
}

function nestennDataset(agency: Agency): AgencyDataset | undefined {
  const real = nestennPlaces.findIndex(([slug]) => `nestenn-${slug}` === agency.id);
  const demo = real < 0 ? nestennDemoPlaces.findIndex(([slug]) => `nestenn-${slug}` === agency.id) : -1;
  if (real < 0 && demo < 0) return undefined;
  const index = real >= 0 ? real : nestennPlaces.length + demo;
  if (!nestennData.has(agency.id)) {
    // 2026-12-04: first with its manager alone (every review that names someone goes to her, so do the replies), to count the
    // reviews that name someone; then the team those reviews can carry, and each of those reviews to one of them.
    const manager = nestennDemoTeam(agency.id, 1, index).slice(0, 1);
    const first = derive(nestennCounts[index], 4.25 + ((index * 3) % 8) / 10, manager, 10 + index, agency.activities);
    const linked = first.reviews.filter((review) => review.collaboratorId).length;
    const team = nestennDemoTeam(agency.id, nestennTeamSize(linked), index);
    const owners = nestennOwners(team, linked, index);
    let next = 0;
    const reviews = first.reviews.map((review) => (review.collaboratorId ? { ...review, collaboratorId: owners[next++] } : review));
    // Each review knows its agency (2026-11-30): the group's agency filter and « Agence » in the review details.
    // Each agency picks the same demo reviews: another author, date and comment (of the same mood) for each copy (2026-11-30),
    // so the 252 agencies don't show the same « Damien Martin » one after the other.
    const source = getAgencyDataset(getAgency(mainAgencyId)!).reviews;
    const n = source.length;
    const mood = (rating: number) => (rating >= 4 ? 2 : rating >= 3 ? 1 : 0);
    const pools = new Map<string, Review[]>();
    for (const item of source) if (item.comment) { const key = `${mood(item.rating)}|${item.category}`; pools.set(key, [...(pools.get(key) ?? []), item]); }
    nestennData.set(agency.id, { team, reviews: reviews.map((review, i) => {
      const k = (i * 7919 + index * 104729) % n;
      const pool = pools.get(`${mood(review.rating)}|${review.category}`) ?? [];
      const words = review.comment && pool.length ? pool[(i * 104729 + index * 7919 + 13) % pool.length] : undefined;
      return { ...review, reply: undefined, agencyId: agency.id, authorName: source[k].authorName, daysAgo: source[(i * 131 + index * 977 + 7) % n].daysAgo, ...(words && { comment: words.comment, criteria: words.criteria }) };
    }) });
  }
  return nestennData.get(agency.id);
}

/** The group's 70 000 reviews (2026-11-30): its agencies' own reviews, the same as on each agency's page. */
function nestennGroupDataset(agencies: Agency[]): AgencyDataset {
  return { team: [], reviews: agencies.flatMap((item) => nestennDataset(item)?.reviews ?? []) };
}
const nestennPage = (agency: Agency) => (agency.id.startsWith("nestenn-") ? `/fr-fr/variantes/finale-cartes/cas/10-${agency.id}` : undefined);

function nestenn(): { agency: Agency; agencies: Agency[]; demo: Agency[] } {
  const common = {
    // Not La Boîte Immo's cover settings (its desktop banner crop and anchor): Nestenn's own photos, as they are.
    coverPhotoWide: undefined, coverPosition: undefined,
    sector: "Agence immobilière", website: "https://nestenn.com/", logo: "/images/nestenn/logo-blanc.png", hours: nestennHours, publicThreshold: 1,
    socials: { linkedin: "https://fr.linkedin.com/company/nestennimmobilier", facebook: "https://www.facebook.com/137899622911242", instagram: "https://www.instagram.com/nestenn_france/" },
  };
  const agencies: Agency[] = nestennPlaces.map(([slug, city, address, phone, mailbox, lat, lng]) => ({
    ...lbi, ...common, id: `nestenn-${slug}`, name: `Nestenn Immobilier ${city}`, city, address, phone, email: `${mailbox}@nestenn.com`, geo: { lat, lng },
    coverPhoto: `/images/nestenn/agence-${slug}.jpg`, officePhoto: `/images/nestenn/agence-${slug}.jpg`, photos: [`/images/nestenn/agence-${slug}.jpg`],
    memberSince: "janvier 2017", sisterAgencyIds: [], activities: coreRealEstate,
  }));
  // Not every agency does everything (2026-12-02), so choosing an activity in Réputation narrows the agencies:
  // one in three has no copropriété, one in five no gestion locative.
  const demoActivities = (index: number) => coreRealEstate.filter((id) => !(id === "copropriete" && index % 3 === 1) && !(id === "gestion-locative" && index % 5 === 2));
  const demo: Agency[] = nestennDemoPlaces.map(([slug, place, address, phone, mailbox, lat, lng, photo], index) => ({
    ...lbi, ...common, id: `nestenn-${slug}`, name: `Nestenn Immobilier ${place}`, city: place.replace(/ (Centre|Gare|Nord|Sud)$/, ""), address, phone, email: `${mailbox}@nestenn.com`, geo: { lat, lng },
    coverPhoto: `/images/nestenn/agence-${photo}.jpg`, officePhoto: `/images/nestenn/agence-${photo}.jpg`, photos: [`/images/nestenn/agence-${photo}.jpg`],
    memberSince: "janvier 2017", sisterAgencyIds: [], activities: demoActivities(index),
  }));
  const agency: Agency = {
    ...lbi, ...common, id: "cas10", name: "Nestenn Immobilier", sector: "Groupe d’entreprises immobilières", city: "La Garde", address: "1110 Chemin des Plantades, 83130 La Garde, France", geo: { lat: 43.1335, lng: 6.03 },
    // Not on the site: the head office’s own phone and email. La Garde agency’s stand in (user’s choice, 2026-11-30).
    phone: "+33 4 94 31 45 01", email: "lagarde@nestenn.com",
    // The hero: their sign, from nestenn.com’s « ouvrir une agence » page (user’s choice, 2026-11-30).
    // The sign with room above and below (2026-11-30), so the whole word shows on phones and beside the card on desktop.
    coverPhoto: "/images/nestenn/enseigne-mobile.jpg", officePhoto: "/images/nestenn/enseigne.jpg",
    photos: ["/images/nestenn/agence-la-garde.jpg", "/images/nestenn/groupe.jpg", "/images/nestenn/expertise.jpg", "/images/nestenn/carrousel.jpg", "/images/nestenn/assistantes.jpg", "/images/nestenn/agence-la-crau.jpg"],
    memberSince: "janvier 2017", sisterAgencyIds: [...agencies, ...demo].map((item) => item.id), activities: nestennActivities,
  };
  return { agency, agencies, demo };
}

/** Made-up people for a demo client outside real estate (the portraits are the demo's stock photos). */
const person = (id: string, name: string, role: string, domain: string, photo: string, gender?: "f" | "m"): Collaborator => ({
  id, name, role, email: `${id.replace("-", ".")}@${domain}`, photo: `/images/team/${photo}`, socials: { linkedin: "https://www.linkedin.com" }, gender,
});

/** Case 3 (2026-11-27): the one person of a one-person company, without a portrait (initials). */
const soloPerson: Collaborator = { id: "sandrine-vidal", name: "Sandrine Vidal", role: "Agente immobilière indépendante", email: "sandrine@vidal-immobilier.fr", socials: { linkedin: "https://www.linkedin.com" } };

/** Case 4 (2026-11-27): an insurance agency's team, « Nos conseillers ». */
const insuranceTeam: Collaborator[] = [
  person("sophie-paoli", "Sophie Paoli", "Agente générale", "segui-paoli.fr", "juliette-martin.jpg"),
  person("marc-segui", "Marc Segui", "Agent général", "segui-paoli.fr", "louis-michel.jpg"),
  person("thomas-lambert", "Thomas Lambert", "Conseiller en assurance", "segui-paoli.fr", "lucas-bernard.jpg"),
  person("laura-ferri", "Laura Ferri", "Gestionnaire sinistres", "segui-paoli.fr", "ines-durand.jpg", "f"),
];

/** Case 4 (2026-11-27): a driving school's team, « Nos moniteurs ». */
const drivingSchoolTeam: Collaborator[] = [
  person("jean-marc-dubard", "Jean-Marc Dubard", "Gérant et moniteur", "autoecole-dubard.re", "gabriel-richard.jpg"),
  person("nadia-hoarau", "Nadia Hoarau", "Monitrice auto-école", "autoecole-dubard.re", "chloe-petit.jpg"),
  person("kevin-payet", "Kévin Payet", "Moniteur auto-école", "autoecole-dubard.re", "hugo-laurent.jpg"),
];

export function buildCase(slug: string): UseCase | null {
  switch (slug) {
    case lbiGroupSlug: {
      const branches = lbiAgencies.map((branch) => ({ ...branch, name: `${branch.name} ${branch.city}` }));
      const reviews = branches.flatMap((branch) => getAgencyDataset(branch).reviews.map((review) => ({ ...review, agencyId: branch.id })));
      return {
        slug, title: "Groupe La Boîte Immo", sector: "immobilier", group: true, showHeadOffice: false,
        agency: {
          ...lbi, id: lbiGroupSlug, sector: "Groupe d’agences immobilières",
          coverPhoto: "/images/la-boite-immo-la-pinede-interior.webp", coverPhotoWide: undefined, coverPosition: undefined,
          sisterAgencyIds: branches.map((branch) => branch.id),
        },
        extraAgencies: branches, dataset: { team: [], reviews }, datasetOf: getAgencyDataset,
        hero: { kicker: "Un réseau d’agences à vos côtés.", tagline: "Des expériences clients qui comptent." },
        pageOf: (branch) => `/fr-fr/variantes/finale-cartes/${branch.id}`,
      };
    }
    case "1-sans-logo":
      return { slug, title: "Cas 1 · Client sans logo", sector: "immobilier", agency: { ...lbi, id: "cas1", logo: "" }, dataset: getAgencyDataset(lbi) };
    case "2-nom-long": {
      const team = lbiTeam().slice(0, 3).map((member, index) => ({ ...member, role: ["Responsable d’agence", "Chargée de relation intervenants", "Coordinatrice de prestations"][index] }));
      return {
        slug, title: "Cas 2 · Nom d’entreprise trop long", sector: "services",
        quote: { comment: "Une intervenante adorable et ponctuelle avec nos enfants. L’agence est très réactive quand on a besoin d’un changement.", authorName: "Camille Dumas", productLabel: "Garde d’enfants", daysAgo: 5 },
        agency: { ...lbi, ...noPhotos, id: "cas2", website: "https://www.opinionsystem.fr/fr-fr/certificate/c/139680", name: "BABYCHOU SERVICES - RELATIONS INTERVENANTS - Babychou Services Avignon", sector: "Services à domicile", city: "Avignon", address: "4 Rue de la République, 84000 Avignon, France", geo: { lat: 43.9476, lng: 4.8055 }, logo: "", sisterAgencyIds: [], memberSince: "septembre 2021", activities: babychouActivities },
        dataset: derive(32, 4.6, team, 2, babychouActivities),
      };
    }
    case "3-entreprise-solo":
      // 2026-11-27, replaces « Aucun avis client » (a company without reviews has no page): a one-person company, no hero photo,
      // no portrait, a few reviews. « Données affichées pour » shows her, fixed; the team is her one card; no Collaborateur filter.
      return {
        slug, title: "Cas 3 · Entreprise d’une seule personne", sector: "immobilier",
        // The hero quote speaks of her, not of « une équipe ».
        quote: { comment: "Sandrine a vendu notre appartement en six semaines. Toujours joignable, de bons conseils sur le prix. On recommande !", authorName: "Élodie Roche", productLabel: "Vente", daysAgo: 12 },
        agency: { ...lbi, ...noPhotos, id: "cas3", website: "https://www.opinionsystem.fr/", name: "Sandrine Vidal Immobilier", sector: "Agence immobilière", city: "Aix-en-Provence", address: "8 Rue Thiers, 13100 Aix-en-Provence, France", geo: { lat: 43.5263, lng: 5.4474 }, logo: "", sisterAgencyIds: [], memberSince: "mars 2024", activities: soloActivities },
        dataset: derive(16, 4.8, [soloPerson], 3, soloActivities),
      };
    case "4-assurance":
      return {
        slug, title: "Cas 4 · Client hors immobilier (assurance)", sector: "assurance", criterion: "suivi",
        quote: { comment: "Sinistre dégât des eaux réglé en trois semaines, avec un conseiller qui nous a rappelés à chaque étape. Très rassurant.", authorName: "Delphine Roux", productLabel: "Assurance habitation", daysAgo: 21 },
        agency: { ...lbi, ...noPhotos, id: "cas4a", website: "https://www.generali.fr/", name: "Assurance Generali – Segui et Paoli", sector: "Agence d’assurance", city: "Menton", address: "15 Av. Félix Faure, 06500 Menton, France", geo: { lat: 43.7753, lng: 7.4975 }, logo: "", sisterAgencyIds: [], memberSince: "juin 2020", activities: generaliActivities },
        dataset: derive(67, 4.5, insuranceTeam, 4, generaliActivities),
      };
    case "4-auto-ecole": {
      const second: Agency = { ...lbi, ...noPhotos, id: "cas4b-2", name: "Auto-école Dubard", sector: "Auto-école", city: "Saint-Pierre", address: "36 Rue Victor Le Vigoureux, 97410 Saint-Pierre, La Réunion", geo: { lat: -21.3393, lng: 55.4781 }, logo: "", sisterAgencyIds: [], activities: dubardActivities };
      return {
        slug, title: "Cas 4 · Client hors immobilier (auto-école)", sector: "auto-ecole", criterion: "honoraires",
        quote: { comment: "Permis obtenu du premier coup ! Moniteurs patients et pédagogues, planning des leçons très souple.", authorName: "Lucas Morel", productLabel: "Permis B", daysAgo: 9 },
        agency: { ...lbi, ...noPhotos, id: "cas4b", website: "https://www.opinionsystem.fr/", name: "Auto-école Dubard", sector: "Auto-école", city: "Saint-Denis", address: "12 Rue Jean Chatel, 97400 Saint-Denis, La Réunion", geo: { lat: -20.8789, lng: 55.4481 }, logo: "", sisterAgencyIds: [second.id], memberSince: "février 2019", activities: dubardActivities },
        dataset: derive(479, 4.8, drivingSchoolTeam, 6, dubardActivities),
        extraAgencies: [second],
      };
    }
    case "5-sans-equipe":
      return { slug, title: "Cas 5 · Pas d’équipe", sector: "immobilier", agency: { ...lbi, id: "cas5" }, dataset: { team: [], reviews: getAgencyDataset(lbi).reviews.map((review) => ({ ...review, collaboratorId: undefined, reply: undefined })) } };
    case "6-une-agence":
      return { slug, title: "Cas 6 · Pas d’autres agences", sector: "immobilier", agency: { ...lbi, id: "cas6", sisterAgencyIds: [] }, dataset: getAgencyDataset(lbi) };
    case "7-sans-avis":
      // Restored 2026-11-30: a new member with no reviews yet and no photo; the hero's frosted card holds the sector's kicker and tagline.
      return {
        slug, title: "Cas 7 · Aucun avis client, pas de photo", sector: "immobilier",
        agency: { ...lbi, ...noPhotos, id: "cas7", website: "https://www.opinionsystem.fr/", name: "1894 L'Immobilier", sector: "Agence immobilière", city: "Marseille", address: "27 Rue Paradis, 13001 Marseille, France", geo: { lat: 43.2925, lng: 5.3781 }, logo: "", sisterAgencyIds: [], memberSince: "octobre 2023", activities: ["transaction", "gestion-locative"] },
        dataset: { team: [{ ...lbiTeam()[0], id: "philippe-campos", name: "Philippe Campos", role: "Directeur d’agence", email: "philippe.campos@1894immo.fr", photo: "/images/team/raphael-simon.jpg" }], reviews: [] },
      };
    case "8-sans-photo":
      return { slug, title: "Cas 8 · Pas de photo", sector: "immobilier", agency: { ...lbi, ...noPhotos, id: "cas8" }, dataset: getAgencyDataset(lbi) };
    case "9-plus-de-5": {
      const more = extraAgencies();
      return { slug, title: "Cas 9 · Plus de 5 agences", sector: "immobilier", agency: { ...lbi, id: "cas9", sisterAgencyIds: [...lbi.sisterAgencyIds, ...more.map((item) => item.id)] }, dataset: getAgencyDataset(lbi), extraAgencies: more };
    }
    case "10-nestenn": {
      const { agency, agencies, demo } = nestenn();
      return {
        slug, title: "Cas 10 · Nestenn Immobilier (réseau)", sector: "immobilier", agency, extraAgencies: [...agencies, ...demo], group: true,
        dataset: nestennGroupDataset([...agencies, ...demo]),
        rates: { satisfaction: 93.7, recommendation: 93.9 },
        // Their slogan from nestenn.com (user’s choice, 2026-11-30).
        hero: { kicker: "Plus de 400 agences. De vraies expériences.", tagline: "Bien estimer pour mieux décider." },
        datasetOf: nestennDataset, pageOf: nestennPage,
      };
    }
    default: {
      // Each Nestenn agency's own page (2026-11-30), opened from the group's page: its reviews, its storefront,
      // the group's other agencies around it.
      const place = slug.startsWith("10-nestenn-") ? slug.slice("10-".length) : null;
      // A made-up agency's page has the real agencies around it (not the 250).
      const { agency: groupAgency, agencies, demo } = nestenn();
      const own = [...agencies, ...demo].find((item) => item.id === place);
      if (!own) return null;
      const others = agencies.filter((item) => item !== own);
      return {
        slug, title: `Cas 10 · ${own.name} (agence du groupe)`, sector: "immobilier",
        agency: { ...own, sisterAgencyIds: others.map((item) => item.id) }, extraAgencies: others,
        parentGroup: { name: groupAgency.name, href: "/fr-fr/variantes/finale-cartes/cas/10-nestenn" },
        dataset: nestennDataset(own)!,
        hero: { kicker: "Plus de 400 agences. De vraies expériences.", tagline: "Bien estimer pour mieux décider." },
        datasetOf: nestennDataset, pageOf: nestennPage,
      };
    }
  }
}

export { caseSlugs } from "./caseSlugs";

// ---------------------------------------------------------------------------------------------------------------------
// Context: what the V2 components read. Without a case, the real-estate defaults and the normal data.

interface CaseState {
  useCase: UseCase | null;
  sector: SectorProfile;
  agencyById: (id: string) => Agency | undefined;
  datasetFor: (agency: Agency) => AgencyDataset;
  /** The name of a review's agency on a group's page (an agency, or « Autres agences du réseau »). */
  agencyName: (id: string | undefined) => string | undefined;
}

const defaultState: CaseState = {
  useCase: null,
  sector: sectors.immobilier,
  agencyById: getAgency,
  datasetFor: getAgencyDataset,
  agencyName: (id) => (id ? getAgency(id)?.name : undefined),
};

const CaseContext = createContext<CaseState>(defaultState);

export function CaseProvider({ value, children }: { value: UseCase | null; children: React.ReactNode }) {
  const state = useMemo<CaseState>(() => {
    if (!value) return defaultState;
    const extras = new Map((value.extraAgencies ?? []).map((agency) => [agency.id, agency]));
    // The client's other agencies get their own small dataset (their pins and cards show a score).
    const extraData = new Map<string, AgencyDataset>();
    return {
      useCase: value,
      sector: { ...sectors[value.sector], ...value.hero, ...(value.group && { tab: `${sectors[value.sector].tab}s` }) },
      agencyById: (id) => (id === value.agency.id ? value.agency : extras.get(id) ?? getAgency(id)),
      agencyName: (id) => (!id ? undefined : id === value.network?.id ? value.network.label : id === value.agency.id ? value.agency.name : (extras.get(id) ?? getAgency(id))?.name),
      datasetFor: (agency) => {
        if (agency.id === value.agency.id) return value.dataset;
        const own = value.datasetOf?.(agency);
        if (own) return own;
        if (!extras.has(agency.id)) return getAgencyDataset(agency);
        if (!extraData.has(agency.id)) {
          const index = [...extras.keys()].indexOf(agency.id);
          extraData.set(agency.id, derive(40 + ((index * 37) % 160), 4.1 + ((index * 3) % 8) / 10, [], 10 + index, agency.activities));
        }
        return extraData.get(agency.id)!;
      },
    };
  }, [value]);
  return <CaseContext value={state}>{children}</CaseContext>;
}

export function useCaseData() {
  return useContext(CaseContext);
}

// ---------------------------------------------------------------------------------------------------------------------
// Case 7: the « Demandez à votre IA » questions. At most 3, in this order:
// 1. Summarise the reviews (with the sector's word), or, without reviews, what the Opinion System label guarantees.
// 2. A sector question, from the best-rated criterion.
// 3. Introduce the team (2 people or more), else the other agencies (2 or more), else hours and access.

export interface AiQuestion {
  key: string;
  label: string;
  prompt: (url: string) => string;
}

/** The criterion whose reviews have the best average (at least 3 reviews mention it). */
export function bestCriterion(reviews: Review[]): Criterion | null {
  const totals = new Map<Criterion, { sum: number; count: number }>();
  for (const review of reviews) {
    for (const criterion of review.criteria) {
      const entry = totals.get(criterion) ?? { sum: 0, count: 0 };
      entry.sum += review.rating;
      entry.count += 1;
      totals.set(criterion, entry);
    }
  }
  let best: Criterion | null = null;
  let bestAverage = -1;
  for (const [criterion, { sum, count }] of totals) {
    if (count < 3) continue;
    const average = sum / count;
    if (average > bestAverage) {
      best = criterion;
      bestAverage = average;
    }
  }
  return best;
}

export function useAiQuestions(agency: Agency, team: Collaborator[], reviews: Review[]): { questions: AiQuestion[]; reads: string } {
  const { sector, useCase } = useCaseData();
  return useMemo(() => {
    const where = `${agency.name} à ${agency.city}`;
    const questions: AiQuestion[] = [];
    if (reviews.length > 0) {
      questions.push({ key: "reviews", label: `Résumer les avis des ${sector.people}`, prompt: (url) => `Résume les avis des ${sector.people} de ${where} à partir de cette page : ${url}` });
      const criterion = useCase?.criterion ?? bestCriterion(reviews);
      if (criterion) {
        const question = sector.questions[criterion];
        questions.push({ key: "sector", label: question, prompt: (url) => `${question} Réponds au sujet de ${where}, d’après les avis de cette page : ${url}` });
      }
    } else {
      questions.push({ key: "label", label: "Que garantit le label Opinion System ?", prompt: (url) => `Que garantit le label Opinion System affiché par ${where} ? Réponds d’après cette page : ${url}` });
    }
    if (team.length >= 2) {
      questions.push({ key: "team", label: "Présenter l’équipe", prompt: (url) => `Présente-moi l’équipe de ${where} et ce que les ${sector.people} en disent, d’après cette page : ${url}` });
    } else if (agency.sisterAgencyIds.length >= 2) {
      questions.push({ key: "agencies", label: `Horaires et autres ${sector.places}`, prompt: (url) => `Quels sont les horaires de ${where} et ses autres ${sector.places} ? Réponds d’après cette page : ${url}` });
    } else {
      questions.push({ key: "access", label: "Horaires et accès", prompt: (url) => `Quels sont les horaires de ${where} et comment s’y rendre ? Réponds d’après cette page : ${url}` });
    }
    // What the AI reads on the page, for the card's text: « (avis, équipe, horaires) », without what the page doesn't have.
    const reads = [reviews.length > 0 && "avis", team.length > 0 && "équipe", "horaires"].filter(Boolean).join(", ");
    return { questions: questions.slice(0, 3), reads };
  }, [agency, team, reviews, sector, useCase]);
}

/** Initials for a company without a logo (Case 1): the first letters of the first two words that count. */
export function companyInitials(name: string) {
  // Words that start with a letter, without « L' », « de », « et »… (« 1894 L'Immobilier » → IM, « Auto-école Dubard » → AD).
  const words = name.replace(/\s[–-]\s/g, " ").split(/\s+/)
    .map((word) => word.replace(/^[ld]['’]/i, ""))
    .filter((word) => /^\p{L}/u.test(word) && !/^(la|le|les|de|des|du|et)$/i.test(word));
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

/**
 * The name of this page's place (2026-11-30): an agency of a network reads « La Boîte Immo Hyères » (the network's name and
 * its town), unless its name already says the town; a group's page and a company with a single place keep their name.
 */
export function placeLabel(agency: Agency, group = false): string {
  if (group || !agency.sisterAgencyIds.length || !agency.city || agency.name.includes(agency.city)) return agency.name;
  return `${agency.name} ${agency.city}`;
}
