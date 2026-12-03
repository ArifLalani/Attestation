"use client";

import Box from "@mui/material/Box";
import { useTranslations } from "next-intl";
import { useCertificate } from "@/components/certificate/CertificateContext";
import { ActiveChip, StarLabel } from "@/variants/finale-blanc/components/ui/FilterChip";
import { FigmaIcon } from "@/variants/finale-blanc/components/ui/FigmaIcon";
import { StaffAvatar } from "@/variants/finale-blanc/components/ui/StaffAvatar";
import { useMemo } from "react";
import { activitiesWithReviews, activityLabel, categoryLabel } from "@/data/activities";
import type { ReviewFilters } from "@/lib/reviewFilters";
import { useCaseData } from "@/variants/finale-blanc/cases";
import { AgencyAvatar } from "@/variants/finale-blanc/components/certificate/AgencyChooser";

/**
 * The quick chips under the search (layout from option E): the company’s four categories with the most reviews
 * (2026-11-27: categories follow the company’s activités professionnelles, so the list is no longer fixed).
 */
export function useQuickCategories(): string[] {
  const { agency, reviews } = useCertificate();
  return useMemo(
    () => activitiesWithReviews(agency, reviews).flatMap((activity) => activity.categories).sort((a, b) => b.count - a.count).slice(0, 4).map((item) => item.id),
    [agency, reviews],
  );
}

/**
 * One removable chip per active filter, under the toolbar (Figma "Chips").
 * `hideQuick`: leave out the filters the quick chips already show (Contrôlés, Cette année, the four projects).
 * The Avis card shows them all: a suggested filter, once chosen, leaves the suggestions and appears here.
 */
export function ActiveFilterChips({ hideQuick = false, singleLine = false }: { hideQuick?: boolean; /** One line that never wraps (its parent scrolls it sideways). */ singleLine?: boolean } = {}) {
  const t = useTranslations("Filters");
  const tr = useTranslations("Reviews");
  const tv = useTranslations("VarianteFinale.filters");
  const tc = useTranslations("Criteria");
  const { filters, setFilters, team } = useCertificate();
  const quickCategories = useQuickCategories();
  const { agencyById, agencyName } = useCaseData();

  const update = (patch: Partial<ReviewFilters>) => setFilters({ ...filters, ...patch });
  const chips: { key: string; label: React.ReactNode; text: string; remove: () => void; avatar?: React.ReactNode; open?: () => void; openLabel?: string }[] = [];

  if (filters.type && !(hideQuick && filters.type === "controle")) {
    const text = tv(filters.type === "controle" ? "typeControle" : "typeNonControle");
    // The same rosette as everywhere else: sealed for Contrôlés, empty for Non contrôlés.
    const avatar = <FigmaIcon name={filters.type === "controle" ? "rv-controle" : "rv-non-controle"} size={18} />;
    chips.push({ key: "type", label: text, text, avatar, remove: () => update({ type: undefined }) });
  }
  if (filters.source) {
    const text = t(filters.source === "opinion_system" ? "sourceOs" : "sourceImported");
    chips.push({ key: "source", label: text, text, remove: () => update({ source: undefined }) });
  }
  if (filters.note) {
    const { stars, exact } = filters.note;
    const prefix = exact || stars === 5 ? `${stars}` : `${stars}+`;
    chips.push({ key: "note", label: <StarLabel prefix={prefix} />, text: `${prefix}★`, remove: () => update({ note: undefined }) });
  }
  if (filters.period && !(hideQuick && filters.period === "year")) {
    const text = t(`periods.${filters.period}`);
    chips.push({ key: "period", label: text, text, remove: () => update({ period: undefined }) });
  }
  for (const activity of filters.activities ?? []) {
    const text = activityLabel(activity);
    chips.push({ key: `a-${activity}`, label: text, text, remove: () => update({ activities: (filters.activities ?? []).filter((a) => a !== activity) }) });
  }
  for (const product of filters.products.filter((item) => !hideQuick || !quickCategories.includes(item))) {
    const text = categoryLabel(product);
    chips.push({ key: `p-${product}`, label: text, text, remove: () => update({ products: filters.products.filter((p) => p !== product) }) });
  }
  for (const criterion of filters.criteria) {
    const text = tc(criterion);
    chips.push({ key: `c-${criterion}`, label: text, text, remove: () => update({ criteria: filters.criteria.filter((c) => c !== criterion) }) });
  }
  const person = team.find((member) => member.id === filters.collaboratorId);
  if (person) {
    chips.push({
      key: "collaborator",
      label: person.name,
      text: person.name,
      avatar: <StaffAvatar person={person} size={24} />,
      remove: () => update({ collaboratorId: undefined }),
      // Tapping the name opens their profile (2026-11-30); the × removes the filter.
      open: () => window.dispatchEvent(new CustomEvent("open-collaborator", { detail: { id: person.id }, cancelable: true })),
      openLabel: `Voir le profil de ${person.name}`,
    });
  }

  // A group's agency (Case 10, 2026-11-30): its name, with its storefront.
  if (filters.agencyId) {
    const name = agencyName(filters.agencyId) ?? filters.agencyId;
    const place = agencyById(filters.agencyId);
    chips.push({ key: "agency", label: name, text: name, avatar: <AgencyAvatar agency={place} network={!place} size={24} />, remove: () => update({ agencyId: undefined }), open: place ? () => window.dispatchEvent(new CustomEvent("open-agency", { detail: { id: place.id }, cancelable: true })) : undefined, openLabel: `Voir ${name}` });
  }

  if (!chips.length) return null;
  return (
    <Box sx={{ display: "flex", flexWrap: singleLine ? "nowrap" : "wrap", gap: singleLine ? 1 : "10px", "& > *": singleLine ? { flexShrink: 0 } : {} }}>
      {chips.map((chip) => (
        <ActiveChip key={chip.key} label={chip.label} avatar={chip.avatar} onRemove={chip.remove} removeLabel={tr("removeFilter", { label: chip.text })} onOpen={chip.open} openLabel={chip.openLabel} />
      ))}
    </Box>
  );
}
