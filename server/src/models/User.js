import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const ROLES = ['citizen', 'authority', 'admin']

const WarningSchema = new mongoose.Schema({
  reason:   { type: String, required: true, trim: true, maxlength: 240 },
  byUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  byName:   { type: String, default: '' },
  at:       { type: Date,   default: Date.now },
}, { _id: true })

const UserSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true, maxlength: 80 },
  email:        { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phoneNumber:  { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true, select: false },
  role:         { type: String, enum: ROLES, default: 'citizen', index: true },
  region:       { type: String, default: '' },
  status:       { type: String, enum: ['active','suspended'], default: 'active' },
  // Progressive-discipline: authorities issue warnings; 3 warnings = auto-ban.
  // Cleared on unban so the user gets a fresh slate.
  warnings:     { type: [WarningSchema], default: [] },
  suspensionReason: { type: String, default: '' },
  suspendedAt:  { type: Date, default: null },
  lastLoginAt:  { type: Date, default: null },
}, {
  timestamps: true,
  versionKey: false,
})

UserSchema.methods.setPassword = async function (plain) {
  this.passwordHash = await bcrypt.hash(plain, 10)
}

UserSchema.methods.verifyPassword = async function (plain) {
  if (!this.passwordHash) return false
  return bcrypt.compare(plain, this.passwordHash)
}

UserSchema.methods.toPublic = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phoneNumber: this.phoneNumber || '',
    role: this.role,
    region: this.region || '',
    status: this.status,
    warnings: (this.warnings || []).map(w => ({
      reason: w.reason, by: w.byName || 'Authority', at: w.at,
    })),
    suspensionReason: this.suspensionReason || '',
    suspendedAt: this.suspendedAt || null,
    createdAt: this.createdAt,
    lastLoginAt: this.lastLoginAt,
  }
}

export const USER_ROLES = ROLES
export default mongoose.model('User', UserSchema)
