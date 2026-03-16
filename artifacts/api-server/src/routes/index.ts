import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import platformsRouter from "./platforms";
import pricesRouter from "./prices";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/products", productsRouter);
router.use("/platforms", platformsRouter);
router.use("/prices", pricesRouter);
router.use("/dashboard", dashboardRouter);

export default router;
