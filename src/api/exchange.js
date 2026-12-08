// F1119 외부 API — Frankfurter 환율 API (유럽중앙은행 기준환율, API Key 불필요)
// https://frankfurter.dev  ·  날짜를 넣으면 그날의 환율, 'latest' 면 최신 환율
import axios from 'axios'

const BASE = 'https://api.frankfurter.dev/v1'
export const CURRENCIES = [
  { code: 'USD', name: '미국 달러', symbol: '$', digits: 2 },
  { code: 'EUR', name: '유로', symbol: '€', digits: 2 },
  { code: 'JPY', name: '일본 엔', symbol: '¥', digits: 0 },
  { code: 'CNY', name: '중국 위안', symbol: '¥', digits: 2 },
]

const cache = new Map() // 같은 날짜는 한 번만 요청

// date: 'YYYY-MM-DD' | 'latest' → { date, rates: { USD: 0.00072, ... } } (1원당 외화)
export async function getKrwRates(date = 'latest') {
  if (cache.has(date)) return cache.get(date)
  const req = axios
    .get(`${BASE}/${date}`, { params: { base: 'KRW', symbols: CURRENCIES.map((c) => c.code).join(',') }, timeout: 10000 })
    .then(({ data }) => ({ date: data.date, rates: data.rates }))
  cache.set(date, req)
  try {
    return await req
  } catch (e) {
    cache.delete(date)
    throw new Error(`환율 정보를 불러오지 못했습니다: ${e.message}`)
  }
}
