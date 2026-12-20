import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("destinations admin service (integration)", () => {
  let prisma: import("@prisma/client").PrismaClient;
  let updateCountryForAdmin: typeof import("@/server/services/destinations").updateCountryForAdmin;
  let setCountryActiveForAdmin: typeof import("@/server/services/destinations").setCountryActiveForAdmin;
  let actorId: string;
  let original: {
    tagline: string;
    description: string;
    bestTime: string;
    visaNote: string;
    heroImage: string;
    cardImage: string;
    sortOrder: number;
    isActive: boolean;
  };

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const { PrismaClient } = await import("@prisma/client");
    prisma = new PrismaClient({ datasourceUrl: testUrl });
    const service = await import("@/server/services/destinations");
    updateCountryForAdmin = service.updateCountryForAdmin;
    setCountryActiveForAdmin = service.setCountryActiveForAdmin;

    const admin = await prisma.profile.findFirst({
      where: { role: "admin" },
      select: { id: true },
    });
    if (!admin) throw new Error("Integration DB needs at least one admin profile");
    actorId = admin.id;

    const japan = await prisma.country.findUniqueOrThrow({
      where: { slug: "japan" },
      select: {
        tagline: true,
        description: true,
        bestTime: true,
        visaNote: true,
        heroImage: true,
        cardImage: true,
        sortOrder: true,
        isActive: true,
      },
    });
    original = japan;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.country.update({
        where: { slug: "japan" },
        data: original,
      });
      await prisma.auditLog.deleteMany({
        where: { entity: "country", meta: { path: ["slug"], equals: "japan" } },
      });
      await prisma.$disconnect();
    }
  });

  it("updates editable fields only, writes an audit row and leaves name/slug unchanged", async () => {
    const result = await updateCountryForAdmin(actorId, {
      slug: "japan",
      tagline: "Integration tagline",
      description: "Integration description for the destination page.",
      bestTime: "Any time",
      visaNote: "Integration visa note.",
      heroImage: original.heroImage,
      cardImage: original.cardImage,
      sortOrder: original.sortOrder,
      isActive: true,
    });
    expect(result.ok).toBe(true);

    const row = await prisma.country.findUniqueOrThrow({ where: { slug: "japan" } });
    expect(row.name).toBe("Japan");
    expect(row.tagline).toBe("Integration tagline");

    const audit = await prisma.auditLog.findFirst({
      where: { entity: "country", action: "country.update" },
      orderBy: { createdAt: "desc" },
    });
    expect(audit?.actorId).toBe(actorId);
  });

  it("deactivates and re-activates a country with audit rows", async () => {
    const off = await setCountryActiveForAdmin(actorId, {
      slug: "japan",
      isActive: false,
    });
    expect(off.ok && off.data.isActive).toBe(false);
    expect((await prisma.country.findUniqueOrThrow({ where: { slug: "japan" } })).isActive).toBe(false);

    const on = await setCountryActiveForAdmin(actorId, {
      slug: "japan",
      isActive: true,
    });
    expect(on.ok && on.data.isActive).toBe(true);
    expect((await prisma.country.findUniqueOrThrow({ where: { slug: "japan" } })).isActive).toBe(true);

    const actions = await prisma.auditLog.findMany({
      where: { entity: "country", action: { in: ["country.activate", "country.deactivate"] } },
      orderBy: { createdAt: "desc" },
      take: 2,
      select: { action: true },
    });
    expect(actions.map((item) => item.action).sort()).toEqual([
      "country.activate",
      "country.deactivate",
    ]);
  });

  it("returns a friendly failure for an unknown slug", async () => {
    const result = await setCountryActiveForAdmin(actorId, {
      slug: "france",
      isActive: false,
    });
    expect(result.ok).toBe(false);
  });
});
