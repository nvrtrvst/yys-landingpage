import pool from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import { getUnitSiteUnit, type UnitSiteUnit } from "@/components/unit-site/unit-site-data";

export interface StudentWork extends RowDataPacket {
  id: number;
  unit_id: number;
  title: string;
  description: string | null;
  category: string | null;
  author_name: string | null;
  class_name: string | null;
  file_url: string;
  media_type: "image" | "pdf";
  cover_url: string | null;
  published_at: string | null;
}

const COLUMNS = "id, unit_id, title, description, category, author_name, class_name, file_url, media_type, cover_url, published_at";

export async function getPublishedWorks(unitId: number, limit = 24): Promise<StudentWork[]> {
  if (!unitId) return [];
  const [rows] = await pool.execute<StudentWork[]>(
    `SELECT ${COLUMNS} FROM student_works WHERE unit_id = ? AND status = 'published' ORDER BY published_at DESC, id DESC LIMIT ?`,
    [unitId, limit]
  );
  return rows;
}

export async function getUnitWorks(slug: string, requestedPage = 1): Promise<{ unit: UnitSiteUnit; works: StudentWork[]; page: number; totalPages: number } | null> {
  const unit = await getUnitSiteUnit(slug);
  if (!unit) return null;
  if (!unit.id) return { unit, works: [], page: 1, totalPages: 1 };
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const pageSize = 12;
  const [counts] = await pool.execute<(RowDataPacket & { total: number })[]>(
    "SELECT COUNT(*) AS total FROM student_works WHERE unit_id = ? AND status = 'published'", [unit.id]
  );
  const totalPages = Math.max(1, Math.ceil(Number(counts[0]?.total || 0) / pageSize));
  const safePage = Math.min(page, totalPages);
  const [works] = await pool.execute<StudentWork[]>(
    `SELECT ${COLUMNS} FROM student_works WHERE unit_id = ? AND status = 'published' ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`,
    [unit.id, pageSize, (safePage - 1) * pageSize]
  );
  return { unit, works, page: safePage, totalPages };
}

export async function getUnitWork(slug: string, id: number): Promise<{ unit: UnitSiteUnit; work: StudentWork } | null> {
  const unit = await getUnitSiteUnit(slug);
  if (!unit?.id || !Number.isSafeInteger(id) || id < 1) return null;
  const [rows] = await pool.execute<StudentWork[]>(
    `SELECT ${COLUMNS} FROM student_works WHERE id = ? AND unit_id = ? AND status = 'published' LIMIT 1`,
    [id, unit.id]
  );
  return rows[0] ? { unit, work: rows[0] } : null;
}
