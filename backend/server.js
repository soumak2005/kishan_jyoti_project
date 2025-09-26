// server.js

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');

require('dotenv').config({ path: './api.env' }); 

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected successfully."))
  .catch(err => console.error("MongoDB connection error:", err));

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  mobile: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  isVerified: { type: Boolean, default: false },
  otp: String,
  otpExpires: Date,
});
const User = mongoose.model('User', UserSchema);

// --- AUTHENTICATION ENDPOINTS ---
app.post('/api/register', async (req, res) => {
  const { email, mobile, password } = req.body;
  try {
    let user = await User.findOne({ $or: [{ email }, { mobile }] });
    if (user) return res.status(400).json({ message: 'User with this email or mobile already exists.' });
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = Date.now() + 10 * 60 * 1000;
    user = new User({ email, mobile, password: hashedPassword, otp, otpExpires });
    await user.save();
    console.log(`OTP for ${mobile} is ${otp}. (SMS sending is disabled in this final stable version).`);
    res.status(201).json({ message: "Registration initiated. Please verify OTP.", userId: user.id });
  } catch (error) {
    res.status(500).json({ message: 'Server error during registration.' });
  }
});

app.post('/api/verify', async (req, res) => {
    const { userId, otp } = req.body;
    try {
        const user = await User.findById(userId);
        if (!user || user.otp !== otp || user.otpExpires < Date.now()) {
            return res.status(400).json({ message: "Invalid or expired OTP." });
        }
        user.isVerified = true;
        user.otp = undefined;
        user.otpExpires = undefined;
        await user.save();
        res.status(200).json({ message: "Account verified successfully." });
    } catch (error) {
        res.status(500).json({ message: 'Server error during verification.' });
    }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user || !user.isVerified) return res.status(400).json({ message: 'Invalid credentials or account not verified.' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials.' });
    const payload = { user: { id: user.id } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' }, (err, token) => {
      if (err) throw err;
      res.json({ token });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during login.' });
  }
});

// --- FINAL, 100% RELIABLE MOCK CHATBOT ---
app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    let reply = "I am Kishan Jyoti, your friendly AI assistant. I can help with questions about farming, crops, and weather. How can I assist you?";
    
    if (message.toLowerCase().includes("weather")) {
        reply = "The weather today is sunny with a high of 32°C. It's a great day for fieldwork.";
    } else if (message.toLowerCase().includes("fertilizer") || message.toLowerCase().includes("wheat")) {
        reply = "For wheat crops, a balanced NPK fertilizer is recommended. Apply it during the sowing and tillering stages for best results.";
    } else if (message.toLowerCase().includes("farming")) {
        reply = "Farming is the practice of cultivating land to grow crops and raise livestock for food and other products. It is a vital industry worldwide.";
    } else if (message.toLowerCase().includes("hello") || message.toLowerCase().includes("hi")) {
        reply = "Hello! I am Kishan Jyoti. How can I help you with your farming today?";
    }

    setTimeout(() => res.json({ reply }), 400); // Simulate a quick AI response
});

// --- Other App Endpoints ---
app.get('/api/weather', async (req, res) => {
    res.json({ location: "Nagpur", temp: 32, weather_desc: "Clear sky" });
});
app.get('/api/market-price', async (req, res) => {
    const { commodity } = req.query;
    res.json({ price: `₹ ${Math.floor(2000 + Math.random() * 500)} / Quintal`, mandi: 'Nagpur', commodity: commodity || 'Wheat' });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
