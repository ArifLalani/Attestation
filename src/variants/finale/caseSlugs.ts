/** The use cases' URLs (/fr-fr/variantes/finale-cartes/cas/<slug>). Kept apart from cases.tsx (client code) so the route can list them. */
export const caseSlugs = ["1-sans-logo", "2-nom-long", "3-entreprise-solo", "4-assurance", "4-auto-ecole", "5-sans-equipe", "6-une-agence", "7-sans-avis", "8-sans-photo", "9-plus-de-5", "10-nestenn",
  // Each Nestenn agency's own page (2026-11-30).
  "10-nestenn-la-garde", "10-nestenn-la-crau", "10-nestenn-le-pradet", "10-nestenn-la-seyne-sur-mer", "10-nestenn-la-londe-les-maures",
  "10-nestenn-toulon", "10-nestenn-toulon-le-mourillon", "10-nestenn-six-fours-les-plages", "10-nestenn-hyeres", "10-nestenn-carqueiranne", "10-nestenn-bandol",
  "groupe-la-boite-immo"] as const;

/** A case's page: a listed slug, or one of the demo network's made-up agencies (2026-11-30), drawn on demand. */
export const isCaseSlug = (slug: string) => (caseSlugs as readonly string[]).includes(slug) || /^10-nestenn-demo-[a-z0-9-]+$/.test(slug);
