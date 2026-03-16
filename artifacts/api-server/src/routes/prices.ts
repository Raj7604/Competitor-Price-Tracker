import { Router, type IRouter } from "express";
import { db, productsTable, platformsTable, priceDataTable, priceHistoryTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { CreatePriceBody, UpdatePriceBody } from "@workspace/api-zod";

const router: IRouter = Router();

// Helper: join price_data with products and platforms
async function getPricesWithNames(productId?: number, platformId?: number, productName?: string) {
  const rows = await db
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
    .orderBy(desc(priceDataTable.date));

  return rows.filter((r) => {
    if (productId !== undefined && r.productId !== productId) return false;
    if (platformId !== undefined && r.platformId !== platformId) return false;
    if (productName && !r.productName.toLowerCase().includes(productName.toLowerCase())) return false;
    return true;
  });
}

function mapPrice(r: { id: number; productId: number; productName: string; platformId: number; platformName: string; price: string; date: Date }) {
  return {
    id: r.id,
    productId: r.productId,
    productName: r.productName,
    platformId: r.platformId,
    platformName: r.platformName,
    price: Number(r.price),
    date: r.date.toISOString(),
  };
}

// GET /api/prices - Get price data with optional filters
router.get("/", async (req, res) => {
  const productId = req.query.productId ? Number(req.query.productId) : undefined;
  const platformId = req.query.platformId ? Number(req.query.platformId) : undefined;
  const productName = req.query.productName ? String(req.query.productName) : undefined;

  const rows = await getPricesWithNames(productId, platformId, productName);
  res.json(rows.map(mapPrice));
});

// GET /api/prices/history?productId=&platformId= - Price history
router.get("/history", async (req, res) => {
  const productId = Number(req.query.productId);
  const platformId = req.query.platformId ? Number(req.query.platformId) : undefined;

  const rows = await db
    .select({
      id: priceHistoryTable.id,
      productId: priceHistoryTable.productId,
      platformId: priceHistoryTable.platformId,
      platformName: platformsTable.name,
      price: priceHistoryTable.price,
      date: priceHistoryTable.date,
    })
    .from(priceHistoryTable)
    .innerJoin(platformsTable, eq(priceHistoryTable.platformId, platformsTable.id))
    .orderBy(priceHistoryTable.date);

  const filtered = rows.filter((r) => {
    if (r.productId !== productId) return false;
    if (platformId !== undefined && r.platformId !== platformId) return false;
    return true;
  });

  res.json(
    filtered.map((r) => ({
      id: r.id,
      productId: r.productId,
      platformId: r.platformId,
      platformName: r.platformName,
      price: Number(r.price),
      date: r.date.toISOString(),
    }))
  );
});

// GET /api/prices/insights?productId= - Pricing insights
router.get("/insights", async (req, res) => {
  const productId = Number(req.query.productId);

  const rows = await db
    .select({
      platformName: platformsTable.name,
      price: priceDataTable.price,
    })
    .from(priceDataTable)
    .innerJoin(platformsTable, eq(priceDataTable.platformId, platformsTable.id))
    .where(eq(priceDataTable.productId, productId));

  if (rows.length === 0) {
    res.status(404).json({ error: "No price data found for this product" });
    return;
  }

  const prices = rows.map((r) => ({ platform: r.platformName, price: Number(r.price) }));
  const sorted = [...prices].sort((a, b) => a.price - b.price);
  const cheapest = sorted[0];
  const mostExpensive = sorted[sorted.length - 1];
  const avg = prices.reduce((s, p) => s + p.price, 0) / prices.length;

  res.json({
    cheapestPlatform: cheapest.platform,
    cheapestPrice: cheapest.price,
    mostExpensivePlatform: mostExpensive.platform,
    mostExpensivePrice: mostExpensive.price,
    averagePrice: Number(avg.toFixed(2)),
    priceDifference: Number((mostExpensive.price - cheapest.price).toFixed(2)),
  });
});

// GET /api/prices/export - CSV export
router.get("/export", async (req, res) => {
  const productId = req.query.productId ? Number(req.query.productId) : undefined;
  const platformId = req.query.platformId ? Number(req.query.platformId) : undefined;

  const rows = await getPricesWithNames(productId, platformId);

  const csvLines = [
    "Product Name,Platform,Price (INR),Date",
    ...rows.map((r) =>
      `"${r.productName}","${r.platformName}","${Number(r.price).toFixed(2)}","${r.date.toISOString().split("T")[0]}"`
    ),
  ];
  const csv = csvLines.join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=price-comparison.csv");
  res.send(csv);
});

// POST /api/prices - Create price data
router.post("/", async (req, res) => {
  const body = CreatePriceBody.parse(req.body);
  const date = body.date ? new Date(body.date) : new Date();

  // Check if price for this product+platform already exists
  const existing = await db
    .select()
    .from(priceDataTable)
    .where(
      and(
        eq(priceDataTable.productId, body.productId),
        eq(priceDataTable.platformId, body.platformId)
      )
    )
    .limit(1);

  const platform = await db.select().from(platformsTable).where(eq(platformsTable.id, body.platformId)).limit(1);
  const product = await db.select().from(productsTable).where(eq(productsTable.id, body.productId)).limit(1);

  if (existing.length > 0) {
    // Record old price in history
    await db.insert(priceHistoryTable).values({
      productId: existing[0].productId,
      platformId: existing[0].platformId,
      price: existing[0].price,
      date: existing[0].date,
    });
    // Update current price
    const [updated] = await db
      .update(priceDataTable)
      .set({ price: String(body.price), date })
      .where(eq(priceDataTable.id, existing[0].id))
      .returning();

    res.status(201).json({
      id: updated.id,
      productId: updated.productId,
      productName: product[0]?.name ?? "",
      platformId: updated.platformId,
      platformName: platform[0]?.name ?? "",
      price: Number(updated.price),
      date: updated.date.toISOString(),
    });
  } else {
    const [created] = await db
      .insert(priceDataTable)
      .values({ productId: body.productId, platformId: body.platformId, price: String(body.price), date })
      .returning();

    // Also record in history
    await db.insert(priceHistoryTable).values({
      productId: body.productId,
      platformId: body.platformId,
      price: String(body.price),
      date,
    });

    res.status(201).json({
      id: created.id,
      productId: created.productId,
      productName: product[0]?.name ?? "",
      platformId: created.platformId,
      platformName: platform[0]?.name ?? "",
      price: Number(created.price),
      date: created.date.toISOString(),
    });
  }
});

// PUT /api/prices/:id - Update price
router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdatePriceBody.parse(req.body);
  const date = body.date ? new Date(body.date) : new Date();

  const existing = await db.select().from(priceDataTable).where(eq(priceDataTable.id, id)).limit(1);
  if (existing.length === 0) {
    res.status(404).json({ error: "Price not found" });
    return;
  }

  // Record old price in history
  await db.insert(priceHistoryTable).values({
    productId: existing[0].productId,
    platformId: existing[0].platformId,
    price: existing[0].price,
    date: existing[0].date,
  });

  const [updated] = await db
    .update(priceDataTable)
    .set({ price: String(body.price), date })
    .where(eq(priceDataTable.id, id))
    .returning();

  const platform = await db.select().from(platformsTable).where(eq(platformsTable.id, updated.platformId)).limit(1);
  const product = await db.select().from(productsTable).where(eq(productsTable.id, updated.productId)).limit(1);

  res.json({
    id: updated.id,
    productId: updated.productId,
    productName: product[0]?.name ?? "",
    platformId: updated.platformId,
    platformName: platform[0]?.name ?? "",
    price: Number(updated.price),
    date: updated.date.toISOString(),
  });
});

export default router;
