import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ execute: vi.fn(), requireAccess: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/db", () => ({ default: { execute: mocks.execute } }));
vi.mock("@/lib/api-auth", () => ({ requireModuleOrRoles: mocks.requireAccess }));
vi.mock("@/lib/rate-limit", () => ({ rateLimitOrThrow: vi.fn(), getClientIp: () => "127.0.0.1" }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { GET, POST } from "@/app/api/admin/student-works/route";
import { PUT, DELETE } from "@/app/api/admin/student-works/[id]/route";
import { workSchema } from "@/lib/student-work-admin";

const payload = {
  unit_id: 3, title: "Lukisan bunga", description: "Cat air", category: "Lukisan",
  author_name: null, class_name: "7A", file_url: "/uploads/123e4567-e89b-12d3-a456-426614174000.webp",
  media_type: "image", cover_url: null, status: "published",
};
function request(method: string, body = payload) {
  return new Request("http://localhost/api/admin/student-works/8", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.requireAccess.mockResolvedValue({ user: { role: "admin_unit", unit_id: 3 } });
  mocks.execute.mockResolvedValue([[{ unit_id: 3, slug: "sd" }]]);
});

describe("karya siswa per unit", () => {
  it("accepts image uploads and PDF, but rejects external files or mismatched media", () => {
    expect(workSchema.safeParse(payload).success).toBe(true);
    expect(workSchema.safeParse({ ...payload, file_url: "/uploads/karya.pdf", media_type: "pdf" }).success).toBe(true);
    expect(workSchema.safeParse({ ...payload, file_url: "https://other.example/file.jpg" }).success).toBe(false);
    expect(workSchema.safeParse({ ...payload, file_url: "/uploads/karya.pdf" }).success).toBe(false);
  });

  it("keeps admin unit reads scoped to its own unit", async () => {
    const res = await GET(new Request("http://localhost/api/admin/student-works?unit_id=4"));
    expect(res.status).toBe(200);
    expect(mocks.execute.mock.calls[0][1]).toEqual([3]);
  });

  it("forbids admin unit publishing to another unit", async () => {
    const res = await POST(request("POST", { ...payload, unit_id: 4 }));
    expect(res.status).toBe(403);
    expect(mocks.execute).not.toHaveBeenCalled();
  });

  it("forbids editing or deleting another unit's work", async () => {
    mocks.execute.mockResolvedValue([[{ unit_id: 4, slug: "smp" }]]);
    expect((await PUT(request("PUT"), { params: Promise.resolve({ id: "8" }) })).status).toBe(403);
    expect((await DELETE(new Request("http://localhost/api/admin/student-works/8", { method: "DELETE" }), { params: Promise.resolve({ id: "8" }) })).status).toBe(403);
    expect(mocks.execute.mock.calls.every(([sql]) => !String(sql).startsWith("UPDATE") && !String(sql).startsWith("DELETE"))).toBe(true);
  });
});
