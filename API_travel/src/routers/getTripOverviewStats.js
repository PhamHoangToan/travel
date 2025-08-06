import express from "express";
import { getTripOverviewStats,authenticateToken } from "../controllers/getTripOverviewStats.js";


const router = express.Router();

router.get("/trip/stats", authenticateToken, getTripOverviewStats);

export default router;
