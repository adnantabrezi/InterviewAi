import { Request, Response, NextFunction } from 'express'
import { verifyToken } from '../lib/jwt'

declare global {
  namespace Express {
    interface Request {
      userId?: string
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' })
  }
  const payload = verifyToken(header.slice(7))
  if (!payload) {
    return res.status(401).json({ error: 'Invalid token' })
  }
  req.userId = payload.userId
  next()
}
