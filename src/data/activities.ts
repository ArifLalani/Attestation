import type { Agency, Product, Review } from "./types";

/**
 * Activités professionnelles (2026-11-27). Each company has its own list of activities, taken from its sector's catalogue.
 * Each activity has its own categories (the old « Produit » chips) and its own questionnaire: the questions a customer
 * answers depend on the activity.
 */
export interface Category {
  id: string;
  label: string;
}

export interface Activity {
  id: string;
  label: string;
  categories: Category[];
  /** The questionnaire's criteria, scored out of 10 in Détails. Real estate keeps one questionnaire per category (content.ts). */
  questions?: string[];
}

const category = (id: string, label: string): Category => ({ id, label });

/** Real estate: the categories are the demo data's products, so the comments still match. */
const realEstate: Activity[] = [
  { id: "transaction", label: "Transaction immobilière", categories: [category("vente", "Vente"), category("achat", "Achat"), category("estimation", "Estimation")] },
  { id: "gestion-locative", label: "Gestion locative", categories: [category("location", "Location"), category("gestion_locative", "Gestion locative")] },
  { id: "copropriete", label: "Gestion de copropriété", categories: [category("syndic", "Syndic")] },
];

/**
 * More real-estate activities (2026-11-30, Nestenn): a company has them only when its list names them, so the demo
 * agencies without a list keep the three above.
 */
const realEstateQuestions = (third: string, fourth: string) => ["Prise en charge générale", "Compétence du conseiller", third, fourth, "Disponibilité du conseiller"];

const realEstateMore: Activity[] = [
  { id: "immobilier-luxe", label: "Immobilier de prestige", questions: realEstateQuestions("Discrétion", "Qualité de la présentation du bien"), categories: [category("luxe-vente", "Vente de prestige"), category("luxe-achat", "Achat de prestige")] },
  { id: "immobilier-entreprise", label: "Immobilier d’entreprise", questions: realEstateQuestions("Compréhension de l’activité", "Négociation du bail"), categories: [category("local-commercial", "Local commercial"), category("bureaux", "Bureaux"), category("fonds-de-commerce", "Fonds de commerce")] },
  { id: "viager", label: "Viager", questions: realEstateQuestions("Clarté des explications", "Accompagnement juridique"), categories: [category("viager-occupe", "Viager occupé"), category("viager-libre", "Viager libre")] },
  { id: "conciergerie", label: "Conciergerie", questions: realEstateQuestions("Organisation du déménagement", "Qualité des partenaires"), categories: [category("demenagement", "Déménagement"), category("services-installation", "Services à l’installation")] },
];

const insuranceQuestions = (third: string, fourth: string) => ["Prise en charge générale", "Clarté des garanties", third, fourth, "Disponibilité du conseiller"];

const insurance: Activity[] = [
  { id: "assurance-auto", label: "Assurance auto", questions: insuranceQuestions("Adéquation du tarif", "Rapidité de la souscription"), categories: [category("auto-tous-risques", "Tous risques"), category("auto-tiers", "Au tiers"), category("auto-deux-roues", "Deux-roues")] },
  { id: "assurance-habitation", label: "Assurance habitation", questions: insuranceQuestions("Adéquation du tarif", "Compréhension du besoin"), categories: [category("habitation-proprietaire", "Propriétaire"), category("habitation-locataire", "Locataire"), category("habitation-secondaire", "Résidence secondaire")] },
  { id: "sante-prevoyance", label: "Santé et prévoyance", questions: insuranceQuestions("Pertinence des conseils", "Suivi des remboursements"), categories: [category("complementaire-sante", "Complémentaire santé"), category("prevoyance", "Prévoyance"), category("obseques", "Obsèques")] },
  { id: "assurance-emprunteur", label: "Assurance emprunteur", questions: insuranceQuestions("Économies réalisées", "Accompagnement auprès de la banque"), categories: [category("emprunteur-pret", "Nouveau prêt"), category("emprunteur-changement", "Changement d’assurance")] },
  { id: "assurance-pro", label: "Assurance professionnelle", questions: insuranceQuestions("Compréhension de l’activité", "Adéquation du tarif"), categories: [category("rc-pro", "Responsabilité civile pro"), category("multirisque-pro", "Multirisque professionnelle")] },
  { id: "sinistre", label: "Gestion de sinistre", questions: ["Prise en charge générale", "Rapidité d’indemnisation", "Suivi du dossier", "Clarté des explications", "Disponibilité du conseiller"], categories: [category("sinistre-degat-des-eaux", "Dégât des eaux"), category("sinistre-auto", "Accident auto"), category("sinistre-vol", "Vol et cambriolage")] },
];

const drivingQuestions = (third: string) => ["Prise en charge générale", "Pédagogie des moniteurs", third, "Souplesse du planning", "Rapport prix/prestation"];

const drivingSchool: Activity[] = [
  { id: "permis-b", label: "Permis B", questions: drivingQuestions("Préparation à l’examen"), categories: [category("permis-b-manuelle", "Boîte manuelle"), category("permis-b-auto", "Boîte automatique"), category("permis-b-accelere", "Permis accéléré")] },
  { id: "conduite-accompagnee", label: "Conduite accompagnée", questions: drivingQuestions("Accompagnement des parents"), categories: [category("aac", "Dès 15 ans (AAC)"), category("supervisee", "Conduite supervisée")] },
  { id: "permis-moto", label: "Permis moto", questions: drivingQuestions("Sécurité sur le plateau"), categories: [category("moto-a2", "Permis A2"), category("moto-passerelle", "Passerelle A")] },
  { id: "code", label: "Code de la route", questions: drivingQuestions("Qualité des supports"), categories: [category("code-agence", "Code en agence"), category("code-en-ligne", "Code en ligne")] },
  { id: "stage-points", label: "Stage de récupération de points", questions: drivingQuestions("Clarté des explications"), categories: [category("stage-volontaire", "Stage volontaire"), category("stage-obligatoire", "Stage obligatoire")] },
];

const homeServicesQuestions = (third: string) => ["Prise en charge générale", "Qualité de l’intervenant", third, "Réactivité de l’agence", "Rapport prix/prestation"];

const homeServices: Activity[] = [
  { id: "garde-enfants", label: "Garde d’enfants", questions: homeServicesQuestions("Ponctualité"), categories: [category("garde-reguliere", "Garde régulière"), category("garde-occasionnelle", "Garde occasionnelle"), category("garde-partagee", "Garde partagée")] },
  { id: "sortie-ecole", label: "Sortie d’école", questions: homeServicesQuestions("Ponctualité"), categories: [category("sortie-ecole", "Sortie d’école"), category("sortie-creche", "Sortie de crèche")] },
  { id: "aide-devoirs", label: "Aide aux devoirs", questions: homeServicesQuestions("Progrès de l’enfant"), categories: [category("devoirs-primaire", "Primaire"), category("devoirs-college", "Collège")] },
  { id: "menage", label: "Ménage", questions: homeServicesQuestions("Qualité du ménage"), categories: [category("menage-regulier", "Ménage régulier"), category("repassage", "Repassage")] },
];

export type ActivitySector = "immobilier" | "assurance" | "auto-ecole" | "services";

/** Every activity a company of the sector can offer. */
export const activityCatalogue: Record<ActivitySector, Activity[]> = {
  immobilier: [...realEstate, ...realEstateMore],
  assurance: insurance,
  "auto-ecole": drivingSchool,
  services: homeServices,
};

const allActivities = Object.values(activityCatalogue).flat();
const activityById = new Map(allActivities.map((activity) => [activity.id, activity]));
const categoryById = new Map(allActivities.flatMap((activity) => activity.categories.map((item) => [item.id, item] as const)));

/** The activities a company offers, in its own order. A company without a list (the real-estate demo agencies) does all of real estate. */
export function companyActivities(agency: Agency): Activity[] {
  if (!agency.activities?.length) return realEstate;
  return agency.activities.map((id) => activityById.get(id)).filter((activity): activity is Activity => Boolean(activity));
}

export const activityLabel = (id: string) => activityById.get(id)?.label ?? id;
export const categoryLabel = (id: string) => categoryById.get(id)?.label ?? id;

/** The real-estate activity of a demo product. */
export const realEstateActivityOf = (product: Product) => realEstate.find((activity) => activity.categories.some((item) => item.id === product))!.id;

/**
 * The activities, then each one's categories, that have at least one review (2026-11-27: a chip that shows 0 avis is a dead end).
 * Counts are given so the chips can be ordered or labelled.
 */
export function activitiesWithReviews(agency: Agency, reviews: Review[]): (Activity & { count: number; categories: (Category & { count: number })[] })[] {
  const byActivity = new Map<string, number>();
  const byCategory = new Map<string, number>();
  for (const review of reviews) {
    byActivity.set(review.activity, (byActivity.get(review.activity) ?? 0) + 1);
    byCategory.set(review.category, (byCategory.get(review.category) ?? 0) + 1);
  }
  return companyActivities(agency)
    .filter((activity) => byActivity.get(activity.id))
    .map((activity) => ({
      ...activity,
      count: byActivity.get(activity.id)!,
      categories: activity.categories.filter((item) => byCategory.get(item.id)).map((item) => ({ ...item, count: byCategory.get(item.id)! })),
    }));
}

/**
 * Gives a real-estate demo review another company's activity and category (Cases 2 and 4), with that activity's questionnaire.
 * Deterministic: the same review always lands in the same place. The first activities get more reviews than the last ones.
 */
export function assignActivity<T extends Review>(review: T, activities: Activity[], index: number): T {
  if (!activities.length) return review;
  const weights = activities.map((_, i) => activities.length - i + 1);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const hash = (seed: number) => {
    let value = (index + 1) * 2654435761 + seed * 40503;
    value = Math.imul(value ^ (value >>> 15), 2246822507);
    value = Math.imul(value ^ (value >>> 13), 3266489909);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  };
  let pick = hash(1) * total;
  let activity = activities[activities.length - 1];
  for (let i = 0; i < activities.length; i++) {
    pick -= weights[i];
    if (pick < 0) { activity = activities[i]; break; }
  }
  const chosen = activity.categories[Math.floor(hash(2) * activity.categories.length)];
  const survey = review.survey && activity.questions
    ? { ...review.survey, scores: activity.questions.map((label, i) => ({ label, score: review.survey!.scores[i % review.survey!.scores.length].score })) }
    : review.survey;
  return { ...review, activity: activity.id, category: chosen.id, survey };
}
