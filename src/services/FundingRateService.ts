import { ExchangeManager } from '../exchanges';
import { FundingRate, ExchangeData, FundingResponse, PriceData } from '../types';

export class FundingRateService {
  private exchangeManager: ExchangeManager;
  private cachedData: Map<string, ExchangeData> = new Map();
  
  constructor() {
    this.exchangeManager = new ExchangeManager();
  }

  async fetchAllData(): Promise<void> {
    const exchanges = this.exchangeManager.getAllExchanges();
    
    const promises = exchanges.map(async (exchange) => {
      try {
        // Fetch funding rates
        const rates = await exchange.fetchFundingRates();
        
        // Fetch prices if available
        let prices: PriceData[] = [];
        if (exchange.fetchPrices) {
          prices = await exchange.fetchPrices();
        }
        
        this.cachedData.set(exchange.id, {
          exchange: exchange.name,
          rates,
          prices,
          lastUpdate: Date.now()
        });
      } catch (error) {
        console.error(`Failed to fetch data from ${exchange.name}:`, error);
      }
    });

    await Promise.all(promises);
  }

  // Legacy method for backward compatibility
  async fetchAllFundingRates(): Promise<void> {
    return this.fetchAllData();
  }

  getAllSymbols(): string[] {
    const symbolSet = new Set<string>();
    
    this.cachedData.forEach(exchangeData => {
      exchangeData.rates.forEach(rate => {
        symbolSet.add(rate.symbol);
      });
    });

    return Array.from(symbolSet).sort();
  }

  getFormattedResponse(): FundingResponse {
    const symbols = this.getAllSymbols();
    const exchanges: { [key: string]: { name: string; id: string } } = {};
    const funding_rates: { [exchange: string]: { [symbol: string]: number } } = {};
    const prices: { [exchange: string]: { [symbol: string]: { spot: number; futures: number; premium: number } } } = {};
    const oi_rankings: { [symbol: string]: number } = {};

    // Build exchanges object
    this.exchangeManager.getAllExchanges().forEach(exchange => {
      exchanges[exchange.id] = {
        name: exchange.name,
        id: exchange.id
      };
    });

    // Build funding rates and prices objects
    this.cachedData.forEach((exchangeData, exchangeId) => {
      funding_rates[exchangeId] = {};
      prices[exchangeId] = {};
      
      // Add funding rates
      exchangeData.rates.forEach(rate => {
        funding_rates[exchangeId][rate.symbol] = rate.rate;
      });
      
      // Add price data
      if (exchangeData.prices && exchangeData.prices.length > 0) {
        exchangeData.prices.forEach(price => {
          prices[exchangeId][price.symbol] = {
            spot: price.spotPrice,
            futures: price.futuresPrice,
            premium: price.premium
          };
        });
      }
    });

    // Simulate OI rankings (in production, fetch real OI data)
    symbols.forEach((symbol, index) => {
      oi_rankings[symbol] = index + 1;
    });

    return {
      symbols,
      exchanges,
      funding_rates,
      prices,
      oi_rankings,
      timestamp: new Date().toISOString()
    };
  }

  getCachedData(): Map<string, ExchangeData> {
    return this.cachedData;
  }
}