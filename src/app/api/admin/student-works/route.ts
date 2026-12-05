import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireModuleOrRoles } from "@/lib/api-auth";
import { ForbiddenError, ValidationError, handleApiError, logError } from "@/lib/errors";
import { getClientIp, rateLimitOrThrow } from "@/lib/rate-limit";
import { workSchema } from "@/lib/student-work-admin";

const roles = ["superadmin", "admin", "admin_unit"];

export async function GET(request: Request) {
  try {
    const session = await requireModuleOrRoles("units", roles);
    rateLimitOrThrow(`student-works-read:${getClientIp(request)}`, 60, 60_000);
    const unitId = session.user.role === "admin_unit" ? session.user.unit_id : Number(new URL(request.url).searchParams.get("unit_id"));
    if (!unitId || !Number.isSafeInteger(unitId)) throw new ValidationError("Pilih unit terlebih dahulu.");
    if (session.user.role === "admin_unit" && !session.user.unit_id) throw new ForbiddenError();
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, unit_id, title, description, category, author_name, class_name, file_url, media_type, cover_url, status, published_at FROM student_works WHERE unit_id = ? ORDER BY created_at DESC, id DESC",
      [unitId]
    );
    return NextResponse.json(rows);
  } catch (error: unknown) {
    logError(error, "Get student works");
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireModuleOrRoles("units", roles);
    rateLimitOrThrow(`student-works-write:${getClientIp(request)}`, 20, 60_000);
    const parsed = workSchema.safeParse(await request.json());
    if (!parsed.success) throw new ValidationError("Periksa judul, unit, dan file karya.");
    const data = parsed.data;
    if (session.user.role === "admin_unit" && session.user.unit_id !== data.unit_id) throw new ForbiddenError();
    const [units] = await pool.execute<RowDataPacket[]>("SELECT slug FROM units WHERE id = ? LIMIT 1", [data.unit_id]);
    if (!units[0]) throw new ValidationError("Unit tidak ditemukan.");
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO student_works (unit_id, title, description, category, author_name, class_name, file_url, media_type, cover_url, status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.unit_id, data.title, data.description || null, data.category || null, data.author_name || null,
        data.class_name || null, data.file_url, data.media_type, data.cover_url || null, data.status,
        data.status === "published" ? new Date() : null]
    );
    const slug = String(units[0].slug);
    revalidatePath(`/${slug}`);
    revalidatePath(`/${slug}/karya`);
    return NextResponse.json({ id: result.insertId }, { status: 201 });
  } catch (error: unknown) {
    logError(error, "Create student work");
    return handleApiError(error);
  }
}
