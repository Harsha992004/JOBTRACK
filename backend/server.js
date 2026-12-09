import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import dns from 'node:dns';
import jobRoutes from './routes/jobs.js';

// Workaround: a local DNS hijack (127.0.0.1) breaks mongodb+srv SRV lookups.
// Point Node's resolver at public DNS so Atlas hostnames resolve.
dns.setServers(['8.8.8.8', '1.1.1.1']);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health-check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'JobTrack API is running',
    timestamp: new Date().toISOString(),
  });
});

// Job application routes
app.use('/api/jobs', jobRoutes);

// Mask credentials in a MongoDB URI for safe logging
const maskUri = (uri) => uri.replace(/:\/\/[^@]+@/, '://***:***@');

// MongoDB connection (optional for now — server runs without it)
const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.log('MONGO_URI not set — skipping MongoDB connection.');
    return;
  }
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('MongoDB connected:', maskUri(process.env.MONGO_URI));
  } catch (err) {
    if (err.message.includes('querySrv') || err.message.includes('ECONNREFUSED')) {
      console.error(
        'MongoDB DNS lookup failed — Node cannot resolve the Atlas SRV record.\n' +
        'Check firewall/VPN/proxy DNS settings, or use the mongodb:// connection string from Atlas.'
      );
    } else {
      console.error('MongoDB connection failed:', err.message);
    }
  }
};

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  connectDB();
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\nPort ${PORT} is already in use — another backend instance is running.`);
    console.error(`Find it with:  netstat -ano | findstr :${PORT}`);
    console.error(`Stop it with:  taskkill /PID <pid> /F`);
  } else {
    console.error('Server error:', err.message);
  }
  process.exit(1);
});
