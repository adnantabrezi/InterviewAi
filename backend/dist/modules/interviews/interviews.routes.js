"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = __importDefault(require("../../lib/prisma"));
const auth_1 = require("../../middleware/auth");
const ai_service_1 = require("../ai/ai.service");
const router = (0, express_1.Router)();
function toStrings(arr) {
    if (!arr)
        return [];
    const list = Array.isArray(arr) ? arr : [arr];
    return list.map((item) => {
        if (typeof item === 'string')
            return item;
        if (typeof item === 'object' && item !== null) {
            const values = Object.values(item).filter((v) => typeof v === 'string');
            if (values.length > 0)
                return values[0];
            return JSON.stringify(item);
        }
        return String(item);
    });
}
router.post('/start', auth_1.authMiddleware, async (req, res) => {
    const { categoryId } = zod_1.z.object({ categoryId: zod_1.z.string() }).parse(req.body);
    const interview = await prisma_1.default.interview.create({
        data: { userId: req.userId, categoryId, status: 'in_progress' },
    });
    const category = await prisma_1.default.category.findUnique({ where: { id: categoryId } });
    const questionText = await (0, ai_service_1.generateQuestion)(category.name, 'easy', '');
    const question = await prisma_1.default.question.create({
        data: { interviewId: interview.id, questionText, difficulty: 'easy', sequenceNo: 1 },
    });
    res.json({ interview, question });
});
router.post('/answer', auth_1.authMiddleware, async (req, res) => {
    const { questionId, answerText } = zod_1.z
        .object({ questionId: zod_1.z.string(), answerText: zod_1.z.string().min(1) })
        .parse(req.body);
    const question = await prisma_1.default.question.findUnique({
        where: { id: questionId },
        include: {
            interview: { include: { category: true, questions: { include: { answer: true } } } },
        },
    });
    if (!question || question.interview.userId !== req.userId) {
        return res.status(404).json({ error: 'Question not found' });
    }
    const evaluation = await (0, ai_service_1.evaluateAnswer)(question.questionText, answerText);
    await prisma_1.default.answer.create({
        data: { questionId, answerText, score: evaluation.score, feedback: evaluation.shortFeedback },
    });
    const questionCount = question.interview.questions.length;
    if (questionCount >= 10) {
        const context = question.interview.questions
            .map((q) => `Q: ${q.questionText}\nA: ${q.answer?.answerText || ''}\nScore: ${q.answer?.score || 0}`)
            .join('\n');
        const report = await (0, ai_service_1.generateReport)(context);
        const clean = {
            overallScore: report.overallScore ?? 0,
            strengths: toStrings(report.strengths),
            weaknesses: toStrings(report.weaknesses),
            recommendations: toStrings(report.recommendations),
            hiringReadiness: report.hiringReadiness || '',
        };
        await prisma_1.default.report.create({
            data: {
                interviewId: question.interviewId,
                overallScore: clean.overallScore,
                strengths: JSON.stringify(clean.strengths),
                weaknesses: JSON.stringify(clean.weaknesses),
                recommendations: JSON.stringify(clean.recommendations),
                hiringReadiness: clean.hiringReadiness,
            },
        });
        await prisma_1.default.interview.update({
            where: { id: question.interviewId },
            data: { status: 'completed', endedAt: new Date(), overallScore: clean.overallScore },
        });
        return res.json({ completed: true, feedback: evaluation.shortFeedback, score: evaluation.score, report: clean });
    }
    let nextDifficulty = question.difficulty;
    if (evaluation.score >= 7)
        nextDifficulty = 'hard';
    else if (evaluation.score >= 4)
        nextDifficulty = 'medium';
    else
        nextDifficulty = 'easy';
    const category = await prisma_1.default.category.findUnique({ where: { id: question.interview.categoryId } });
    const context = question.interview.questions
        .map((q) => `Q: ${q.questionText}\nA: ${q.answer?.answerText || ''}`)
        .slice(-3)
        .join('\n');
    const nextQuestionText = await (0, ai_service_1.generateQuestion)(category.name, nextDifficulty, context);
    const nextQuestion = await prisma_1.default.question.create({
        data: {
            interviewId: question.interviewId,
            questionText: nextQuestionText,
            difficulty: nextDifficulty,
            sequenceNo: questionCount + 1,
        },
    });
    res.json({ completed: false, feedback: evaluation.shortFeedback, score: evaluation.score, nextQuestion });
});
router.get('/history', auth_1.authMiddleware, async (req, res) => {
    const interviews = await prisma_1.default.interview.findMany({
        where: { userId: req.userId },
        include: { category: true, questions: { include: { answer: true } }, report: true },
        orderBy: { startedAt: 'desc' },
    });
    res.json(interviews);
});
router.get('/:id', auth_1.authMiddleware, async (req, res) => {
    const interview = await prisma_1.default.interview.findFirst({
        where: { id: req.params.id, userId: req.userId },
        include: {
            category: true,
            questions: { include: { answer: true }, orderBy: { sequenceNo: 'asc' } },
        },
    });
    if (!interview)
        return res.status(404).json({ error: 'Not found' });
    res.json(interview);
});
router.get('/report/:id', auth_1.authMiddleware, async (req, res) => {
    const interview = await prisma_1.default.interview.findFirst({
        where: { id: req.params.id, userId: req.userId },
        include: { report: true, category: true },
    });
    if (!interview?.report)
        return res.status(404).json({ error: 'Report not found' });
    res.json({
        ...interview.report,
        overallScore: interview.report.overallScore,
        strengths: toStrings(JSON.parse(interview.report.strengths)),
        weaknesses: toStrings(JSON.parse(interview.report.weaknesses)),
        recommendations: toStrings(JSON.parse(interview.report.recommendations)),
        hiringReadiness: interview.report.hiringReadiness,
        interview: { id: interview.id, category: interview.category.name, startedAt: interview.startedAt },
    });
});
exports.default = router;
//# sourceMappingURL=interviews.routes.js.map