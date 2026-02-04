const express = require('express');
const bcrypt =require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const {v4: uuidv4} = require('uuid');
const User = require('../models/User');
const router = express.Router();

const transporter = nodemailer.createTransporter({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Registration

router.post('/register', async (req,res)=>{
    const {email, firstName, lastName, password} = req.body;
    const hashedPassword = await bcrypt.hash(password,10)
    const activationToken = uuidv4();
    const user = new User({ email, firstName, lastName, password: hashedPassword, activationToken});
    await user.save();
    const activationLink = `${process.env.FRONTEND_URL}/activate/${activationToken}`;
    transporter.sendMail({
        to: email,
        subject: 'Activate your account',
        html: `<a href="${activationLink}">Click to activate</a>`
    });
    res.json({message: 'Registration successful, please check your email to activate your account.'});
});

// Account Activation
router.get('/activate/:token', async (req,res)=>{
    const user = await User.findOne({activationToken: req.params.token});
    if(!user) return res.status(400).json({message: 'Invalid token'});
    user.isActive = true;
    user.activationToken = undefined;
    await user.save();
    res.json({message: 'Account activated. You can now log in.'});
});

// Login
router.post('/login', async (req,res)=>{
    const {email, password} = req.body;
    const user = await User.findOne({email});
    if(!user || !user.isActive || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({message: 'Invlaid credentials or account not activated'});
    }
    const token = jwt.sign({id: user._id}, process.env.JWT_SECRET);
    res.json({token});
});

// Forgot Password
router.post('/forgot-password', async (req,res)=>{
    const {email} = req.body;
    const user = await User.findOne({email});
    if(!user) return res.status(404).json({message:'User not found'});
    const resetToken = uuidv4();
    user.resetToken = resetToken;
    user.resetTokenExpiry = Date.now() + 3600000; // 1 hour
    await user.save();
    const resetLink = `${process.env.FRONTEND_URL}/reset-paassword/${resetToken}`;
    transporter.sendMail({
        to: email,
        subject: 'Reset your password',
        html: `<a href="${resetLink}">Click to reset password</a>`
    });
    res.json({message: 'Password reset link sent to your email.'});
});

// Reset Password
router.post('/reset-password/:token', async (req,res)=>{
    const {password} = req.body;
    const user = await User.findOne({resetToken: req.params.token, resetTokenExpiry: { $gt: Date.now() }});
    if(!user) return res.status(400).json({message: 'Invalid or expired token'});
    user.password = await bcrypt.hash(password,10);
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();
    res.json({message: 'Password reset successful.'});
});

module.exports = router;