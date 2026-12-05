import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UnitListingPage } from "@/components/unit-site/UnitListingPage";
import { getUnitWork } from "@/lib/student-works";
import { isKnownUnitSlug, unitUrl } from "@/lib/unit-sites";

export const revalidate = 60;
type Props = { params: Promise<{ unitSlug: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { unitSlug, id } = await params;
  if (!isKnownUnitSlug(unitSlug)) return {};
  const data = await getUnitWork(unitSlug, Number(id)).catch(() => null);
  if (!data) return {};
  return { title: `${data.work.title} | ${data.unit.name}`, description: data.work.description?.slice(0, 160) || `Karya siswa ${data.unit.name}.`, alternates: { canonical: unitUrl(unitSlug, `/karya/${id}`) } };
}

export default async function Page({ params }: Props) {
  const { unitSlug, id } = await params;
  if (!isKnownUnitSlug(unitSlug)) notFound();
  const data = await getUnitWork(unitSlug, Number(id)).catch(() => null);
  if (!data) notFound();
  const { unit, work } = data;
  return <UnitListingPage unit={unit} title={work.title}>
    <Link href={unitUrl(unitSlug, "/karya")} style={{ color: "var(--unit-primary)", fontWeight: 700, display: "inline-flex", minHeight: 44, alignItems: "center", marginBottom: 20 }}>← Semua karya {unit.name}</Link>
    {work.media_type === "image" ? <img src={work.file_url} alt={work.title} style={{ display: "block", width: "100%", maxHeight: "75vh", objectFit: "contain", background: "#e8efe8", borderRadius: 14 }} /> : <div className="unit-site-card">
      {work.cover_url ? <img src={work.cover_url} alt="" style={{ display: "block", width: "100%", maxHeight: 360, objectFit: "contain", marginBottom: 16 }} /> : null}
      <p>Dokumen PDF</p><a href={work.file_url} target="_blank" rel="noopener noreferrer" className="unit-site-cta-outline">Buka karya PDF</a>
    </div>}
    <div style={{ marginTop: 24, lineHeight: 1.7, overflowWrap: "anywhere" }}>
      {work.category ? <p style={{ color: "var(--unit-primary)", fontWeight: 700 }}>{work.category}</p> : null}
      {work.author_name || work.class_name ? <p style={{ fontWeight: 700 }}>{[work.author_name, work.class_name].filter(Boolean).join(" · ")}</p> : null}
      {work.description ? <p style={{ whiteSpace: "pre-wrap" }}>{work.description}</p> : null}
    </div>
  </UnitListingPage>;
}
