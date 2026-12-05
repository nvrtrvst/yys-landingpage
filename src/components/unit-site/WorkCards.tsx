import Link from "next/link";
import type { StudentWork } from "@/lib/student-works";
import { unitUrl } from "@/lib/unit-sites";

export function WorkCards({ works, unitSlug }: { works: StudentWork[]; unitSlug: string }) {
  return <div className="unit-site-gallery-grid">
    {works.map((work) => <Link key={work.id} href={unitUrl(unitSlug, `/karya/${work.id}`)} className="unit-site-work-card">
      {work.media_type === "image" || work.cover_url
        ? <img src={work.cover_url || work.file_url} alt="" loading="lazy" decoding="async" />
        : <div className="unit-site-work-pdf" aria-hidden="true">PDF</div>}
      <div className="unit-site-work-body">
        {work.category ? <span className="unit-site-work-category">{work.category}</span> : null}
        <h3>{work.title}</h3>
        {work.author_name || work.class_name ? <p>{[work.author_name, work.class_name].filter(Boolean).join(" · ")}</p> : null}
      </div>
    </Link>)}
  </div>;
}
