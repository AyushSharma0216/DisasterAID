import mongoose from 'mongoose'

export const CATEGORIES = ['flood','fire','landslide','earthquake','collapse','road','other']
export const STATUSES   = ['submitted','analyzed','merged','verified','rejected','assigned','in_progress','resolved']
export const SEVERITIES = ['low','medium','high','critical']

const MediaSchema = new mongoose.Schema({
  filename:     String,
  originalName: String,
  size:         Number,
  mimeType:     String,
  kind:         { type: String, enum: ['image','video'] },
  url:          String,
}, { _id: false })

const StatusEventSchema = new mongoose.Schema({
  status:  { type: String, enum: STATUSES, required: true },
  at:      { type: Date, default: Date.now },
  byUserId:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  note:    String,
}, { _id: false })

const EmergencyReportSchema = new mongoose.Schema({
  ref:         { type: String, unique: true, required: true, index: true }, // EMR-2026-123456
  reporterId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  anonymous:   { type: Boolean, default: false },

  category:    { type: String, enum: CATEGORIES, default: 'other', index: true },
  description: { type: String, default: '', maxlength: 1500 },

  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  address:     { type: String, default: '' },

  media:       { type: [MediaSchema], default: [] },

  status:      { type: String, enum: STATUSES, default: 'submitted', index: true },
  statusHistory: { type: [StatusEventSchema], default: [] },

  // What the AI stub produced. Real model slots in here in Stage 5.
  aiAnalysis: {
    category:           String,
    categoryConfidence: Number,
    severity:           { type: String, enum: SEVERITIES },
    severityConfidence: Number,
    summary:            String,
    keywords:           [String],
    priorityScore:      Number,
    nearbyCount:        Number,
    modelVersion:       String,
    imageVerdict:       String,
    trust: {
      verdict:    { type: String, enum: ['genuine','suspicious','likely_fake'] },
      confidence: Number,
      reasons:    [String],
    },
    processedAt:        Date,
  },

  incidentId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', default: null },
  reporterSeverityHint: { type: String, enum: [...SEVERITIES, ''], default: '' },
  submittedVia:{ type: String, enum: ['web','sos'], default: 'web' },

  // Authority ops fields
  assignedTeam: { type: String, default: null },            // free-text team name (no rescue role)
  verifiedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt:   { type: Date, default: null },
  overrides: {
    severity:      { oldValue: String, newValue: String, byUserId: mongoose.Schema.Types.ObjectId, at: Date, reason: String },
    priorityScore: { oldValue: Number, newValue: Number, byUserId: mongoose.Schema.Types.ObjectId, at: Date, reason: String },
  },
  resolvedAt:  { type: Date, default: null },
  responseTimeS: { type: Number, default: null },           // seconds between verified → resolved
}, { timestamps: true, versionKey: false })

EmergencyReportSchema.index({ location: '2dsphere' })
EmergencyReportSchema.index({ reporterId: 1, createdAt: -1 })
EmergencyReportSchema.index({ status: 1, category: 1 })

export default mongoose.model('EmergencyReport', EmergencyReportSchema)
