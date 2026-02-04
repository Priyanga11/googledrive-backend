const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const AWS = require('aws-sdk');
const File = require('../models/File');
const router = express.Router();

AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
});
const s3 = new AWS.S3();
const upload = multer({storage: multer.memoryStorage() });

const authMiddleware = (req,res,next)=>{
    const token = req.header('Authorization')?.replace('Bearer ','');
    if(!token) return res.status(401).json({message: 'No token'});
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch { res.status(401).json({message: 'Invalid token'}); }
};

// Get files/folders
router.get('/', authMiddleware, async (req,res) =>{
    const files = await File.find({userId: req.user.id});
    res.json(files);
});

// Create folder
router.post('/folder', authMiddleware, async (req,res)=>{
    const {name} = req.body;
    const file = new File({
        userId: req.user.id,
        name,
        type: 'folder',
        path: `${req.user.id}/${name}`
    });
    await file.save();
    res.json(file);
});

// Upload file/folder (drag-drop)
router.post('/upload', authMiddleware, upload.array('files'), async (req,res)=>{
    const files = req.files;
    const uploaded = [];
    for(const file of files){
        const key = `${req.user.id}/${Date.now()}-${file.originalname}`;
        await s3.upload({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: key,
            Body: file.buffer,
            ACL: 'private'
        }).promise();
        const dbFile = new File({
            userId: req.user.id,
            name: file.originalname,
            type: 'file',
            path: key
        });
        await dbFile.save();
        uploaded.push(dbFile);
    }
    res.json(uploaded);
});

//Download file
router.get('/download/:id', authMiddleware, async (req,res)=>{
    const file = await File.findOne({_id: req.params.id, userId: req.user.id});
    if(!file) return res.status(404).json({message: 'File not found'});
    const signedUrl = s3.getSignedUrl('getObject', {
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: file.path,
        Expires: 3600
    });
    res.json({url: signedUrl});
});

module.exports = router;