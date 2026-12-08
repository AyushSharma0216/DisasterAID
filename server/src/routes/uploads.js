import { Router } from 'express'
import { upload } from '../middleware/uploadLocal.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/', requireAuth, (req, res) => {
  upload.array('files', 6)(req, res, err => {
    if (err) return res.status(400).json({ error: err.message })
    const files = (req.files || []).map(f => ({
      filename:     f.filename,
      originalName: f.originalname,
      size:         f.size,
      mimeType:     f.mimetype,
      kind:         f.mimetype.startsWith('video') ? 'video' : 'image',
      url:          `/uploads/${f.filename}`,
    }))
    res.json({ files })
  })
})

export default router
