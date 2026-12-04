export type ReviewStatus = "controle" | "non_controle";

/** Where a review comes from. Drives the badge, the source icon and which details exist. */
export type ReviewSource = "os_certified" | "os_simple" | "import_iso" | "import_other";

/** Platform of an imported review that isn't ISO-approved (source "import_other"). */
/** Non-ISO platforms (Google, Facebook, Pages Jaunes) and ISO 20488 certified ones (Avis Vérifiés, Immodvisor: demo names). */
export type ImportPlatform = "google" | "facebook" | "pagesjaunes" | "avisverifies" | "immodvisor";

export type Product =
  | "vente"
  | "achat"
  | "location"
  | "gestion_locative"
  | "syndic"
  | "estimation";

export type Criterion =
  | "accueil"
  | "conseil"
  | "competence"
  | "reactivite"
  | "suivi"
  | "transparence"
  | "honoraires";

export interface CriterionScore {
  label: string;
  /** Out of 10. */
  score: number;
}

/** Only reviews collected through an Opinion System survey have this. */
export interface SurveyDetails {
  questionnaire: "controle" | "simple";
  /** Percent, 0–100. */
  recommendation: number;
  satisfaction: number;
  scores: CriterionScore[];
}

export interface Review {
  id: string;
  status: ReviewStatus;
  source: ReviewSource;
  /** 0–5, one decimal. */
  rating: number;
  /** Days before "now". 0 = today. Relative so the demo never looks stale. */
  daysAgo: number;
  authorName: string;
  comment?: string;
  product: Product;
  /** The company’s activité professionnelle this review is about (an id of src/data/activities.ts). */
  activity: string;
  /** The category of that activity (the old « Produit »). */
  category: string;
  criteria: Criterion[];
  /** Staff member who sent the survey. Opinion System sources only. */
  collaboratorId?: string;
  /** A group's page (Case 10): the agency of the group the review is about. */
  agencyId?: string;
  usefulCount: number;
  reviewNumber: string;
  /** Non-ISO imports only. */
  platform?: ImportPlatform;
  survey?: SurveyDetails;
  /** Public reply from the agency (written in the members area, a later phase). */
  reply?: ReviewReply;
}

export interface ReviewReply {
  collaboratorId: string;
  /** Days after the review. */
  daysAfter: number;
  text: string;
}

export interface Collaborator {
  id: string;
  name: string;
  role: string;
  email: string;
  /** Missing = initials avatar. */
  photo?: string;
  socials: { instagram?: string; facebook?: string; linkedin?: string };
  /** Civility, for the wording (« Profil de la collaboratrice »). Missing: guessed from the job title, else masculine. */
  gender?: "f" | "m";
}

/** Opening intervals per weekday, Monday first. Times are "HH:MM", Europe/Paris. */
export type WeekHours = [string, string][][];

export interface Agency {
  id: string;
  name: string;
  sector: string;
  address: string;
  city: string;
  geo: { lat: number; lng: number };
  phone: string;
  email: string;
  website: string;
  whatsapp?: string;
  /** Company pages, listed under "Réseaux sociaux" in Contacter. */
  socials: { linkedin?: string; facebook?: string; instagram?: string; x?: string };
  hours: WeekHours;
  coverPhoto: string;
  /** A taller crop for phones (Case 10), when the cover cut to the phone’s shape loses what matters (a sign’s words). */
  coverPhotoMobile?: string;
  /** A band-shaped crop (1920 × 460) for the Version Hero's desktop banner, so the wide band shows the whole subject. */
  coverPhotoWide?: string;
  /** Where the cover is anchored when a wide band crops it (CSS object-position), e.g. "center 12%" to keep a roof in view. */
  coverPosition?: string;
  /** The agency's office or team (free Pexels image): the thumbnail in the list of agencies. */
  officePhoto: string;
  /** Demo stand-ins for the agency’s Google Maps photos (free Pexels images). */
  photos: string[];
  logo: string;
  /** Month the agency started collecting verified reviews, e.g. "mars 2022". */
  memberSince: string;
  /** Minimum reviews before a score (agency or staff) is shown publicly. */
  publicThreshold: number;
  sisterAgencyIds: string[];
  /** Its activités professionnelles (ids of src/data/activities.ts). Missing = every real-estate activity. */
  activities?: string[];
}
