import 'dotenv/config'
import 'express-async-errors'
import express from 'express'
import cors from 'cors'
import authRoutes from './modules/auth/auth.routes'
import categoriesRoutes from './modules/categories/categories.routes'
import interviewsRoutes from './modules/interviews/interviews.routes'
import analyticsRoutes from './modules/analytics/analytics.routes'

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/categories', categoriesRoutes)
app.use('/api/interviews', interviewsRoutes)
app.use('/api/analytics', analyticsRoutes)

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err.name === 'ZodError') {
    return res.status(400).json({ error: 'Validation error', details: err.errors })
  }
  if (err.code === 'P2003' || err.code === 'P2025') {
    return res.status(404).json({ error: 'Resource not found' })
  }
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
