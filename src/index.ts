import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { FundingRateService } from './services/FundingRateService';
import { ArbitrageService } from './services/ArbitrageService';
import { createFundingRoutes } from './api/routes/funding';
import { Scheduler } from './utils/scheduler';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Services
const fundingRateService = new FundingRateService();
const arbitrageService = new ArbitrageService(fundingRateService);
const scheduler = new Scheduler(fundingRateService);

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/funding', createFundingRoutes(fundingRateService, arbitrageService));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Start scheduled tasks
  scheduler.startFundingRateCollection();
  console.log('Funding rate collection started');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  scheduler.stopAll();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  scheduler.stopAll();
  process.exit(0);
});