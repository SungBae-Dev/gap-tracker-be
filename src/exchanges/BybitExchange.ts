import { BaseExchange } from './BaseExchange';
import { FundingRate, PriceData } from '../types';

interface BybitTickerResponse {
  retCode: number;
  result: {
    list: Array<{
      symbol: string;
      fundingRate: string;
      fundingRateTimestamp: string;
      markPrice: string;
      indexPrice: string;
      lastPrice: string;
    }>;
  };
}

interface BybitSpotResponse {
  retCode: number;
  result: {
    list: Array<{
      symbol: string;
      lastPrice: string;
    }>;
  };
}

export class BybitExchange extends BaseExchange {
  constructor() {
    super('bybit', 'Bybit', 'https://api.bybit.com');
  }

  async fetchFundingRates(): Promise<FundingRate[]> {
    try {
      const response = await this.client.get<BybitTickerResponse>('/v5/market/tickers', {
        params: {
          category: 'linear'
        }
      });

      if (response.data.retCode !== 0) {
        throw new Error('Bybit API error');
      }

      return response.data.result.list
        .filter(item => item.fundingRate)
        .map(item => ({
          symbol: this.normalizeSymbol(item.symbol),
          rate: this.multiplyRate(parseFloat(item.fundingRate)),
          timestamp: Date.now()
        }));
    } catch (error) {
      console.error(`Error fetching Bybit funding rates:`, error);
      return [];
    }
  }

  async fetchPrices(): Promise<PriceData[]> {
    try {
      // Fetch futures data (includes both mark price and funding)
      const futuresResponse = await this.client.get<BybitTickerResponse>('/v5/market/tickers', {
        params: {
          category: 'linear'
        }
      });

      // Fetch spot prices
      const spotResponse = await this.client.get<BybitSpotResponse>('/v5/market/tickers', {
        params: {
          category: 'spot'
        }
      });

      if (futuresResponse.data.retCode !== 0) {
        console.error('Bybit futures API error:', futuresResponse.data);
        return [];
      }
      
      if (spotResponse.data.retCode !== 0) {
        console.error('Bybit spot API error:', spotResponse.data);
        return [];
      }

      console.log(`Bybit: Found ${futuresResponse.data.result.list.length} futures and ${spotResponse.data.result.list.length} spot symbols`);

      // Create spot price map
      const spotPrices = new Map<string, number>();
      spotResponse.data.result.list.forEach(ticker => {
        // Keep the full symbol for exact matching
        spotPrices.set(ticker.symbol, parseFloat(ticker.lastPrice));
      });

      // Log some example symbols for debugging
      const futuresSymbols = futuresResponse.data.result.list.slice(0, 5).map(i => i.symbol);
      const spotSymbols = Array.from(spotPrices.keys()).slice(0, 5);
      console.log('Bybit futures symbols:', futuresSymbols);
      console.log('Bybit spot symbols:', spotSymbols);

      // Combine futures and spot data
      const priceData = futuresResponse.data.result.list
        .map(item => {
          // Try different symbol matching strategies
          let spotPrice = spotPrices.get(item.symbol); // Try exact match first
          
          if (!spotPrice) {
            // Try without PERP suffix
            const spotSymbol = item.symbol.replace('PERP', '');
            spotPrice = spotPrices.get(spotSymbol);
          }
          
          if (!spotPrice) {
            // Try adding SPOT suffix (some exchanges use this)
            const spotSymbol = item.symbol.replace('PERP', 'SPOT');
            spotPrice = spotPrices.get(spotSymbol);
          }
          
          const futuresPrice = parseFloat(item.markPrice || item.lastPrice);
          
          if (!spotPrice || spotPrice === 0 || !futuresPrice) return null;
          
          const premium = ((futuresPrice - spotPrice) / spotPrice) * 100;
          
          return {
            symbol: this.normalizeSymbol(item.symbol),
            spotPrice,
            futuresPrice,
            premium,
            timestamp: Date.now()
          };
        })
        .filter(item => item !== null) as PriceData[];
        
      console.log(`Bybit: Matched ${priceData.length} symbols with spot prices`);
      return priceData;
    } catch (error) {
      console.error(`Error fetching Bybit prices:`, error);
      return [];
    }
  }
}