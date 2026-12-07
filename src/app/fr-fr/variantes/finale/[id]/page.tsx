import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { agencies, getAgency } from "@/data/agencies";
import { CertificatePage } from "@/variants/finale-blanc/components/certificate/CertificatePage";

// 2026-12-07: served at /variantes/finale (the link sent to everyone opens the Version Hero); the Version Cartes moved to /variantes/finale-cartes.
// Version blanche (2026-12-03): an exploration copy of the version finale. A white page without cards, the sections set apart by
// spacing and a thin line, the storefront photo across the top. Press 3 to switch between the two versions.
export const instant = false;

export function generateStaticParams() {
  return agencies.map((agency) => ({ id: agency.id }));
}

export async function generateMetadata({ params }: PageProps<"/fr-fr/variantes/finale/[id]">): Promise<Metadata> {
  const { id } = await params;
  const agency = getAgency(id);
  return agency ? { title: `${agency.name} ${agency.city} — Avis contrôlés | Opinion System (version blanche)` } : {};
}

export default async function Page({ params }: PageProps<"/fr-fr/variantes/finale/[id]">) {
  const { id } = await params;
  if (!getAgency(id)) notFound();
  return (
    <>
      <CertificatePage key={id} agencyId={id} />
    </>
  );
}
