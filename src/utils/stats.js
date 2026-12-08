// 집계·통계 도우미 — 10,000건을 차트에 그대로 넘기지 않고, 여기서 집계한 결과만 넘긴다. (NF1104)
import { SECTOR_NAMES } from './preprocess'

export const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + f(x), 0)
export const mean = (arr, f = (x) => x) => (arr.length ? sum(arr, f) / arr.length : 0)

// 정렬된 배열의 분위수 (선형 보간)
export function quantile(sorted, q) {
  if (!sorted.length) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function iqrStats(values) {
  const s = [...values].sort((a, b) => a - b)
  const q1 = quantile(s, 0.25)
  const q3 = quantile(s, 0.75)
  const iqr = q3 - q1
  const lower = q1 - 1.5 * iqr
  const upper = q3 + 1.5 * iqr
  return { q1, median: quantile(s, 0.5), q3, lower, upper, outliers: s.filter((v) => v < lower || v > upper).length }
}

// 피어슨 상관계수
export function pearson(xs, ys) {
  const n = xs.length
  if (n < 2) return 0
  const mx = mean(xs)
  const my = mean(ys)
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx
    const dy = ys[i] - my
    sxy += dx * dy
    sxx += dx * dx
    syy += dy * dy
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0
}

export function groupBy(arr, keyFn) {
  const map = new Map()
  for (const x of arr) {
    const k = keyFn(x)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(x)
  }
  return map
}

// 업종별 요약 — 분류별 비교 차트, AI 분석, 메인 페이지가 함께 쓴다
export function sectorSummary(items) {
  const groups = groupBy(items, (x) => x.sector)
  return SECTOR_NAMES.filter((s) => groups.has(s)).map((sector) => {
    const g = groups.get(sector)
    return {
      sector,
      count: g.length,
      avgChange: mean(g, (x) => x.changeRate),
      avgVolatility: mean(g, (x) => x.volatility),
      avgTradeValue: mean(g, (x) => x.tradeValue),
      avgMarketCap: mean(g, (x) => x.marketCap ?? 0),
      upRatio: (g.filter((x) => x.candle === '양봉').length / g.length) * 100,
    }
  })
}

// 기간(일·월)별 요약 — 추이 차트용
export function periodSummary(items, unit = 'month') {
  const groups = groupBy(items, (x) => (unit === 'month' ? x.month : x.date))
  return [...groups.keys()].sort().map((period) => {
    const g = groups.get(period)
    return {
      period,
      count: g.length,
      up: g.filter((x) => x.candle === '양봉').length,
      down: g.filter((x) => x.candle === '음봉').length,
      avgChange: mean(g, (x) => x.changeRate),
      avgVolatility: mean(g, (x) => x.volatility),
      tradeValue: sum(g, (x) => x.tradeValue),
    }
  })
}

// 값 배열에서 value 의 백분위(0~100, 클수록 상위)
export function percentileRank(values, value) {
  if (!values.length) return 0
  const below = values.filter((v) => v < value).length
  const equal = values.filter((v) => v === value).length
  return ((below + equal / 2) / values.length) * 100
}

// 히스토그램 구간 집계
export function histogram(values, { min, max, step }) {
  const bins = []
  for (let lo = min; lo < max; lo += step) bins.push({ lo: +lo.toFixed(4), hi: +(lo + step).toFixed(4), count: 0 })
  for (const v of values) {
    const idx = Math.min(bins.length - 1, Math.max(0, Math.floor((v - min) / step)))
    bins[idx].count += 1
  }
  return bins
}

// 데이터 점검 리포트 (F1101 화면, README 용) — 상관계수와 IQR 이상치
export const METRICS = [
  { key: 'close', label: '종가' },
  { key: 'volume', label: '거래량' },
  { key: 'marketCap', label: '시가총액' },
  { key: 'tradeValue', label: '거래대금' },
  { key: 'changeRate', label: '등락률' },
  { key: 'volatility', label: '변동률' },
]

export function dataReport(items) {
  const cols = Object.fromEntries(METRICS.map((m) => [m.key, items.map((x) => x[m.key] ?? 0)]))
  const corr = METRICS.map((a) => METRICS.map((b) => pearson(cols[a.key], cols[b.key])))
  const iqr = METRICS.map((m) => ({ ...m, ...iqrStats(cols[m.key]) }))
  return { corr, iqr }
}
