import { Router, type IRouter } from "express";
import { db, platformsTable } from "@workspace/db";
import { GetPlatformsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

// GET /api/platforms - List all platforms
router.get("/", async (_req, res) => {
  const platforms = await db.select().from(platformsTable).orderBy(platformsTable.name);
  const parsed = GetPlatformsResponse.parse(
    platforms.map((p) => ({
      id: p.id,
      name: p.name,
      logoUrl: p.logoUrl ?? undefined,
    }))
  );
  res.json(parsed);
});

export default router;
