import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UnitListingPage } from "@/components/unit-site/UnitListingPage";
import { WorkCards } from "@/components/unit-site/WorkCards";
import { getUnitWorks } from "@/lib/student-works";
import { isKnownUnitSlug, unitUrl } from "@/lib/unit-sites";

export const revalidate = 60;
type Props = { params: Promise<{ unitSlug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { unitSlug } = await params;
  if (!isKnownUnitSlug(unitSlug)) return {};
  const title = `Karya Siswa ${unitSlug.toUpperCase()} | Nuurul Muttaqiin`;
  return { title, description: `Pameran digital karya siswa ${unitSlug.toUpperCase()} Nuurul Muttaqiin.`, alternates: { canonical: unitUrl(unitSlug, "/karya") } };
}

export default async function Page({ params, searchParams }: Props) {
  const { unitSlug } = await params;
  if (!isKnownUnitSlug(unitSlug)) notFound();
  const { page } = await searchParams;
  const data = await getUnitWorks(unitSlug, Number(page || 1)).catch(() => null);
  if (!data) notFound();
  return <UnitListingPage unit={data.unit} title={`Pameran Digital ${data.unit.name}`}>
    {data.works.length ? <WorkCards works={data.works} unitSlug={unitSlug} /> : <p>Belum ada karya yang diterbitkan untuk unit ini.</p>}
    {data.totalPages > 1 ? <nav aria-label="Halaman karya" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
      {Array.from({ length: data.totalPages }, (_, index) => index + 1).map((number) => <Link key={number} href={`${unitUrl(unitSlug, "/karya")}?page=${number}`} aria-current={number === data.page ? "page" : undefined} style={{ minWidth: 44, minHeight: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--unit-primary)", borderRadius: 8, fontWeight: number === data.page ? 800 : 400 }}>{number}</Link>)}
    </nav> : null}
  </UnitListingPage>;
}
