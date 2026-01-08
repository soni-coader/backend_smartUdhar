const mongoose = require('mongoose');
const { Schema } = mongoose;
const smartScoreSnapShotSchema = new Schema({
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    month: { type: Date, required: true }, // previous month
    timelyScore: { type: Number, required: true },
    frequencyScore: { type: Number, required: true },
    ratioScore: { type: Number, required: true },
    durationScore: { type: Number, required: true },
    reviewScore: { type: Number, required: true },
    totalSmartScore: { type: Number, required: true }, 
    store_id: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    storeProfile_id: { type: Schema.Types.ObjectId, ref: 'StoreProfile', required: true },
}, { timestamps: true });
const SmartScoreSnapShot = mongoose.model('SmartScoreSnapShot', smartScoreSnapShotSchema);
module.exports = SmartScoreSnapShot;
