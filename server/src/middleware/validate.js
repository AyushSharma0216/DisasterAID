import { ZodError } from 'zod'

export const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse(req.body)
    req.body = parsed
    next()
  } catch (e) {
    if (e instanceof ZodError) {
      return res.status(400).json({
        error: 'validation_failed',
        issues: e.issues.map(i => ({ path: i.path.join('.'), message: i.message })),
      })
    }
    next(e)
  }
}
