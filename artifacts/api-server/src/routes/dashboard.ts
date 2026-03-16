import { Router, type IRouter } from "express";
import { db, productsTable, platformsTable, priceDataTable } from "@workspace/db";
import { eq, desc, avg, sql } from "drizzle-orm";

const router: IRouter = Router();

// GET /api/dashboard/stats
router.get("/stats", async (_req, res) => {
  // Total products
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(productsTable);
  const totalProducts = Number(count);

  // Average price across all products
  const [{ avgPrice }] = await db.select({ avgPrice: avg(priceDataTable.price) }).from(priceDataTable);
  const averagePrice = avgPrice ? Number(Number(avgPrice).toFixed(2)) : 0;

  // Cheapest platform: platform with the lowest average price
  const platformAvgs = await db
    .select({
      platformName: platformsTable.name,
      avgPrice: avg(priceDataTable.price),
    })
    .from(priceDataTable)
    .innerJoin(platformsTable, eq(priceDataTable.platformId, platformsTable.id))
    .groupBy(platformsTable.name)
    .orderBy(avg(priceDataTable.price));

  const cheapestPlatform = platformAvgs.length > 0 ? platformAvgs[0].platformName : "N/A";

  // Recent prices
  const recent = await db
    .select({
      id: priceDataTable.id,
      productId: priceDataTable.productId,
      productName: productsTable.name,
      platformId: priceDataTable.platformId,
      platformName: platformsTable.name,
      price: priceDataTable.price,
      date: priceDataTable.date,
    })
    .from(priceDataTable)
    .innerJoin(productsTable, eq(priceDataTable.productId, productsTable.id))
    .innerJoin(platformsTable, eq(priceDataTable.platformId, platformsTable.id))
    .orderBy(desc(priceDataTable.date))
    .limit(10);

  res.json({
    totalProducts,
    cheapestPlatform,
    averagePrice,
    recentPrices: recent.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.productName,
      platformId: r.platformId,
      platformName: r.platformName,
      price: Number(r.price),
      date: r.date.toISOString(),
    })),
  });
});

export default router;
