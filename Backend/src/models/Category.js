const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
    {
        categoryName: { type: String, required: true, unique: true, trim: true },
        description: { type: String, trim: true },
        status: { type: String, enum: ['active', 'inactive'], default: 'active' },
        createdBy: { type: String, required: true, trim: true },
    },
    { timestamps: true }
);

const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);

module.exports = Category;