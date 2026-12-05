import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ execute: vi.fn(), getUnitSiteUnit: vi.fn() }));
vi.mock("@/lib/db", () => ({ default: { execute: mocks.execute } }));
vi.mock("@/components/unit-site/unit-site-data", () => ({ getUnitSiteUnit: mocks.getUnitSiteUnit }));

import { getUnitWork, getUnitWorks } from "@/lib/student-works";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getUnitSiteUnit.mockResolvedValue({ id: 3, slug: "sd", name: "SD Nuurul Muttaqiin" });
});

describe("public student works", () => {
  it("reads only published works belonging to the requested unit", async () => {
    mocks.execute.mockResolvedValueOnce([[{ id: 8, title: "Lukisan" }]]);
    const data = await getUnitWork("sd", 8);
    expect(data?.work.title).toBe("Lukisan");
    const [sql, params] = mocks.execute.mock.calls[0];
    expect(sql).toContain("unit_id = ? AND status = 'published'");
    expect(params).toEqual([8, 3]);
  });

  it("does not show a work from another unit", async () => {
    mocks.execute.mockResolvedValueOnce([[]]);
    expect(await getUnitWork("sd", 8)).toBeNull();
  });

  it("paginates within the unit and published status", async () => {
    mocks.execute.mockResolvedValueOnce([[{ total: 25 }]]).mockResolvedValueOnce([[{ id: 25 }]]);
    const data = await getUnitWorks("sd", 3);
    expect(data?.totalPages).toBe(3);
    expect(data?.page).toBe(3);
    expect(mocks.execute.mock.calls[1][1]).toEqual([3, 12, 24]);
    expect(mocks.execute.mock.calls[1][0]).toContain("status = 'published'");
  });
});
