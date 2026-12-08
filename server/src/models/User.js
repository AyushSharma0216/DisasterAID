import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const ROLES = ['citizen', 'authority', 'admin']

const UserSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true, maxlength: 80 },
  email:        { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phoneNumber:  { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true, select: false },
  role:         { type: String, enum: ROLES, default: 'citizen', index: true },
  region:       { type: String, default: '' },         // e.g. MH-07 (Mumbai)
  status:       { type: String, enum: ['active','suspended'], default: 'active' },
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
    createdAt: this.createdAt,
    lastLoginAt: this.lastLoginAt,
  }
}

export const USER_ROLES = ROLES
export default mongoose.model('User', UserSchema)
