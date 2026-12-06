const mongoose = require('mongoose');
const { hashPassword } = require('../utils/password');

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        username: { type: String, required: true, unique: true, trim: true },
        password: { type: String, required: true, select: false },
        email: { type: String, required: true, unique: true, trim: true },
        phone: { type: String, trim: true },
        role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
        status: { type: String, enum: ['active', 'inactive'], default: 'active' },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        bootstrapKey: { type: String, select: false },
    },
    { timestamps: true }
);

userSchema.index({ bootstrapKey: 1 }, { unique: true, sparse: true });

userSchema.pre('save', async function hashModifiedPassword() {
    if (this.isModified('password')) {
        this.password = await hashPassword(this.password);
    }
});

const User = mongoose.models.User || mongoose.model('User', userSchema);

module.exports = User;