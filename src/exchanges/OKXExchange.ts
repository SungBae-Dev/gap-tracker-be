import { BaseExchange } from './BaseExchange';
import { FundingRate } from '../types';

interface OKXMarketResponse {
  code: string;
  data: Array<{
    instId: string;
  }>;
}

interface OKXFundingResponse {
  code: string;
  data: Array<{
    instId: string;
    fundingRate: string;
    fundingTime: string;
  }>;
}

export class OKXExchange extends BaseExchange {
  constructor() {
    super('okx', 'OKX', 'https://www.okx.com');
  }

  async fetchFundingRates(): Promise<FundingRate[]> {
    try {
      // First, get list of available SWAP instruments
      const marketsResponse = await this.client.get<OKXMarketResponse>('/api/v5/public/instruments', {
        params: {
          instType: 'SWAP'
        }
      });

      if (marketsResponse.data.code !== '0' || !marketsResponse.data.data.length) {
        console.error('OKX: Failed to fetch instruments');
        return [];
      }

      // Get first 20 instruments to avoid too many requests
      const instruments = marketsResponse.data.data.slice(0, 20);
      const fundingRates: FundingRate[] = [];

      // Fetch funding rates for each instrument
      for (const inst of instruments) {
        try {
          const response = await this.client.get<OKXFundingResponse>('/api/v5/public/funding-rate', {
            params: {
              instId: inst.instId
            }
          });

          if (response.data.code === '0' && response.data.data.length > 0) {
            const item = response.data.data[0];
            fundingRates.push({
              symbol: this.normalizeSymbol(item.instId),
              rate: this.multiplyRate(parseFloat(item.fundingRate)),
              timestamp: Date.now()
            });
          }
        } catch (err) {
          // Skip individual errors
        }
      }

      return fundingRates;
    } catch (error) {
      console.error(`Error fetching OKX funding rates:`, error);
      return [];
    }
  }
}