import { Router } from 'express'
import { z } from 'zod'
import prisma from '../../lib/prisma'
import { authMiddleware } from '../../middleware/auth'
import { generateQuestion, evaluateAnswer, generateReport } from '../ai/ai.service'

const router = Router()

function toStrings(arr: any): string[] {
  if (!arr) return []
  const list = Array.isArray(arr) ? arr : [arr]
  return list.map((item: any) => {
    if (typeof item === 'string') return item
    if (typeof item === 'object' && item !== null) {
      const values = Object.values(item).filter((v) => typeof v === 'string')
      if (values.length > 0) return values[0] as string
      return JSON.stringify(item)
    }
    return String(item)
  })
}

router.post('/start', authMiddleware, async (req, res) => {
  const { categoryId } = z.object({ categoryId: z.string() }).parse(req.body)

  const interview = await prisma.interview.create({
    data: { userId: req.userId!, categoryId, status: 'in_progress' },
  })

  const category = await prisma.category.findUnique({ where: { id: categoryId } })
  const questionText = await generateQuestion(category!.name, 'easy', '')

  const question = await prisma.question.create({
    data: { interviewId: interview.id, questionText, difficulty: 'easy', sequenceNo: 1 },
  })

  res.json({ interview, question })
})

router.post('/answer', authMiddleware, async (req, res) => {
  const { questionId, answerText } = z
    .object({ questionId: z.string(), answerText: z.string().min(1) })
    .parse(req.body)

  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      interview: { include: { category: true, questions: { include: { answer: true } } } },
    },
  })

  if (!question || question.interview.userId !== req.userId) {
    return res.status(404).json({ error: 'Question not found' })
  }

  const evaluation = await evaluateAnswer(question.questionText, answerText)

  await prisma.answer.create({
    data: { questionId, answerText, score: evaluation.score, feedback: evaluation.shortFeedback },
  })

  const questionCount = question.interview.questions.length

  if (questionCount >= 10) {
    const context = question.interview.questions
      .map((q) => `Q: ${q.questionText}\nA: ${q.answer?.answerText || ''}\nScore: ${q.answer?.score || 0}`)
      .join('\n')

    const report = await generateReport(context)

    const clean = {
      overallScore: report.overallScore ?? 0,
      strengths: toStrings(report.strengths),
      weaknesses: toStrings(report.weaknesses),
      recommendations: toStrings(report.recommendations),
      hiringReadiness: report.hiringReadiness || '',
    }

    await prisma.report.create({
      data: {
        interviewId: question.interviewId,
        overallScore: clean.overallScore,
        strengths: JSON.stringify(clean.strengths),
        weaknesses: JSON.stringify(clean.weaknesses),
        recommendations: JSON.stringify(clean.recommendations),
        hiringReadiness: clean.hiringReadiness,
      },
    })

    await prisma.interview.update({
      where: { id: question.interviewId },
      data: { status: 'completed', endedAt: new Date(), overallScore: clean.overallScore },
    })

    return res.json({ completed: true, feedback: evaluation.shortFeedback, score: evaluation.score, report: clean })
  }

  let nextDifficulty = question.difficulty
  if (evaluation.score >= 7) nextDifficulty = 'hard'
  else if (evaluation.score >= 4) nextDifficulty = 'medium'
  else nextDifficulty = 'easy'

  const category = await prisma.category.findUnique({ where: { id: question.interview.categoryId } })
  const context = question.interview.questions
    .map((q) => `Q: ${q.questionText}\nA: ${q.answer?.answerText || ''}`)
    .slice(-3)
    .join('\n')

  const nextQuestionText = await generateQuestion(category!.name, nextDifficulty, context)

  const nextQuestion = await prisma.question.create({
    data: {
      interviewId: question.interviewId,
      questionText: nextQuestionText,
      difficulty: nextDifficulty,
      sequenceNo: questionCount + 1,
    },
  })

  res.json({ completed: false, feedback: evaluation.shortFeedback, score: evaluation.score, nextQuestion })
})

router.get('/history', authMiddleware, async (req, res) => {
  const interviews = await prisma.interview.findMany({
    where: { userId: req.userId! },
    include: { category: true, questions: { include: { answer: true } }, report: true },
    orderBy: { startedAt: 'desc' },
  })
  res.json(interviews)
})

router.get('/:id', authMiddleware, async (req, res) => {
  const interview = await prisma.interview.findFirst({
    where: { id: req.params.id as string, userId: req.userId as string },
    include: {
      category: true,
      questions: { include: { answer: true }, orderBy: { sequenceNo: 'asc' } },
    },
  })
  if (!interview) return res.status(404).json({ error: 'Not found' })
  res.json(interview)
})

router.get('/report/:id', authMiddleware, async (req, res) => {
  const interview = await prisma.interview.findFirst({
    where: { id: req.params.id as string, userId: req.userId as string },
    include: { report: true, category: true },
  })
  if (!interview?.report) return res.status(404).json({ error: 'Report not found' })

  res.json({
    ...interview.report,
    overallScore: interview.report.overallScore,
    strengths: toStrings(JSON.parse(interview.report.strengths)),
    weaknesses: toStrings(JSON.parse(interview.report.weaknesses)),
    recommendations: toStrings(JSON.parse(interview.report.recommendations)),
    hiringReadiness: interview.report.hiringReadiness,
    interview: { id: interview.id, category: interview.category.name, startedAt: interview.startedAt },
  })
})

export default router
