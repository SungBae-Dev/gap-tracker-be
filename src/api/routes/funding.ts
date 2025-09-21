import { Router } from 'express';
import { FundingRateService } from '../../services/FundingRateService';
import { ArbitrageService } from '../../services/ArbitrageService';

const router = Router();

export const createFundingRoutes = (
  fundingRateService: FundingRateService,
  arbitrageService: ArbitrageService
) => {
  // GET /api/funding - Get all funding rates
  router.get('/', (req, res) => {
    try {
      const response = fundingRateService.getFormattedResponse();
      res.json(response);
    } catch (error) {
      console.error('Error fetching funding rates:', error);
      res.status(500).json({ 
        error: 'Failed to fetch funding rates',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // GET /api/funding/arbitrage - Get arbitrage opportunities
  router.get('/arbitrage', (req, res) => {
    try {
      const minSpread = req.query.minSpread ? parseInt(req.query.minSpread as string) : 10;
      const opportunities = arbitrageService.findArbitrageOpportunities(minSpread);
      
      res.json({
        count: opportunities.length,
        minSpread,
        opportunities,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error finding arbitrage opportunities:', error);
      res.status(500).json({ 
        error: 'Failed to find arbitrage opportunities',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // GET /api/funding/best - Get best arbitrage opportunity
  router.get('/best', (req, res) => {
    try {
      const best = arbitrageService.getBestOpportunity();
      
      res.json({
        opportunity: best,
        hasOpportunity: best !== null,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error finding best opportunity:', error);
      res.status(500).json({ 
        error: 'Failed to find best opportunity',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  return router;
};