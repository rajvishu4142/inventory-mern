const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema(
    {
        movementNumber: { type: String, required: true, trim: true },
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, },
        type: { type: String, enum: ['increase', 'decrease'], required: true, },
        quantity: { type: Number, required: true, min: 1 },
        reason: { type: String, enum: ['damaged', 'incorrect_count', 'found', 'lost', 'other'], required: true, },
        notes: { type: String, trim: true, maxlength: 500 },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    { timestamps: true }
);
stockMovementSchema.index({ movementNumber: 1 }, { unique: true });

const StockMovement =
    mongoose.models.StockMovement || mongoose.model('StockMovement', stockMovementSchema);

module.exports = StockMovement;