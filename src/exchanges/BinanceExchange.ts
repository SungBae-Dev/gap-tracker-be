import { BaseExchange } from './BaseExchange';
import { FundingRate, PriceData } from '../types';
import axios from 'axios';

interface BinanceFundingRate {
  symbol: string;
  fundingRate: string;
  fundingTime: number;
  markPrice: string;
}

interface BinanceSpotTicker {
  symbol: string;
  price: string;
}

export class BinanceExchange extends BaseExchange {
  private spotClient = axios.create({
    baseURL: 'https://api.binance.com',
    timeout: 10000
  });

  constructor() {
    super('binance', 'Binance', 'https://fapi.binance.com');
  }

  async fetchFundingRates(): Promise<FundingRate[]> {
    try {
      const response = await this.client.get<BinanceFundingRate[]>('/fapi/v1/premiumIndex');
      
      return response.data.map(item => ({
        symbol: this.normalizeSymbol(item.symbol),
        rate: this.multiplyRate(parseFloat(item.fundingRate)),
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error(`Error fetching Binance funding rates:`, error);
      return [];
    }
  }

  async fetchPrices(): Promise<PriceData[]> {
    try {
      // Fetch futures prices
      const futuresResponse = await this.client.get<BinanceFundingRate[]>('/fapi/v1/premiumIndex');
      
      // Fetch spot prices
      const spotResponse = await this.spotClient.get<BinanceSpotTicker[]>('/api/v3/ticker/price');
      
      // Create a map of spot prices for quick lookup
      const spotPrices = new Map<string, number>();
      spotResponse.data.forEach(ticker => {
        // Keep the full symbol for exact matching
        spotPrices.set(ticker.symbol, parseFloat(ticker.price));
      });

      console.log(`Binance: Found ${futuresResponse.data.length} futures and ${spotResponse.data.length} spot symbols`);

      // Combine futures and spot data
      const priceData = futuresResponse.data
        .map(item => {
          // For futures symbol like BTCUSDT, find corresponding spot BTCUSDT
          const spotSymbol = item.symbol.replace('PERP', '');
          const spotPrice = spotPrices.get(spotSymbol);
          const futuresPrice = parseFloat(item.markPrice);
          
          if (!spotPrice || spotPrice === 0) return null;
          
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
        
      console.log(`Binance: Matched ${priceData.length} symbols with spot prices`);
      return priceData;
    } catch (error) {
      console.error(`Error fetching Binance prices:`, error);
      return [];
    }
  }
}