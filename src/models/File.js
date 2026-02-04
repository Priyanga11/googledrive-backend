const mongoose = require('mongoose');
const fileSchema = new mongoose.Schema({
    userId: {type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true},
    name: {type: String, required: true},
    type: {type: String, enum: ['file', 'folder'], required: true},
    path: {type: String, required: true}, //S3 key or folder path
    timestamp: {type: Date, default: Date.now}
});

module.exports = mongoose.model('File', fileSchema)