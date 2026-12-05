import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { requireModuleOrRoles } from "@/lib/api-auth";
import { ForbiddenError, ValidationError, handleApiError, logError } from "@/lib/errors";
import { getClientIp, rateLimitOrThrow } from "@/lib/rate-limit";
import { workSchema } from "@/lib/student-work-admin";

type Context = { params: Promise<{ id: string }> };
const roles = ["superadmin", "admin", "admin_unit"];

async function existingWork(id: number) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT w.unit_id, u.slug FROM student_works w JOIN units u ON u.id = w.unit_id WHERE w.id = ? LIMIT 1", [id]
  );
  if (!rows[0]) throw new ValidationError("Karya tidak ditemukan.");
  return rows[0];
}

function revalidateWork(slug: string, id: number) {
  revalidatePath(`/${slug}`);
  revalidatePath(`/${slug}/karya`);
  revalidatePath(`/${slug}/karya/${id}`);
}

export async function PUT(request: Request, context: Context) {
  try {
    const session = await requireModuleOrRoles("units", roles);
    rateLimitOrThrow(`student-works-write:${getClientIp(request)}`, 20, 60_000);
    const id = Number((await context.params).id);
    if (!Number.isSafeInteger(id) || id < 1) throw new ValidationError("ID karya tidak valid.");
    const prior = await existingWork(id);
    const parsed = workSchema.safeParse(await request.json());
    if (!parsed.success) throw new ValidationError("Periksa judul, unit, dan file karya.");
    const data = parsed.data;
    if (session.user.role === "admin_unit" && (session.user.unit_id !== prior.unit_id || session.user.unit_id !== data.unit_id)) throw new ForbiddenError();
    const [units] = await pool.execute<RowDataPacket[]>("SELECT slug FROM units WHERE id = ? LIMIT 1", [data.unit_id]);
    if (!units[0]) throw new ValidationError("Unit tidak ditemukan.");
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE student_works SET unit_id = ?, title = ?, description = ?, category = ?, author_name = ?, class_name = ?,
       file_url = ?, media_type = ?, cover_url = ?, status = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, NOW()) ELSE NULL END WHERE id = ? AND unit_id = ?`,
      [data.unit_id, data.title, data.description || null, data.category || null, data.author_name || null,
        data.class_name || null, data.file_url, data.media_type, data.cover_url || null, data.status, data.status, id, prior.unit_id]
    );
    if (!result.affectedRows) throw new ValidationError("Karya telah berubah. Muat ulang halaman.");
    revalidateWork(String(prior.slug), id);
    revalidateWork(String(units[0].slug), id);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    logError(error, "Update student work");
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    const session = await requireModuleOrRoles("units", roles);
    rateLimitOrThrow(`student-works-write:${getClientIp(request)}`, 20, 60_000);
    const id = Number((await context.params).id);
    if (!Number.isSafeInteger(id) || id < 1) throw new ValidationError("ID karya tidak valid.");
    const prior = await existingWork(id);
    if (session.user.role === "admin_unit" && session.user.unit_id !== prior.unit_id) throw new ForbiddenError();
    const [result] = await pool.execute<ResultSetHeader>("DELETE FROM student_works WHERE id = ? AND unit_id = ?", [id, prior.unit_id]);
    if (!result.affectedRows) throw new ValidationError("Karya telah berubah. Muat ulang halaman.");
    revalidateWork(String(prior.slug), id);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    logError(error, "Delete student work");
    return handleApiError(error);
  }
}
