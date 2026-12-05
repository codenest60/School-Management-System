
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const connectDB = require('./config/db');
const apiRoutes = require('./routes/apiRoutes');
const { ensureSuperAdminBootstrap } = require('./controllers/authController');
const { securityHeaders, corsOptions, sanitizeInput, createRateLimiter } = require('./middleware/securityMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');

// Security & Core Middleware
app.use(securityHeaders);
app.use(cors(corsOptions));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(sanitizeInput);
app.use('/api', createRateLimiter({ windowMs: 15 * 60 * 1000, max: 300 }));

// Request Logging in dev
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Mount API Routes
app.use('/api/v1', apiRoutes);

// Root Endpoint
app.get('/', (req, res) => {
  const mongoose = require('mongoose');
  res.json({
    school: 'Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল)',
    version: '2.0.0 Enterprise ERP',
    apiDocs: '/api/v1/health',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'fallback',
    status: 'Running'
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Global Error]:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

async function startServer() {
  await connectDB();
  await ensureSuperAdminBootstrap();
  app.listen(PORT, () => {
    console.log(`======================================================`);
    console.log(`🚀 Bornomala School Backend running on http://localhost:${PORT}`);
    console.log(`📊 API Health Endpoint: http://localhost:${PORT}/api/v1/health`);
    console.log(`======================================================`);
  });
}

startServer();
