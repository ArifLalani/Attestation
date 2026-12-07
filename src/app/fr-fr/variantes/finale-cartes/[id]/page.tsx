import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { agencies, getAgency } from "@/data/agencies";
import { CertificatePage } from "@/variants/finale/components/certificate/CertificatePage";

// 2026-12-07: the Version Cartes, served at /variantes/finale-cartes (/variantes/finale now opens the Version Hero).
// Version finale: a copy of the current prototype, rebuilt section by section with the parts chosen from the other options. Same data and behaviour as /fr-fr/certificate/[id].
export const instant = false;

export function generateStaticParams() {
  return agencies.map((agency) => ({ id: agency.id }));
}

export async function generateMetadata({ params }: PageProps<"/fr-fr/variantes/finale-cartes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const agency = getAgency(id);
  return agency ? { title: `${agency.name} ${agency.city} — Avis contrôlés | Opinion System (version finale)` } : {};
}

export default async function Page({ params }: PageProps<"/fr-fr/variantes/finale-cartes/[id]">) {
  const { id } = await params;
  if (!getAgency(id)) notFound();
  return <CertificatePage key={id} agencyId={id} />;
}
