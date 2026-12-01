import type { Agency, Criterion, Review, ReviewStatus } from "@/data/types";
import { activitiesWithReviews, activityLabel, categoryLabel } from "@/data/activities";
import { bucketOf, type StarBucket } from "./scoring";

export type Period = "today" | "week" | "month" | "year";

/** Review list filters, shared by the Avis section and the Réputation star rows. */
export interface ReviewFilters {
  type?: ReviewStatus;
  source?: "opinion_system" | "imported";
  /** Filter panel: that bucket and above (">4★"). Réputation star rows: exactly that bucket. */
  note?: { stars: StarBucket; exact: boolean };
  period?: Period;
  /** Activités professionnelles (ids): a review of any of them. */
  activities?: string[];
  /** Categories of those activities (the old « Produit »; ids, e.g. "vente" or "auto-tiers"). */
  products: string[];
  criteria: Criterion[];
  collaboratorId?: string;
  /** A group's page (Case 10, 2026-11-30): the reviews of one of its agencies. */
  agencyId?: string;
  /** Search box: words looked for in the comment, the author, the reply, the product and the criteria. */
  query?: string;
}

export const emptyFilters: ReviewFilters = { activities: [], products: [], criteria: [] };

/** Keep only activity and category filters backed by the newly selected collaborator's reviews. */
export function withCollaborator(filters: ReviewFilters, collaboratorId: string | undefined, agency: Agency, reviews: Review[]): ReviewFilters {
  const next = { ...filters, collaboratorId };
  if (!collaboratorId || (!filters.activities?.length && !filters.products.length)) return next;

  const offered = activitiesWithReviews(agency, reviews.filter((review) => review.collaboratorId === collaboratorId));
  const activities = filters.activities?.filter((id) => offered.some((activity) => activity.id === id));
  const categories = offered
    .filter((activity) => !activities?.length || activities.includes(activity.id))
    .flatMap((activity) => activity.categories.map((category) => category.id));
  return { ...next, activities, products: filters.products.filter((id) => categories.includes(id)) };
}

const periodDays: Record<Period, number> = { today: 1, week: 7, month: 30, year: 365 };

/** Lower case, no accents, single spaces: "Réactivité" and "reactivite" match. */
export const normalizeSearch = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[_s]+/g, " ").trim();

/** Words of 6 letters or more lose their last letter, so "réactif" also finds "réactive" and "réactivité". */
const stem = (word: string) => (word.length >= 6 ? word.slice(0, -1) : word);

/** Every word of the query must appear somewhere in the review. */
export function matchesQuery(review: Review, query: string | undefined): boolean {
  const words = normalizeSearch(query ?? "").split(" ").filter(Boolean).map(stem);
  if (!words.length) return true;
  const haystack = normalizeSearch([review.comment, review.authorName, review.reply?.text, categoryLabel(review.category), activityLabel(review.activity), ...review.criteria].filter(Boolean).join(" "));
  return words.every((word) => haystack.includes(word));
}

export function matchesFilters(review: Review, filters: ReviewFilters): boolean {
  if (filters.type && review.status !== filters.type) return false;
  if (filters.source) {
    const fromOs = review.source === "os_certified" || review.source === "os_simple";
    if ((filters.source === "opinion_system") !== fromOs) return false;
  }
  if (filters.note) {
    const bucket = bucketOf(review.rating);
    if (filters.note.exact ? bucket !== filters.note.stars : bucket < filters.note.stars) return false;
  }
  if (filters.period && review.daysAgo >= periodDays[filters.period]) return false;
  if (filters.activities?.length && !filters.activities.includes(review.activity)) return false;
  if (filters.products.length && !filters.products.includes(review.category)) return false;
  if (filters.criteria.length && !review.criteria.some((criterion) => filters.criteria.includes(criterion))) return false;
  if (filters.collaboratorId && review.collaboratorId !== filters.collaboratorId) return false;
  if (filters.agencyId && review.agencyId !== filters.agencyId) return false;
  return matchesQuery(review, filters.query);
}

export const applyFilters = (reviews: Review[], filters: ReviewFilters) => reviews.filter((review) => matchesFilters(review, filters));

/** One per chip: each single-choice group counts 1, each product or criterion counts 1. The search box is not a chip. */
export function countActiveFilters(filters: ReviewFilters): number {
  return (
    [filters.type, filters.source, filters.note, filters.period, filters.collaboratorId, filters.agencyId].filter(Boolean).length +
    (filters.activities?.length ?? 0) +
    filters.products.length +
    filters.criteria.length
  );
}

export function sameFilters(a: ReviewFilters, b: ReviewFilters) {
  const key = (f: ReviewFilters) =>
    JSON.stringify({ ...f, activities: [...(f.activities ?? [])].sort(), products: [...f.products].sort(), criteria: [...f.criteria].sort() });
  return key(a) === key(b);
}

export type ReviewSort = "recent" | "oldest" | "best" | "worst" | "useful" | "verified";

export function sortReviews(reviews: Review[], sort: ReviewSort): Review[] {
  const byRecent = (a: Review, b: Review) => a.daysAgo - b.daysAgo || a.id.localeCompare(b.id);
  const sorted = [...reviews];
  switch (sort) {
    case "recent":
      return sorted.sort(byRecent);
    case "oldest":
      return sorted.sort((a, b) => -byRecent(a, b));
    case "best":
      return sorted.sort((a, b) => b.rating - a.rating || byRecent(a, b));
    case "worst":
      return sorted.sort((a, b) => a.rating - b.rating || byRecent(a, b));
    case "useful":
      return sorted.sort((a, b) => b.usefulCount - a.usefulCount || byRecent(a, b));
    case "verified":
      return sorted.sort((a, b) => Number(b.status === "controle") - Number(a.status === "controle") || byRecent(a, b));
  }
}
