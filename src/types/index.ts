export interface FundingRate {
  symbol: string;
  rate: number;
  timestamp: number;
}

export interface PriceData {
  symbol: string;
  spotPrice: number;
  futuresPrice: number;
  premium: number; // (futures - spot) / spot * 100
  timestamp: number;
}

export interface ExchangeData {
  exchange: string;
  rates: FundingRate[];
  prices: PriceData[];
  lastUpdate: number;
}

export interface ExchangeFundingRates {
  exchange: string;
  rates: FundingRate[];
  lastUpdate: number;
}

export interface ArbitrageOpportunity {
  symbol: string;
  exchanges: {
    long: {
      name: string;
      rate: number;
    };
    short: {
      name: string;
      rate: number;
    };
  };
  spread: number;
  estimatedProfit: number;
}

export interface OpenInterestData {
  symbol: string;
  value: number;
  rank: number;
}

export interface FundingResponse {
  symbols: string[];
  exchanges: {
    [key: string]: {
      name: string;
      id: string;
    };
  };
  funding_rates: {
    [exchange: string]: {
      [symbol: string]: number;
    };
  };
  prices: {
    [exchange: string]: {
      [symbol: string]: {
        spot: number;
        futures: number;
        premium: number;
      };
    };
  };
  oi_rankings: {
    [symbol: string]: number;
  };
  timestamp: string;
}

export interface Exchange {
  id: string;
  name: string;
  fetchFundingRates(): Promise<FundingRate[]>;
  fetchPrices?(): Promise<PriceData[]>;
}