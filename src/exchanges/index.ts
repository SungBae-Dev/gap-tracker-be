import { BinanceExchange } from './BinanceExchange';
import { BybitExchange } from './BybitExchange';
import { OKXExchange } from './OKXExchange';
import { Exchange } from '../types';

export class ExchangeManager {
  private exchanges: Map<string, Exchange> = new Map();

  constructor() {
    this.registerExchange(new BinanceExchange());
    this.registerExchange(new BybitExchange());
    // Temporarily disable OKX due to API complexity
    // this.registerExchange(new OKXExchange());
    // Add more exchanges here
  }

  registerExchange(exchange: Exchange): void {
    this.exchanges.set(exchange.id, exchange);
  }

  getExchange(id: string): Exchange | undefined {
    return this.exchanges.get(id);
  }

  getAllExchanges(): Exchange[] {
    return Array.from(this.exchanges.values());
  }

  getExchangeIds(): string[] {
    return Array.from(this.exchanges.keys());
  }
}

export * from './BaseExchange';
export * from './BinanceExchange';
export * from './BybitExchange';
export * from './OKXExchange';