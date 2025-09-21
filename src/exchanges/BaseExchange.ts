import { FundingRate, Exchange } from '../types';
import axios, { AxiosInstance } from 'axios';

export abstract class BaseExchange implements Exchange {
  protected client: AxiosInstance;
  
  constructor(
    public id: string,
    public name: string,
    protected baseURL: string
  ) {
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  abstract fetchFundingRates(): Promise<FundingRate[]>;

  protected normalizeSymbol(symbol: string): string {
    // Normalize to standard format (e.g., BTCUSDT)
    return symbol.toUpperCase()
      .replace('-', '')
      .replace('/', '')
      .replace('_', '')
      .replace('PERP', '')
      .replace('SWAP', '');
  }

  protected multiplyRate(rate: number, multiplier: number = 10000): number {
    return Math.round(rate * multiplier);
  }
}