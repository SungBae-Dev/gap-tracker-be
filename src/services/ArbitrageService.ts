import { FundingRateService } from './FundingRateService';
import { ArbitrageOpportunity } from '../types';

export class ArbitrageService {
  constructor(private fundingRateService: FundingRateService) {}

  findArbitrageOpportunities(minSpread: number = 10): ArbitrageOpportunity[] {
    const opportunities: ArbitrageOpportunity[] = [];
    const cachedData = this.fundingRateService.getCachedData();
    const symbols = this.fundingRateService.getAllSymbols();

    symbols.forEach(symbol => {
      const ratesByExchange: Array<{ exchange: string; rate: number }> = [];

      cachedData.forEach((exchangeData, exchangeId) => {
        const rate = exchangeData.rates.find(r => r.symbol === symbol);
        if (rate) {
          ratesByExchange.push({
            exchange: exchangeData.exchange,
            rate: rate.rate
          });
        }
      });

      if (ratesByExchange.length >= 2) {
        // Sort by rate ascending
        ratesByExchange.sort((a, b) => a.rate - b.rate);

        const lowest = ratesByExchange[0];
        const highest = ratesByExchange[ratesByExchange.length - 1];
        const spread = highest.rate - lowest.rate;

        if (spread >= minSpread) {
          opportunities.push({
            symbol,
            exchanges: {
              long: {
                name: lowest.exchange,
                rate: lowest.rate
              },
              short: {
                name: highest.exchange,
                rate: highest.rate
              }
            },
            spread,
            estimatedProfit: this.calculateEstimatedProfit(spread)
          });
        }
      }
    });

    // Sort by spread descending
    opportunities.sort((a, b) => b.spread - a.spread);

    return opportunities;
  }

  private calculateEstimatedProfit(spread: number): number {
    // Simple calculation: spread * 3 (assuming 8-hour funding period)
    // In reality, this would consider fees, slippage, etc.
    return spread * 3;
  }

  getBestOpportunity(): ArbitrageOpportunity | null {
    const opportunities = this.findArbitrageOpportunities();
    return opportunities.length > 0 ? opportunities[0] : null;
  }
}