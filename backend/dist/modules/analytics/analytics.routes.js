"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = __importDefault(require("../../lib/prisma"));
const auth_1 = require("../../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authMiddleware, async (req, res) => {
    const userId = req.userId;
    const interviews = await prisma_1.default.interview.findMany({
        where: { userId, status: 'completed' },
        include: { category: true },
        orderBy: { startedAt: 'desc' },
    });
    const scores = interviews.filter((i) => i.overallScore != null).map((i) => i.overallScore);
    const totalInterviews = interviews.length;
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const bestScore = scores.length ? Math.max(...scores) : 0;
    const performance = Object.entries(interviews.reduce((acc, i) => {
        const name = i.category.name;
        if (!acc[name])
            acc[name] = { total: 0, sum: 0 };
        acc[name].total++;
        if (i.overallScore)
            acc[name].sum += i.overallScore;
        return acc;
    }, {})).map(([name, data]) => ({ name, average: Math.round(data.sum / data.total) }));
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 6);
    const weeklyActivity = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(weekAgo);
        date.setDate(date.getDate() + i);
        const dayStr = date.toISOString().split('T')[0];
        return {
            date: dayStr,
            count: interviews.filter((iv) => iv.startedAt.toISOString().split('T')[0] === dayStr).length,
        };
    });
    res.json({
        totalInterviews,
        avgScore,
        bestScore,
        recentInterviews: interviews.slice(0, 5).map((i) => ({
            id: i.id,
            category: i.category.name,
            score: i.overallScore,
            date: i.startedAt,
        })),
        categoryPerformance: performance,
        weeklyActivity,
    });
});
exports.default = router;
//# sourceMappingURL=analytics.routes.js.map