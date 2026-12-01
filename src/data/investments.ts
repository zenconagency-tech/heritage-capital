import {
  BriefcaseBusiness,
  CircleDollarSign,
  Globe2,
  Landmark,
  Leaf,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type InvestmentClassSlug =
  | 'stocks'
  | 'crypto'
  | 'futures'
  | 'etfs'
  | 'bonds'
  | 'forex'
  | 'commodities'
  | 'options'

export type InvestmentClass = {
  slug: InvestmentClassSlug
  title: string
  tagline: string
  description: string
  icon: LucideIcon
  risk: string
  horizon: string
  coverage: string
}

export type AssetQuote = {
  symbol: string
  name: string
  priceUsd: number
  changePercent: number
  assetClass: InvestmentClassSlug
}

export type Holding = {
  symbol: string
  name: string
  units: number
  costBasisUsd: number
}

export const investmentClasses: InvestmentClass[] = [
  {
    slug: 'stocks',
    title: 'Stocks',
    tagline: 'Own a piece of public companies',
    description: 'Research and track shares across major exchanges with live or sample quotes.',
    icon: TrendingUp,
    risk: 'Medium to high',
    horizon: 'Long term',
    coverage: '8,000+ symbols',
  },
  {
    slug: 'crypto',
    title: 'Crypto',
    tagline: 'Digital assets in one view',
    description: 'Monitor major coins and tokens with portfolio-ready pricing and alerts.',
    icon: CircleDollarSign,
    risk: 'High',
    horizon: 'Variable',
    coverage: '600+ assets',
  },
  {
    slug: 'futures',
    title: 'Futures',
    tagline: 'Index, rate, and commodity contracts',
    description: 'Follow standardized contracts and expiries with clearly presented risk notes.',
    icon: Landmark,
    risk: 'High',
    horizon: 'Short to medium',
    coverage: '80+ contracts',
  },
  {
    slug: 'etfs',
    title: 'ETFs',
    tagline: 'Diversified funds, simple access',
    description: 'Compare broad-market, sector, and bond funds without the jargon.',
    icon: Sparkles,
    risk: 'Low to medium',
    horizon: 'Long term',
    coverage: '2,400+ funds',
  },
  {
    slug: 'bonds',
    title: 'Bonds',
    tagline: 'Fixed income for steady plans',
    description: 'Track government and corporate debt with yield and maturity context.',
    icon: ShieldCheck,
    risk: 'Low to medium',
    horizon: 'Medium to long',
    coverage: '12,000+ issues',
  },
  {
    slug: 'forex',
    title: 'Forex',
    tagline: 'Trade the world’s currencies',
    description: 'Watch major and emerging pairs with clear base and quote currency labels.',
    icon: Globe2,
    risk: 'High',
    horizon: 'Short term',
    coverage: '150+ pairs',
  },
  {
    slug: 'commodities',
    title: 'Commodities',
    tagline: 'Real assets, real cycles',
    description: 'Follow energy, metals, and agricultural markets alongside your other holdings.',
    icon: Leaf,
    risk: 'Medium to high',
    horizon: 'Variable',
    coverage: '40+ markets',
  },
  {
    slug: 'options',
    title: 'Options',
    tagline: 'Flexible strategies, clear limits',
    description: 'Review calls and puts with risk-defined education and suitability prompts.',
    icon: BriefcaseBusiness,
    risk: 'Very high',
    horizon: 'Short term',
    coverage: 'Options chains',
  },
]

export const fallbackQuotes: AssetQuote[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', priceUsd: 232.14, changePercent: 0.86, assetClass: 'stocks' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', priceUsd: 438.72, changePercent: 1.12, assetClass: 'stocks' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', priceUsd: 136.48, changePercent: -0.42, assetClass: 'stocks' },
  { symbol: 'BTC', name: 'Bitcoin', priceUsd: 68420.5, changePercent: 2.31, assetClass: 'crypto' },
  { symbol: 'ETH', name: 'Ethereum', priceUsd: 3582.16, changePercent: 1.74, assetClass: 'crypto' },
  { symbol: 'SOL', name: 'Solana', priceUsd: 172.88, changePercent: -1.26, assetClass: 'crypto' },
  { symbol: 'ES', name: 'S&P 500 Futures', priceUsd: 5842.25, changePercent: 0.34, assetClass: 'futures' },
  { symbol: 'NQ', name: 'Nasdaq 100 Futures', priceUsd: 20814.5, changePercent: 0.61, assetClass: 'futures' },
  { symbol: 'CL', name: 'Crude Oil Futures', priceUsd: 78.42, changePercent: -0.88, assetClass: 'futures' },
  { symbol: 'VTI', name: 'Vanguard Total Market', priceUsd: 286.34, changePercent: 0.42, assetClass: 'etfs' },
  { symbol: 'VXUS', name: 'Vanguard International', priceUsd: 64.18, changePercent: 0.19, assetClass: 'etfs' },
  { symbol: 'BND', name: 'Vanguard Total Bond', priceUsd: 72.86, changePercent: -0.08, assetClass: 'etfs' },
  { symbol: 'UST10', name: 'US Treasury 10Y', priceUsd: 98.42, changePercent: 0.12, assetClass: 'bonds' },
  { symbol: 'IGCB', name: 'Investment Grade Corp.', priceUsd: 104.28, changePercent: -0.04, assetClass: 'bonds' },
  { symbol: 'MUNI', name: 'Municipal Bond Index', priceUsd: 101.74, changePercent: 0.06, assetClass: 'bonds' },
  { symbol: 'EURUSD', name: 'Euro / US Dollar', priceUsd: 1.0842, changePercent: 0.14, assetClass: 'forex' },
  { symbol: 'GBPUSD', name: 'Pound / US Dollar', priceUsd: 1.2718, changePercent: -0.11, assetClass: 'forex' },
  { symbol: 'USDJPY', name: 'US Dollar / Yen', priceUsd: 0.0067, changePercent: 0.23, assetClass: 'forex' },
  { symbol: 'XAU', name: 'Gold Spot', priceUsd: 2384.6, changePercent: 0.72, assetClass: 'commodities' },
  { symbol: 'XAG', name: 'Silver Spot', priceUsd: 30.84, changePercent: 1.08, assetClass: 'commodities' },
  { symbol: 'NATGAS', name: 'Natural Gas', priceUsd: 2.74, changePercent: -1.62, assetClass: 'commodities' },
  { symbol: 'AAPL-C', name: 'AAPL Call 240', priceUsd: 4.86, changePercent: 3.42, assetClass: 'options' },
  { symbol: 'SPX-P', name: 'SPX Put 5800', priceUsd: 18.24, changePercent: -2.18, assetClass: 'options' },
  { symbol: 'BTC-C', name: 'BTC Call 70000', priceUsd: 1820.4, changePercent: 5.06, assetClass: 'options' },
]

export const portfolioHoldings: Holding[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', units: 42, costBasisUsd: 7860 },
  { symbol: 'VTI', name: 'Vanguard Total Market', units: 86, costBasisUsd: 21340 },
  { symbol: 'BTC', name: 'Bitcoin', units: 0.38, costBasisUsd: 21400 },
  { symbol: 'XAU', name: 'Gold Spot', units: 12, costBasisUsd: 26400 },
]
