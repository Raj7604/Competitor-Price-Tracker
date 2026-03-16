import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { ilike, or } from "drizzle-orm";
import {
  CreateProductBody,
  GetProductsResponse,
  SearchProductsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// GET /api/products - List all products
router.get("/", async (_req, res) => {
  const products = await db.select().from(productsTable).orderBy(productsTable.name);
  res.json(
    products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category ?? undefined,
      createdAt: p.createdAt.toISOString(),
    }))
  );
});

// GET /api/products/search?q=... - Search products
router.get("/search", async (req, res) => {
  const q = String(req.query.q ?? "");
  const results = await db
    .select()
    .from(productsTable)
    .where(ilike(productsTable.name, `%${q}%`))
    .orderBy(productsTable.name);
  res.json(
    results.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category ?? undefined,
      createdAt: p.createdAt.toISOString(),
    }))
  );
});

// POST /api/products - Create a new product
router.post("/", async (req, res) => {
  const body = CreateProductBody.parse(req.body);
  const [product] = await db
    .insert(productsTable)
    .values({ name: body.name, category: body.category })
    .returning();
  res.status(201).json({
    id: product.id,
    name: product.name,
    category: product.category ?? undefined,
    createdAt: product.createdAt.toISOString(),
  });
});

export default router;
