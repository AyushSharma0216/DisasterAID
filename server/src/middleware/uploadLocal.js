import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { nanoid } from 'nanoid'

const uploadDir = path.resolve(process.cwd(), 'uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename:    (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^.a-z0-9]/g, '')
    cb(null, `${nanoid(10)}${ext}`)
  }
})

export const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024, files: 6 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype) || /^video\//.test(file.mimetype)) cb(null, true)
    else cb(new Error('Only images and videos are accepted.'))
  }
})

export const UPLOAD_DIR = uploadDir
