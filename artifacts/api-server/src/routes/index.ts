import { Router, type IRouter } from "express";
import healthRouter from "./health";
import specguardRouter from "./specguard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(specguardRouter);

export default router;
