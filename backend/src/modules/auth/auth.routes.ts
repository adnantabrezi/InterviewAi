import { Router } from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import prisma from '../../lib/prisma'
import { signToken } from '../../lib/jwt'
import { authMiddleware } from '../../middleware/auth'

const router = Router()

router.post('/register', async (req, res) => {
  const { name, email, password } = z
    .object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6) })
    .parse(req.body)

  const exists = await prisma.user.findUnique({ where: { email } })
  if (exists) return res.status(400).json({ error: 'Email already registered' })

  const passwordHash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({ data: { name, email, passwordHash } })
  const token = signToken(user.id)

  res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } })
})

router.post('/login', async (req, res) => {
  const { email, password } = z.object({ email: z.string().email(), password: z.string() }).parse(req.body)

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return res.status(401).json({ error: 'Invalid credentials' })

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' })

  const token = signToken(user.id)
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } })
})

router.get('/me', authMiddleware, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId! },
    select: { id: true, name: true, email: true, createdAt: true },
  })
  res.json(user)
})

export default router
