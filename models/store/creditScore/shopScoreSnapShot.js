const mongoose = require('mongoose');
const { Schema } = mongoose;
const shopScoreSnapShotSchema = new Schema({
    month: { type: Date, required: true },  
    totalSmartScore: { type: Number, required: true, default: 0 },
    customerCount: { type: Number, required: true, default: 0 },
    store_id: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    storeProfile_id: { type: Schema.Types.ObjectId, ref: 'StoreProfile', required: true },
}, { timestamps: true });

// Unique index: one entry per customer per month per store
shopScoreSnapShotSchema.index(
    { store_id: 1, storeProfile_id: 1, month: 1 },
    { unique: true }
);

const ShopScoreSnapShot = mongoose.model('ShopScoreSnapShot', shopScoreSnapShotSchema);
module.exports = ShopScoreSnapShot;
