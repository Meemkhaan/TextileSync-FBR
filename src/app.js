/**
 * TextileSync-FBR Enterprise Application
 * Main entry point for the FBR integration system
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { logger } = require('./services/logger');
const dataSync = require('./services/dataSync');
const realtimeMonitor = require('./services/realtimeMonitor');

// Import routes
const authRoutes = require('./routes/auth');
const invoiceRoutes = require('./routes/invoice');
const todoRoutes = require('./routes/todo');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "wss:", "ws:"]
    }
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-domain.vercel.app', 'https://your-domain.com']
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  const healthData = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    fbrStatus: realtimeMonitor.getFBRStatus(),
    activeConnections: realtimeMonitor.getActiveConnections(),
    queueLength: realtimeMonitor.getQueueLength(),
    successRate: realtimeMonitor.getSuccessRate()
  };
  
  res.json(healthData);
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/todos', todoRoutes);

// Real-time monitoring endpoints
app.get('/api/realtime/stats', (req, res) => {
  const stats = realtimeMonitor.getStats();
  res.json(stats);
});

app.get('/api/realtime/status', (req, res) => {
  const status = realtimeMonitor.getStatus();
  res.json(status);
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(`Error: ${err.message}`);
  logger.error(err.stack);
  
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message
  });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// For Vercel deployment, we don't serve static files
// Vercel will handle the frontend routing
if (process.env.NODE_ENV !== 'production') {
  // Serve static files in development
  app.use(express.static('textile-sync-fbr-frontend/dist'));
  
  // Catch-all handler for SPA routing in development
  app.get('*', (req, res) => {
    res.sendFile('index.html', { root: 'textile-sync-fbr-frontend/dist' });
  });
}

async function startServer() {
  try {
    // Initialize data sync service
    logger.info('Initializing data sync service');
    await dataSync.initialize();
    
    // Initialize real-time monitoring
    logger.info('Initializing real-time FBR monitoring service');
    await realtimeMonitor.initialize();
    
    // Process pending invoices on startup
    logger.info('Processing pending invoices on startup');
    await dataSync.processPendingInvoices();
    
    const port = process.env.PORT || 3000;
    
    // For Vercel, we don't need to listen on a port
    if (process.env.NODE_ENV !== 'production') {
      app.listen(port, () => {
        logger.info(`TextileSync-FBR Enterprise server running on port ${port}`);
        logger.info('Database: Hybrid Oracle-SQLite mode');
        logger.info('Demo login: username=demo, password=demo123');
      });
    } else {
      logger.info('TextileSync-FBR Enterprise server ready for production');
      logger.info('Database: Hybrid Oracle-SQLite mode');
      logger.info('Demo login: username=demo, password=demo123');
    }
    
  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await realtimeMonitor.shutdown();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await realtimeMonitor.shutdown();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;