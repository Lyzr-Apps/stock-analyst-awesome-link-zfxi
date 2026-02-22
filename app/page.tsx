'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { getSchedule, getScheduleLogs, cronToHuman, useScheduler } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { RiStockLine, RiDashboardLine } from 'react-icons/ri'
import { FiSettings, FiMail, FiPlus, FiX, FiChevronDown, FiChevronUp, FiCheck, FiAlertCircle, FiSearch, FiPlay, FiPause, FiRefreshCw, FiExternalLink, FiCalendar } from 'react-icons/fi'
import { BsGraphUp, BsNewspaper, BsCurrencyDollar } from 'react-icons/bs'
import { AiOutlineStock } from 'react-icons/ai'
import { MdSchedule, MdHistory } from 'react-icons/md'

// ============================================================================
// Constants
// ============================================================================

const MANAGER_AGENT_ID = '699ac7b627338884e3c66801'
const EMAIL_AGENT_ID = '699ac7d77984fa1c3c49925c'
const SCHEDULE_ID = '699ac7dd399dfadeac382b92'
const DEFAULT_WATCHLIST = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA']

const LS_WATCHLIST = 'stockpulse_watchlist'
const LS_REPORTS = 'stockpulse_reports'
const LS_SETTINGS = 'stockpulse_settings'
const LS_LATEST = 'stockpulse_latest_report'

// ============================================================================
// Interfaces
// ============================================================================

interface Headline {
  title: string
  source: string
}

interface SentimentData {
  score: number
  label: string
  headlines: Headline[]
  notable_events: string
  summary: string
}

interface TechnicalData {
  current_price: string
  daily_change: string
  rsi: string
  rsi_signal: string
  macd_signal: string
  ma_50: string
  ma_200: string
  ma_trend: string
  support: string
  resistance: string
  volume_trend: string
  overall_signal: string
}

interface FinancialData {
  pe_ratio: string
  forward_pe: string
  eps: string
  eps_estimate: string
  revenue: string
  revenue_growth: string
  market_cap: string
  dividend_yield: string
  last_earnings: string
  earnings_surprise: string
  assessment: string
}

interface StockReport {
  ticker: string
  company_name: string
  sentiment: SentimentData
  technical: TechnicalData
  financials: FinancialData
}

interface AnalysisReport {
  executive_summary: string
  report_date: string
  stocks_analyzed: number
  stock_reports: StockReport[]
  recommendations: string
  timestamp: string
}

interface AppSettings {
  recipientEmail: string
}

// ============================================================================
// Sample Data
// ============================================================================

const SAMPLE_REPORT: AnalysisReport = {
  executive_summary: 'Market conditions remain cautiously optimistic with the technology sector leading gains. The S&P 500 continues its upward trajectory, supported by strong earnings from mega-cap tech companies. Key risks include persistent inflation concerns and geopolitical tensions. Overall portfolio recommendation is to maintain diversified exposure with a slight overweight in technology and healthcare sectors.',
  report_date: '2026-02-22',
  stocks_analyzed: 5,
  stock_reports: [
    {
      ticker: 'AAPL',
      company_name: 'Apple Inc.',
      sentiment: {
        score: 42,
        label: 'Bullish',
        headlines: [
          { title: 'Apple Vision Pro Sales Exceed Expectations in Q1', source: 'Bloomberg' },
          { title: 'Apple Services Revenue Hits Record $25B Quarterly', source: 'Reuters' },
          { title: 'Apple AI Integration Drives iPhone Upgrade Cycle', source: 'CNBC' },
        ],
        notable_events: 'Apple announced expanded AI capabilities across its product line, driving significant analyst upgrades.',
        summary: 'Strong bullish sentiment driven by AI integration momentum and record services revenue. Institutional buying has increased significantly over the past two weeks.',
      },
      technical: {
        current_price: '$198.45',
        daily_change: '+1.23%',
        rsi: '58.4',
        rsi_signal: 'Neutral',
        macd_signal: 'Bullish',
        ma_50: '$192.30',
        ma_200: '$185.60',
        ma_trend: 'Bullish (Golden Cross)',
        support: '$190.00',
        resistance: '$205.00',
        volume_trend: 'Above Average',
        overall_signal: 'Buy',
      },
      financials: {
        pe_ratio: '31.2',
        forward_pe: '28.5',
        eps: '$6.36',
        eps_estimate: '$6.52',
        revenue: '$124.3B',
        revenue_growth: '+8.2%',
        market_cap: '$3.05T',
        dividend_yield: '0.52%',
        last_earnings: '2026-01-30',
        earnings_surprise: '+4.2%',
        assessment: 'Fair Value',
      },
    },
    {
      ticker: 'MSFT',
      company_name: 'Microsoft Corporation',
      sentiment: {
        score: 55,
        label: 'Strongly Bullish',
        headlines: [
          { title: 'Microsoft Azure Revenue Growth Accelerates to 35%', source: 'WSJ' },
          { title: 'Copilot Enterprise Adoption Surpasses 500K Organizations', source: 'TechCrunch' },
        ],
        notable_events: 'Azure AI services gaining significant market share from competitors. Enterprise Copilot adoption exceeded internal projections.',
        summary: 'Extremely positive sentiment driven by cloud and AI leadership. Analysts are raising price targets across the board.',
      },
      technical: {
        current_price: '$445.20',
        daily_change: '+0.87%',
        rsi: '62.1',
        rsi_signal: 'Neutral',
        macd_signal: 'Bullish',
        ma_50: '$430.50',
        ma_200: '$410.20',
        ma_trend: 'Bullish',
        support: '$425.00',
        resistance: '$460.00',
        volume_trend: 'Average',
        overall_signal: 'Strong Buy',
      },
      financials: {
        pe_ratio: '35.8',
        forward_pe: '32.1',
        eps: '$12.43',
        eps_estimate: '$12.80',
        revenue: '$65.4B',
        revenue_growth: '+16.4%',
        market_cap: '$3.31T',
        dividend_yield: '0.68%',
        last_earnings: '2026-01-28',
        earnings_surprise: '+5.8%',
        assessment: 'Fair Value',
      },
    },
    {
      ticker: 'GOOGL',
      company_name: 'Alphabet Inc.',
      sentiment: {
        score: 18,
        label: 'Moderately Bullish',
        headlines: [
          { title: 'Google Gemini 3.0 Launch Receives Mixed Reviews', source: 'The Verge' },
          { title: 'YouTube Ad Revenue Continues Strong Growth', source: 'Ad Age' },
        ],
        notable_events: 'Antitrust settlement talks continue with DOJ. Cloud division showing improving margins.',
        summary: 'Moderately positive sentiment with cloud growth offsetting regulatory concerns. Ad revenue remains resilient.',
      },
      technical: {
        current_price: '$182.30',
        daily_change: '-0.45%',
        rsi: '48.7',
        rsi_signal: 'Neutral',
        macd_signal: 'Neutral',
        ma_50: '$180.10',
        ma_200: '$172.40',
        ma_trend: 'Neutral',
        support: '$175.00',
        resistance: '$190.00',
        volume_trend: 'Below Average',
        overall_signal: 'Neutral',
      },
      financials: {
        pe_ratio: '24.6',
        forward_pe: '22.1',
        eps: '$7.41',
        eps_estimate: '$7.65',
        revenue: '$96.8B',
        revenue_growth: '+12.1%',
        market_cap: '$2.24T',
        dividend_yield: '0.45%',
        last_earnings: '2026-02-04',
        earnings_surprise: '+2.1%',
        assessment: 'Undervalued',
      },
    },
    {
      ticker: 'AMZN',
      company_name: 'Amazon.com Inc.',
      sentiment: {
        score: 35,
        label: 'Bullish',
        headlines: [
          { title: 'AWS Revenue Surges 32% as AI Workloads Expand', source: 'Bloomberg' },
          { title: 'Amazon Logistics Network Reaches Record Efficiency', source: 'Supply Chain Dive' },
        ],
        notable_events: 'Amazon Web Services continues to dominate cloud infrastructure with AI-driven growth.',
        summary: 'Bullish outlook on strong AWS performance and improving retail margins. Prime membership growth steady.',
      },
      technical: {
        current_price: '$215.80',
        daily_change: '+1.56%',
        rsi: '55.2',
        rsi_signal: 'Neutral',
        macd_signal: 'Bullish',
        ma_50: '$208.40',
        ma_200: '$195.30',
        ma_trend: 'Bullish',
        support: '$205.00',
        resistance: '$225.00',
        volume_trend: 'Above Average',
        overall_signal: 'Buy',
      },
      financials: {
        pe_ratio: '42.5',
        forward_pe: '35.2',
        eps: '$5.08',
        eps_estimate: '$5.35',
        revenue: '$187.8B',
        revenue_growth: '+11.8%',
        market_cap: '$2.25T',
        dividend_yield: '0.00%',
        last_earnings: '2026-02-06',
        earnings_surprise: '+6.3%',
        assessment: 'Fair Value',
      },
    },
    {
      ticker: 'TSLA',
      company_name: 'Tesla Inc.',
      sentiment: {
        score: -15,
        label: 'Moderately Bearish',
        headlines: [
          { title: 'Tesla Q4 Deliveries Miss Analyst Estimates', source: 'Reuters' },
          { title: 'EV Competition Intensifies in Chinese Market', source: 'Financial Times' },
        ],
        notable_events: 'Increased competitive pressure from Chinese EV manufacturers. Robotaxi timeline uncertain.',
        summary: 'Mixed sentiment with delivery concerns offset by long-term FSD and energy storage potential. Valuation remains contentious.',
      },
      technical: {
        current_price: '$248.90',
        daily_change: '-2.15%',
        rsi: '38.2',
        rsi_signal: 'Approaching Oversold',
        macd_signal: 'Bearish',
        ma_50: '$265.30',
        ma_200: '$255.10',
        ma_trend: 'Bearish (Death Cross Forming)',
        support: '$235.00',
        resistance: '$270.00',
        volume_trend: 'Above Average',
        overall_signal: 'Sell',
      },
      financials: {
        pe_ratio: '68.4',
        forward_pe: '52.1',
        eps: '$3.64',
        eps_estimate: '$3.90',
        revenue: '$25.7B',
        revenue_growth: '+3.2%',
        market_cap: '$795B',
        dividend_yield: '0.00%',
        last_earnings: '2026-01-29',
        earnings_surprise: '-7.8%',
        assessment: 'Overvalued',
      },
    },
  ],
  recommendations: '**Portfolio Recommendations:**\n\n1. **Strong Buy** -- MSFT: Azure and Copilot momentum provide strong growth visibility. Consider adding on any pullback.\n2. **Buy** -- AAPL, AMZN: Both show solid technical setups with supportive fundamentals. Maintain or increase positions.\n3. **Hold** -- GOOGL: Fair valuation with regulatory overhang. Undervalued relative to peers but wait for clearer technical signal.\n4. **Reduce** -- TSLA: Technical deterioration and delivery concerns warrant caution. Consider trimming position size.\n\n**Key Risk Factors:**\n- Federal Reserve interest rate decision next week\n- Geopolitical tensions in semiconductor supply chain\n- Q1 earnings season starting in April\n\n**Sector Allocation:** Overweight Technology (+5%), Neutral Healthcare, Underweight Consumer Discretionary (-3%)',
  timestamp: new Date().toISOString(),
}

// ============================================================================
// Helpers
// ============================================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-serif font-medium text-sm mt-3 mb-1 tracking-wider">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-serif font-medium text-base mt-3 mb-1 tracking-wider">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-serif font-medium text-lg mt-4 mb-2 tracking-wider">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm font-light leading-relaxed">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm font-light leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm font-light leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-medium">{part}</strong> : part
  )
}

function getSentimentColor(score: number): string {
  if (score > 30) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (score < -30) return 'bg-red-50 text-red-700 border-red-200'
  return 'bg-amber-50 text-amber-700 border-amber-200'
}

function getSentimentTextColor(score: number): string {
  if (score > 30) return 'text-emerald-600'
  if (score < -30) return 'text-red-600'
  return 'text-amber-600'
}

function getSignalColor(signal: string): string {
  const s = (signal ?? '').toLowerCase()
  if (s.includes('strong buy')) return 'bg-emerald-100 text-emerald-800 border-emerald-300'
  if (s.includes('buy')) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (s.includes('strong sell')) return 'bg-red-100 text-red-800 border-red-300'
  if (s.includes('sell')) return 'bg-red-50 text-red-700 border-red-200'
  return 'bg-gray-50 text-gray-700 border-gray-200'
}

function getAssessmentColor(assessment: string): string {
  const a = (assessment ?? '').toLowerCase()
  if (a.includes('undervalued')) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (a.includes('overvalued')) return 'bg-red-50 text-red-700 border-red-200'
  return 'bg-amber-50 text-amber-700 border-amber-200'
}

function formatDate(dateStr: string): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

function formatDateTime(dateStr: string): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateStr
  }
}

// ============================================================================
// ErrorBoundary
// ============================================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-serif font-medium mb-2 tracking-wider">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm font-light">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-6 py-2 bg-primary text-primary-foreground text-sm tracking-wider"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================================
// Sub-Components
// ============================================================================

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <Card className="border border-border shadow-none">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs tracking-wider uppercase text-muted-foreground font-light mb-2">{label}</p>
            <p className="text-xl font-mono font-light">{value}</p>
          </div>
          <div className="text-muted-foreground opacity-40">{icon}</div>
        </div>
      </CardContent>
    </Card>
  )
}

function WatchlistManager({ watchlist, onAdd, onRemove }: { watchlist: string[]; onAdd: (t: string) => void; onRemove: (t: string) => void }) {
  const [ticker, setTicker] = useState('')

  const handleAdd = () => {
    const t = ticker.trim().toUpperCase()
    if (t && !watchlist.includes(t)) {
      onAdd(t)
      setTicker('')
    }
  }

  return (
    <Card className="border border-border shadow-none">
      <CardHeader className="pb-4">
        <CardTitle className="text-sm font-serif font-medium tracking-wider uppercase">Watchlist</CardTitle>
        <CardDescription className="text-xs font-light tracking-wider">Manage your tracked stocks</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Enter ticker symbol"
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            className="font-mono text-sm uppercase"
          />
          <Button onClick={handleAdd} variant="outline" className="shrink-0 tracking-wider text-xs">
            <FiPlus className="mr-1 h-3 w-3" />
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {watchlist.map((t) => (
            <Badge key={t} variant="secondary" className="px-3 py-1.5 font-mono text-xs tracking-wider cursor-default group">
              {t}
              <button onClick={() => onRemove(t)} className="ml-2 opacity-50 hover:opacity-100 transition-opacity">
                <FiX className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {watchlist.length === 0 && (
            <p className="text-xs text-muted-foreground font-light tracking-wider">No stocks in watchlist. Add a ticker to get started.</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function SentimentPanel({ sentiment }: { sentiment: SentimentData | undefined }) {
  if (!sentiment) return null
  const headlines = Array.isArray(sentiment?.headlines) ? sentiment.headlines : []

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center gap-3">
        <Badge className={cn('px-3 py-1 text-xs font-mono border', getSentimentColor(sentiment?.score ?? 0))}>
          Score: {sentiment?.score ?? 'N/A'}
        </Badge>
        <Badge variant="outline" className={cn('text-xs font-light tracking-wider', getSentimentTextColor(sentiment?.score ?? 0))}>
          {sentiment?.label ?? 'Unknown'}
        </Badge>
      </div>

      {sentiment?.summary && (
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1 font-light">Summary</p>
          <p className="text-sm font-light leading-relaxed">{sentiment.summary}</p>
        </div>
      )}

      {sentiment?.notable_events && (
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1 font-light">Notable Events</p>
          <p className="text-sm font-light leading-relaxed">{sentiment.notable_events}</p>
        </div>
      )}

      {headlines.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-light">Headlines</p>
          <div className="space-y-2">
            {headlines.map((h, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <BsNewspaper className="h-3 w-3 mt-1 text-muted-foreground shrink-0" />
                <div>
                  <span className="font-light leading-relaxed">{h?.title ?? ''}</span>
                  <span className="text-muted-foreground text-xs ml-2 font-light">-- {h?.source ?? ''}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function TechnicalPanel({ technical }: { technical: TechnicalData | undefined }) {
  if (!technical) return null

  const rows = [
    { label: 'Current Price', value: technical?.current_price },
    { label: 'Daily Change', value: technical?.daily_change },
    { label: 'RSI', value: technical?.rsi },
    { label: 'RSI Signal', value: technical?.rsi_signal },
    { label: 'MACD Signal', value: technical?.macd_signal },
    { label: '50-Day MA', value: technical?.ma_50 },
    { label: '200-Day MA', value: technical?.ma_200 },
    { label: 'MA Trend', value: technical?.ma_trend },
    { label: 'Support', value: technical?.support },
    { label: 'Resistance', value: technical?.resistance },
    { label: 'Volume Trend', value: technical?.volume_trend },
  ]

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <p className="text-xs uppercase tracking-wider text-muted-foreground font-light">Overall Signal</p>
        <Badge className={cn('px-3 py-1 text-xs font-mono border', getSignalColor(technical?.overall_signal ?? ''))}>
          {technical?.overall_signal ?? 'N/A'}
        </Badge>
      </div>
      <Table>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i} className="border-border">
              <TableCell className="text-xs tracking-wider text-muted-foreground font-light py-2 w-1/3">{r.label}</TableCell>
              <TableCell className="text-sm font-mono font-light py-2">{r.value ?? 'N/A'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function FinancialPanel({ financials }: { financials: FinancialData | undefined }) {
  if (!financials) return null

  const metrics = [
    { label: 'P/E Ratio', value: financials?.pe_ratio },
    { label: 'Forward P/E', value: financials?.forward_pe },
    { label: 'EPS', value: financials?.eps },
    { label: 'EPS Estimate', value: financials?.eps_estimate },
    { label: 'Revenue', value: financials?.revenue },
    { label: 'Revenue Growth', value: financials?.revenue_growth },
    { label: 'Market Cap', value: financials?.market_cap },
    { label: 'Dividend Yield', value: financials?.dividend_yield },
    { label: 'Last Earnings', value: financials?.last_earnings },
    { label: 'Earnings Surprise', value: financials?.earnings_surprise },
  ]

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <p className="text-xs uppercase tracking-wider text-muted-foreground font-light">Fundamental Assessment</p>
        <Badge className={cn('px-3 py-1 text-xs font-mono border', getAssessmentColor(financials?.assessment ?? ''))}>
          {financials?.assessment ?? 'N/A'}
        </Badge>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
        {metrics.map((m, i) => (
          <div key={i} className="flex justify-between items-baseline border-b border-border pb-2">
            <span className="text-xs tracking-wider text-muted-foreground font-light">{m.label}</span>
            <span className="text-sm font-mono font-light">{m.value ?? 'N/A'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function StockReportCard({ stock }: { stock: StockReport }) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({})

  const toggle = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  const changeVal = stock?.technical?.daily_change ?? ''
  const isPositive = changeVal.includes('+')
  const isNegative = changeVal.startsWith('-')

  return (
    <Card className="border border-border shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-serif font-medium tracking-wider">{stock?.ticker ?? 'N/A'}</CardTitle>
            <CardDescription className="text-xs font-light tracking-wider">{stock?.company_name ?? ''}</CardDescription>
          </div>
          <div className="text-right">
            <p className="font-mono text-lg font-light">{stock?.technical?.current_price ?? ''}</p>
            <p className={cn('font-mono text-xs', isPositive ? 'text-emerald-600' : isNegative ? 'text-red-600' : 'text-muted-foreground')}>
              {changeVal}
            </p>
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <Badge className={cn('text-xs font-mono border', getSentimentColor(stock?.sentiment?.score ?? 0))}>
            {stock?.sentiment?.label ?? 'N/A'}
          </Badge>
          <Badge className={cn('text-xs font-mono border', getSignalColor(stock?.technical?.overall_signal ?? ''))}>
            {stock?.technical?.overall_signal ?? 'N/A'}
          </Badge>
          <Badge className={cn('text-xs font-mono border', getAssessmentColor(stock?.financials?.assessment ?? ''))}>
            {stock?.financials?.assessment ?? 'N/A'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-0 pt-0">
        <Collapsible open={openSections['sentiment'] ?? false} onOpenChange={() => toggle('sentiment')}>
          <CollapsibleTrigger className="flex items-center justify-between w-full py-3 border-t border-border text-left">
            <div className="flex items-center gap-2">
              <BsNewspaper className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs uppercase tracking-wider font-light">Sentiment Analysis</span>
            </div>
            {openSections['sentiment'] ? <FiChevronUp className="h-4 w-4 text-muted-foreground" /> : <FiChevronDown className="h-4 w-4 text-muted-foreground" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SentimentPanel sentiment={stock?.sentiment} />
          </CollapsibleContent>
        </Collapsible>

        <Collapsible open={openSections['technical'] ?? false} onOpenChange={() => toggle('technical')}>
          <CollapsibleTrigger className="flex items-center justify-between w-full py-3 border-t border-border text-left">
            <div className="flex items-center gap-2">
              <BsGraphUp className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs uppercase tracking-wider font-light">Technical Analysis</span>
            </div>
            {openSections['technical'] ? <FiChevronUp className="h-4 w-4 text-muted-foreground" /> : <FiChevronDown className="h-4 w-4 text-muted-foreground" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <TechnicalPanel technical={stock?.technical} />
          </CollapsibleContent>
        </Collapsible>

        <Collapsible open={openSections['financial'] ?? false} onOpenChange={() => toggle('financial')}>
          <CollapsibleTrigger className="flex items-center justify-between w-full py-3 border-t border-border text-left">
            <div className="flex items-center gap-2">
              <BsCurrencyDollar className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs uppercase tracking-wider font-light">Financial Metrics</span>
            </div>
            {openSections['financial'] ? <FiChevronUp className="h-4 w-4 text-muted-foreground" /> : <FiChevronDown className="h-4 w-4 text-muted-foreground" />}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <FinancialPanel financials={stock?.financials} />
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  )
}

function ReportPreviewCard({ report, onViewFull }: { report: AnalysisReport | null; onViewFull: () => void }) {
  if (!report) {
    return (
      <Card className="border border-border shadow-none">
        <CardContent className="p-8 text-center">
          <AiOutlineStock className="h-10 w-10 mx-auto text-muted-foreground opacity-30 mb-4" />
          <p className="text-sm font-light tracking-wider text-muted-foreground">No reports yet. Run your first analysis to get started.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border border-border shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-serif font-medium tracking-wider uppercase">Latest Report</CardTitle>
          <Badge variant="outline" className="text-xs font-mono">{formatDate(report?.report_date ?? '')}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-4 text-xs text-muted-foreground font-light tracking-wider">
          <span>{report?.stocks_analyzed ?? 0} stocks analyzed</span>
          <span>{formatDateTime(report?.timestamp ?? '')}</span>
        </div>
        <p className="text-sm font-light leading-relaxed line-clamp-3">{report?.executive_summary ?? ''}</p>
      </CardContent>
      <CardFooter className="pt-0">
        <Button variant="outline" onClick={onViewFull} className="text-xs tracking-wider">
          View Full Report
          <FiExternalLink className="ml-2 h-3 w-3" />
        </Button>
      </CardFooter>
    </Card>
  )
}

function FullReportView({ report, onSendEmail, emailSending, emailStatus }: {
  report: AnalysisReport
  onSendEmail: (report: AnalysisReport) => void
  emailSending: boolean
  emailStatus: { success: boolean; message: string } | null
}) {
  const stockReports = Array.isArray(report?.stock_reports) ? report.stock_reports : []

  return (
    <div className="space-y-6">
      <Card className="border border-border shadow-none">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="text-lg font-serif font-medium tracking-wider">Analysis Report</CardTitle>
              <CardDescription className="text-xs font-light tracking-wider mt-1">
                {formatDate(report?.report_date ?? '')} | {report?.stocks_analyzed ?? 0} stocks analyzed
              </CardDescription>
            </div>
            <Button onClick={() => onSendEmail(report)} disabled={emailSending} variant="outline" className="text-xs tracking-wider">
              {emailSending ? (
                <><FiRefreshCw className="mr-2 h-3 w-3 animate-spin" /> Sending...</>
              ) : (
                <><FiMail className="mr-2 h-3 w-3" /> Send via Email</>
              )}
            </Button>
          </div>
          {emailStatus && (
            <div className={cn('mt-3 p-3 text-xs font-light tracking-wider border', emailStatus.success ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700')}>
              <div className="flex items-center gap-2">
                {emailStatus.success ? <FiCheck className="h-3 w-3" /> : <FiAlertCircle className="h-3 w-3" />}
                {emailStatus.message}
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-light">Executive Summary</p>
              {renderMarkdown(report?.executive_summary ?? '')}
            </div>
            <Separator />
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-light">Recommendations</p>
              {renderMarkdown(report?.recommendations ?? '')}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h3 className="text-sm font-serif font-medium tracking-wider uppercase text-muted-foreground">Individual Stock Reports</h3>
        {stockReports.map((stock, i) => (
          <StockReportCard key={stock?.ticker ?? i} stock={stock} />
        ))}
        {stockReports.length === 0 && (
          <p className="text-sm text-muted-foreground font-light tracking-wider">No stock reports available.</p>
        )}
      </div>
    </div>
  )
}

function ScheduleSection() {
  const { schedules, loading, error, fetchSchedules, toggleSchedule } = useScheduler()
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadData = useCallback(async () => {
    await fetchSchedules({ agentId: MANAGER_AGENT_ID })
  }, [])

  const loadLogs = useCallback(async () => {
    setLogsLoading(true)
    const result = await getScheduleLogs(SCHEDULE_ID, { limit: 10 })
    if (result.success) {
      setLogs(Array.isArray(result.executions) ? result.executions : [])
    }
    setLogsLoading(false)
  }, [])

  useEffect(() => {
    loadData()
    loadLogs()
  }, [loadData, loadLogs])

  useEffect(() => {
    const found = schedules.find(s => s.id === SCHEDULE_ID)
    if (found) setScheduleData(found)
  }, [schedules])

  const handleToggle = async () => {
    if (!scheduleData) return
    setStatusMsg(null)
    const result = await toggleSchedule(scheduleData)
    if (result.success) {
      setStatusMsg({ type: 'success', text: scheduleData.is_active ? 'Schedule paused successfully' : 'Schedule resumed successfully' })
    } else {
      setStatusMsg({ type: 'error', text: (result as { error?: string })?.error ?? 'Failed to update schedule' })
    }
    await fetchSchedules({ agentId: MANAGER_AGENT_ID })
  }

  return (
    <div className="space-y-6">
      <Card className="border border-border shadow-none">
        <CardHeader>
          <CardTitle className="text-sm font-serif font-medium tracking-wider uppercase">Schedule Configuration</CardTitle>
          <CardDescription className="text-xs font-light tracking-wider">Daily automated stock analysis</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && !scheduleData ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-light">Frequency</p>
                  <p className="text-sm font-mono font-light">{scheduleData?.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'Daily at 7:00'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-light">Timezone</p>
                  <p className="text-sm font-mono font-light">{scheduleData?.timezone ?? 'America/New_York'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-light">Status</p>
                  <Badge variant="outline" className={cn('text-xs font-mono', scheduleData?.is_active ? 'border-emerald-300 text-emerald-700' : 'border-red-300 text-red-700')}>
                    {scheduleData?.is_active ? 'Active' : 'Paused'}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-light">Next Run</p>
                  <p className="text-sm font-mono font-light">{scheduleData?.next_run_time ? formatDateTime(scheduleData.next_run_time) : 'N/A'}</p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-light tracking-wider">{scheduleData?.is_active ? 'Pause Schedule' : 'Resume Schedule'}</p>
                  <p className="text-xs text-muted-foreground font-light">Toggle automated daily analysis</p>
                </div>
                <Button onClick={handleToggle} disabled={loading} variant="outline" size="sm" className="text-xs tracking-wider">
                  {loading ? (
                    <FiRefreshCw className="h-3 w-3 animate-spin" />
                  ) : scheduleData?.is_active ? (
                    <><FiPause className="mr-1 h-3 w-3" /> Pause</>
                  ) : (
                    <><FiPlay className="mr-1 h-3 w-3" /> Resume</>
                  )}
                </Button>
              </div>

              {statusMsg && (
                <div className={cn('p-3 text-xs font-light tracking-wider border', statusMsg.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700')}>
                  <div className="flex items-center gap-2">
                    {statusMsg.type === 'success' ? <FiCheck className="h-3 w-3" /> : <FiAlertCircle className="h-3 w-3" />}
                    {statusMsg.text}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="border border-border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-serif font-medium tracking-wider uppercase">Execution History</CardTitle>
            <CardDescription className="text-xs font-light tracking-wider">Recent scheduled runs</CardDescription>
          </div>
          <Button onClick={loadLogs} disabled={logsLoading} variant="ghost" size="sm">
            <FiRefreshCw className={cn('h-3 w-3', logsLoading && 'animate-spin')} />
          </Button>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-8 w-full" />)}
            </div>
          ) : logs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead className="text-xs tracking-wider font-light">Date</TableHead>
                  <TableHead className="text-xs tracking-wider font-light">Status</TableHead>
                  <TableHead className="text-xs tracking-wider font-light">Attempt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log, i) => (
                  <TableRow key={log?.id ?? i} className="border-border">
                    <TableCell className="text-xs font-mono font-light">{formatDateTime(log?.executed_at ?? '')}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn('text-xs font-mono', log?.success ? 'border-emerald-300 text-emerald-700' : 'border-red-300 text-red-700')}>
                        {log?.success ? 'Success' : 'Failed'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono font-light">{log?.attempt ?? 'N/A'} / {log?.max_attempts ?? 'N/A'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-xs text-muted-foreground font-light tracking-wider text-center py-4">No execution history available.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'Stock Analysis Manager', desc: 'Orchestrates analysis pipeline' },
    { id: 'news_sub', name: 'News & Sentiment Agent', desc: 'Market news and sentiment' },
    { id: 'technical_sub', name: 'Technical Analysis Agent', desc: 'Price patterns and indicators' },
    { id: 'financial_sub', name: 'Financial Metrics Agent', desc: 'Fundamental financial data' },
    { id: EMAIL_AGENT_ID, name: 'Email Delivery Agent', desc: 'Sends reports via Gmail' },
  ]

  return (
    <Card className="border border-border shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-xs font-serif font-medium tracking-wider uppercase">Agent Pipeline</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {agents.map((a) => (
          <div key={a.id} className="flex items-center gap-3 py-1">
            <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', activeAgentId === a.id ? 'bg-emerald-500 animate-pulse' : 'bg-border')} />
            <div className="min-w-0">
              <p className="text-xs font-light tracking-wider truncate">{a.name}</p>
              <p className="text-xs text-muted-foreground font-light truncate">{a.desc}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <Card className="border border-border shadow-none">
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </CardContent>
      </Card>
      {[1, 2, 3].map(i => (
        <Card key={i} className="border border-border shadow-none">
          <CardContent className="p-6 space-y-3">
            <div className="flex justify-between">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-24" />
            </div>
            <Skeleton className="h-4 w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ============================================================================
// Main Page
// ============================================================================

export default function Page() {
  const [activeSection, setActiveSection] = useState<'dashboard' | 'history' | 'settings'>('dashboard')

  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST)
  const [watchlistLoaded, setWatchlistLoaded] = useState(false)

  const [reports, setReports] = useState<AnalysisReport[]>([])
  const [latestReport, setLatestReport] = useState<AnalysisReport | null>(null)
  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [analyzing, setAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [emailSending, setEmailSending] = useState(false)
  const [emailStatus, setEmailStatus] = useState<{ success: boolean; message: string } | null>(null)

  const [settings, setSettings] = useState<AppSettings>({ recipientEmail: '' })
  const [settingsSaved, setSettingsSaved] = useState(false)

  const [showSample, setShowSample] = useState(false)

  const [nextRunLabel, setNextRunLabel] = useState('Loading...')

  // ---- LocalStorage Load ----
  useEffect(() => {
    try {
      const storedWl = localStorage.getItem(LS_WATCHLIST)
      if (storedWl) {
        const parsed = JSON.parse(storedWl)
        if (Array.isArray(parsed)) setWatchlist(parsed)
      }
      const storedReports = localStorage.getItem(LS_REPORTS)
      if (storedReports) {
        const parsed = JSON.parse(storedReports)
        if (Array.isArray(parsed)) setReports(parsed)
      }
      const storedLatest = localStorage.getItem(LS_LATEST)
      if (storedLatest) setLatestReport(JSON.parse(storedLatest))
      const storedSettings = localStorage.getItem(LS_SETTINGS)
      if (storedSettings) setSettings(JSON.parse(storedSettings))
    } catch {
      // ignore
    }
    setWatchlistLoaded(true)
  }, [])

  // ---- LocalStorage Persist ----
  useEffect(() => {
    if (watchlistLoaded) {
      localStorage.setItem(LS_WATCHLIST, JSON.stringify(watchlist))
    }
  }, [watchlist, watchlistLoaded])

  useEffect(() => {
    if (reports.length > 0) {
      localStorage.setItem(LS_REPORTS, JSON.stringify(reports))
    }
  }, [reports])

  useEffect(() => {
    if (latestReport) {
      localStorage.setItem(LS_LATEST, JSON.stringify(latestReport))
    }
  }, [latestReport])

  // ---- Schedule next run ----
  useEffect(() => {
    async function loadScheduleInfo() {
      const res = await getSchedule(SCHEDULE_ID)
      if (res.success && res.schedule?.next_run_time) {
        setNextRunLabel(formatDateTime(res.schedule.next_run_time))
      } else {
        setNextRunLabel('Daily at 7:00 AM ET')
      }
    }
    loadScheduleInfo()
  }, [])

  // ---- Watchlist Handlers ----
  const addToWatchlist = useCallback((t: string) => {
    setWatchlist(prev => prev.includes(t) ? prev : [...prev, t])
  }, [])

  const removeFromWatchlist = useCallback((t: string) => {
    setWatchlist(prev => prev.filter(x => x !== t))
  }, [])

  // ---- Run Analysis ----
  const runAnalysis = useCallback(async () => {
    if (watchlist.length === 0) {
      setAnalyzeError('Add at least one stock to your watchlist before running analysis.')
      return
    }
    setAnalyzing(true)
    setAnalyzeError(null)
    setActiveAgentId(MANAGER_AGENT_ID)
    try {
      const message = `Analyze the following stocks: ${watchlist.join(', ')}. Provide comprehensive sentiment, technical, and fundamental analysis for each stock.`
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        const newReport: AnalysisReport = {
          executive_summary: data?.executive_summary ?? '',
          report_date: data?.report_date ?? new Date().toISOString().split('T')[0],
          stocks_analyzed: data?.stocks_analyzed ?? 0,
          stock_reports: Array.isArray(data?.stock_reports) ? data.stock_reports : [],
          recommendations: data?.recommendations ?? '',
          timestamp: new Date().toISOString(),
        }
        setLatestReport(newReport)
        setReports(prev => [newReport, ...prev])
        setSelectedReport(newReport)
        setActiveSection('history')
      } else {
        setAnalyzeError(result?.error ?? 'Analysis failed. Please try again.')
      }
    } catch {
      setAnalyzeError('An unexpected error occurred. Please try again.')
    } finally {
      setAnalyzing(false)
      setActiveAgentId(null)
    }
  }, [watchlist])

  // ---- Send Email ----
  const sendEmail = useCallback(async (report: AnalysisReport) => {
    const email = settings.recipientEmail
    if (!email) {
      setEmailStatus({ success: false, message: 'Please configure a recipient email in Settings first.' })
      return
    }
    setEmailSending(true)
    setEmailStatus(null)
    setActiveAgentId(EMAIL_AGENT_ID)
    try {
      const reportContent = JSON.stringify({
        report_date: report?.report_date,
        stocks_analyzed: report?.stocks_analyzed,
        executive_summary: report?.executive_summary,
        recommendations: report?.recommendations,
        stock_reports: Array.isArray(report?.stock_reports) ? report.stock_reports.map(s => ({
          ticker: s?.ticker,
          company_name: s?.company_name,
          sentiment_label: s?.sentiment?.label,
          sentiment_score: s?.sentiment?.score,
          current_price: s?.technical?.current_price,
          daily_change: s?.technical?.daily_change,
          overall_signal: s?.technical?.overall_signal,
          assessment: s?.financials?.assessment,
        })) : [],
      }, null, 2)
      const message = `Send the following stock analysis report via email to ${email}. Report:\n\n${reportContent}`
      const result = await callAIAgent(message, EMAIL_AGENT_ID)
      if (result.success) {
        const emailData = result?.response?.result
        setEmailStatus({
          success: emailData?.email_sent ?? true,
          message: emailData?.status_message ?? `Report sent to ${emailData?.recipient ?? email}`,
        })
      } else {
        setEmailStatus({ success: false, message: result?.error ?? 'Failed to send email.' })
      }
    } catch {
      setEmailStatus({ success: false, message: 'Failed to send email. Please try again.' })
    } finally {
      setEmailSending(false)
      setActiveAgentId(null)
    }
  }, [settings.recipientEmail])

  // ---- Save Settings ----
  const saveSettings = useCallback(() => {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings))
    setSettingsSaved(true)
    const timeout = setTimeout(() => setSettingsSaved(false), 3000)
    return () => clearTimeout(timeout)
  }, [settings])

  // ---- Derived ----
  const displayReport = showSample ? SAMPLE_REPORT : latestReport
  const displayReports = showSample ? [SAMPLE_REPORT] : reports

  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return displayReports
    const q = searchQuery.toLowerCase()
    return displayReports.filter(r => {
      const stocks = Array.isArray(r?.stock_reports) ? r.stock_reports : []
      return stocks.some(s => (s?.ticker ?? '').toLowerCase().includes(q) || (s?.company_name ?? '').toLowerCase().includes(q)) ||
        (r?.executive_summary ?? '').toLowerCase().includes(q) ||
        (r?.report_date ?? '').toLowerCase().includes(q)
    })
  }, [displayReports, searchQuery])

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: <RiDashboardLine className="h-4 w-4" /> },
    { id: 'history' as const, label: 'Reports', icon: <MdHistory className="h-4 w-4" /> },
    { id: 'settings' as const, label: 'Settings', icon: <FiSettings className="h-4 w-4" /> },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <RiStockLine className="h-5 w-5 text-primary" />
              <h1 className="text-lg font-serif font-medium tracking-wider">StockPulse</h1>
              <span className="text-xs text-muted-foreground font-light tracking-wider hidden sm:inline">Daily Stock Analysis</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs font-light tracking-wider text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
              </div>
              <button onClick={() => setActiveSection('settings')} className="text-muted-foreground hover:text-foreground transition-colors">
                <FiSettings className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <div className="flex min-h-[calc(100vh-61px)]">
          {/* Sidebar */}
          <aside className="w-56 border-r border-border bg-secondary/20 hidden md:flex md:flex-col shrink-0">
            <nav className="p-4 space-y-1">
              {navItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => { setActiveSection(item.id); setSelectedReport(null) }}
                  className={cn(
                    'flex items-center gap-3 w-full px-3 py-2.5 text-xs tracking-wider font-light text-left transition-colors',
                    activeSection === item.id
                      ? 'bg-primary/10 text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  )}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
            <Separator className="mx-4" />
            <div className="p-4 flex-1 overflow-y-auto">
              <AgentStatusPanel activeAgentId={activeAgentId} />
            </div>
          </aside>

          {/* Mobile Nav */}
          <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border">
            <div className="flex">
              {navItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => { setActiveSection(item.id); setSelectedReport(null) }}
                  className={cn(
                    'flex-1 flex flex-col items-center gap-1 py-3 text-xs tracking-wider font-light transition-colors',
                    activeSection === item.id ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
            <ScrollArea className="h-[calc(100vh-61px)]">
              <div className="max-w-4xl mx-auto px-6 py-8">

                {/* ======== DASHBOARD ======== */}
                {activeSection === 'dashboard' && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-xl font-serif font-medium tracking-wider mb-1">Dashboard</h2>
                      <p className="text-sm text-muted-foreground font-light tracking-wider">Overview of your stock analysis pipeline</p>
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <StatCard label="Stocks Tracked" value={showSample ? 5 : watchlist.length} icon={<AiOutlineStock className="h-5 w-5" />} />
                      <StatCard label="Last Report" value={displayReport?.report_date ? formatDate(displayReport.report_date) : 'None'} icon={<FiCalendar className="h-5 w-5" />} />
                      <StatCard label="Next Scheduled" value={nextRunLabel} icon={<MdSchedule className="h-5 w-5" />} />
                      <Card className="border border-border shadow-none">
                        <CardContent className="p-6 flex flex-col justify-center h-full">
                          <Button
                            onClick={runAnalysis}
                            disabled={analyzing || watchlist.length === 0}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 tracking-wider text-xs h-10"
                          >
                            {analyzing ? (
                              <><FiRefreshCw className="mr-2 h-3 w-3 animate-spin" /> Analyzing...</>
                            ) : (
                              <><FiPlay className="mr-2 h-3 w-3" /> Run Analysis Now</>
                            )}
                          </Button>
                          {analyzeError && (
                            <p className="text-xs text-red-600 mt-2 font-light">{analyzeError}</p>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Watchlist */}
                    <WatchlistManager watchlist={watchlist} onAdd={addToWatchlist} onRemove={removeFromWatchlist} />

                    {/* Analysis Loading */}
                    {analyzing && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <FiRefreshCw className="h-4 w-4 animate-spin text-primary" />
                          <p className="text-sm font-light tracking-wider">Running multi-agent analysis pipeline...</p>
                        </div>
                        <LoadingSkeleton />
                      </div>
                    )}

                    {/* Latest Report Preview */}
                    {!analyzing && (
                      <ReportPreviewCard
                        report={displayReport}
                        onViewFull={() => {
                          if (displayReport) {
                            setSelectedReport(displayReport)
                            setActiveSection('history')
                          }
                        }}
                      />
                    )}
                  </div>
                )}

                {/* ======== REPORT HISTORY ======== */}
                {activeSection === 'history' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-serif font-medium tracking-wider mb-1">Report History</h2>
                      <p className="text-sm text-muted-foreground font-light tracking-wider">View and manage past analysis reports</p>
                    </div>

                    {/* Search */}
                    <div className="relative">
                      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by ticker, company name, or date..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 font-light text-sm"
                      />
                    </div>

                    {selectedReport ? (
                      <div className="space-y-4">
                        <Button variant="ghost" onClick={() => { setSelectedReport(null); setEmailStatus(null) }} className="text-xs tracking-wider text-muted-foreground">
                          <FiChevronUp className="mr-1 h-3 w-3 -rotate-90" /> Back to list
                        </Button>
                        <FullReportView
                          report={selectedReport}
                          onSendEmail={sendEmail}
                          emailSending={emailSending}
                          emailStatus={emailStatus}
                        />
                      </div>
                    ) : filteredReports.length > 0 ? (
                      <div className="space-y-3">
                        {filteredReports.map((r, i) => {
                          const stocks = Array.isArray(r?.stock_reports) ? r.stock_reports : []
                          return (
                            <Card
                              key={`${r?.report_date ?? ''}-${i}`}
                              className="border border-border shadow-none cursor-pointer hover:bg-secondary/30 transition-colors"
                              onClick={() => { setSelectedReport(r); setEmailStatus(null) }}
                            >
                              <CardContent className="p-5">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-3">
                                    <Badge variant="outline" className="text-xs font-mono">{formatDate(r?.report_date ?? '')}</Badge>
                                    <span className="text-xs text-muted-foreground font-light tracking-wider">{r?.stocks_analyzed ?? 0} stocks</span>
                                  </div>
                                  <FiChevronDown className="h-4 w-4 text-muted-foreground -rotate-90" />
                                </div>
                                <p className="text-sm font-light leading-relaxed line-clamp-2">{r?.executive_summary ?? ''}</p>
                                <div className="flex gap-2 mt-3 flex-wrap">
                                  {stocks.slice(0, 5).map((s, j) => (
                                    <Badge key={j} variant="secondary" className="text-xs font-mono">{s?.ticker ?? ''}</Badge>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    ) : (
                      <Card className="border border-border shadow-none">
                        <CardContent className="p-8 text-center">
                          <MdHistory className="h-10 w-10 mx-auto text-muted-foreground opacity-30 mb-4" />
                          <p className="text-sm font-light tracking-wider text-muted-foreground mb-2">
                            {searchQuery ? 'No reports match your search.' : 'No reports yet.'}
                          </p>
                          {!searchQuery && (
                            <Button variant="outline" onClick={() => setActiveSection('dashboard')} className="text-xs tracking-wider mt-2">
                              Go to Dashboard
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                {/* ======== SETTINGS ======== */}
                {activeSection === 'settings' && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-xl font-serif font-medium tracking-wider mb-1">Settings</h2>
                      <p className="text-sm text-muted-foreground font-light tracking-wider">Configure email delivery and scheduling</p>
                    </div>

                    {/* Email Settings */}
                    <Card className="border border-border shadow-none">
                      <CardHeader>
                        <CardTitle className="text-sm font-serif font-medium tracking-wider uppercase">Email Configuration</CardTitle>
                        <CardDescription className="text-xs font-light tracking-wider">Configure report delivery via Gmail</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <FiMail className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-light tracking-wider">Gmail Connection</span>
                          </div>
                          <Badge variant="outline" className="text-xs font-mono border-emerald-300 text-emerald-700">
                            <FiCheck className="mr-1 h-3 w-3" /> Connected
                          </Badge>
                        </div>

                        <Separator />

                        <div className="space-y-2">
                          <Label htmlFor="email-input" className="text-xs uppercase tracking-wider font-light text-muted-foreground">Recipient Email</Label>
                          <Input
                            id="email-input"
                            type="email"
                            placeholder="your@email.com"
                            value={settings.recipientEmail}
                            onChange={(e) => setSettings(prev => ({ ...prev, recipientEmail: e.target.value }))}
                            className="font-light text-sm"
                          />
                        </div>

                        <Button onClick={saveSettings} variant="outline" className="text-xs tracking-wider">
                          Save Settings
                        </Button>

                        {settingsSaved && (
                          <div className="p-3 text-xs font-light tracking-wider border border-emerald-200 bg-emerald-50 text-emerald-700">
                            <div className="flex items-center gap-2">
                              <FiCheck className="h-3 w-3" /> Settings saved successfully
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Schedule */}
                    <ScheduleSection />

                    {/* Watchlist in Settings */}
                    <WatchlistManager watchlist={watchlist} onAdd={addToWatchlist} onRemove={removeFromWatchlist} />

                    {/* Agent Info (also visible in mobile here) */}
                    <div className="md:hidden">
                      <AgentStatusPanel activeAgentId={activeAgentId} />
                    </div>
                  </div>
                )}

              </div>
            </ScrollArea>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
