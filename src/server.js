const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

const app = express();
app.use(cors({origin: process.env.FRONTEND_URL}));
app.use(express.json());

mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

//Import routes
const authRoutes = require('./src/routes/auth')
const fileRoutes = require('.src/routes/files')

app.use('/api/auth', authRoutes)
app.use('/api/files', fileRoutes)

app.listen(3000,()=>console.log("Server running: http://localhost:3000"))