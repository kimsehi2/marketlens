// F1101 · F1102 — 데이터 구조 정의와 전처리
//
// [F1101] 필드 역할 (finance_economy.jsonl, 한 줄 = 한 종목의 하루 시세)
//   식별 : name(종목명), code(6자리 종목코드 → itemId 로 사용)
//   분류 : 원본에 분류 필드가 없어 직접 정의
//          - sector  : 종목명에 들어 있는 업종 키워드 → 8개 업종 + 기타
//          - capTier : market_cap_krw 구간 → 대형주 / 중형주 / 소형주
//          - candle  : 시가 대비 종가 → 양봉 / 음봉 / 보합
//   시간 : date(거래일, 2023-12-29 ~ 2024-12-30) → month(YYYY-MM) 파생
//   지표 : open, high, low, close, volume, market_cap_krw
//          + 파생 changeRate(일중 등락률 %), volatility(일일 변동률 %), tradeValue(거래대금 원)

// ---------------------------------------------------------------- 업종 사전
// 종목명은 "키워드 2개 + 회사 형태"로 이루어져 있다. (예: 바이오텍모빌리티 지주)
// 같은 뜻인데 표기가 다른 키워드(세미컨덕터/반도체, 케미칼/화학 …)는 하나의 표준 키워드로 묶는다.
export const SECTORS = [
  {
    key: '반도체·전자',
    keywords: { 반도체: ['반도체', '세미컨덕터'], 전자: ['전자'], 센서: ['센서'], 모듈: ['모듈'], 디스플레이: ['디스플레이'], 마이크로: ['마이크로'], 나노: ['나노'], 케이블: ['케이블'] },
  },
  {
    key: 'IT·소프트웨어',
    keywords: { 네트워크: ['네트워크', '네트웍스'], 데이터: ['데이터'], 디지털: ['디지털'], IT: ['아이티'], 시스템: ['시스템'], 보안: ['시큐리티'], 클라우드: ['클라우드'], 소프트웨어: ['소프트'], 정보: ['인포메이션'], 테크: ['테크놀로지', '테크'], 솔루션: ['솔루션'] },
  },
  {
    key: '바이오·헬스케어',
    keywords: { 바이오: ['바이오사이언스', '바이오로직스', '바이오텍', '바이오팜', '바이오'], 메디컬: ['메디'], 제약: ['제약'], 헬스: ['헬스'], 케어: ['케어'], 리서치: ['리서치'] },
  },
  {
    key: '에너지·소재',
    keywords: { 에너지: ['에너지', '파워'], 친환경: ['에코', '그린'], 신재생: ['윈드', '솔라'], 석유가스: ['오일', '가스'], 배터리: ['배터리'], 화학: ['화학', '케미칼'], 소재: ['머티리얼즈', '소재', '카본'], 철강금속: ['메탈', '스틸'] },
  },
  {
    key: '산업재·모빌리티',
    keywords: { 모빌리티: ['모빌리티'], 항공: ['항공'], 조선: ['조선'], 중공업: ['중공업'], 건설: ['건설', '엔지니어링', '하우징'], 자동차: ['오토', '모터스'], 로봇: ['로보틱스'], 물류: ['로직스'] },
  },
  {
    key: '금융·부동산',
    keywords: { 증권: ['증권'], 금융: ['금융'], 리츠: ['리츠'], 부동산: ['프라퍼티'], 렌탈: ['렌탈'] },
  },
  {
    key: '소비재·유통',
    keywords: { 유통: ['리테일', '유통'], 식품: ['식품'], 화장품: ['코스메틱'], 생활용품: ['생활건강'] },
  },
  {
    key: '미디어·엔터',
    keywords: { 엔터: ['엔터'], 문화: ['컬쳐'], 게임: ['게임즈'], 영상: ['픽처스'], 미디어: ['미디어'] },
  },
]
export const ETC_SECTOR = '기타·지주'
export const SECTOR_NAMES = [...SECTORS.map((s) => s.key), ETC_SECTOR]

// 표기(variant) → { sector, tag } 사전. 긴 표기부터 찾아야 '바이오텍'이 '바이오'+'텍'으로 쪼개지지 않는다.
const VARIANTS = SECTORS.flatMap((s) =>
  Object.entries(s.keywords).flatMap(([tag, variants]) => variants.map((v) => ({ v, tag, sector: s.key }))),
).sort((a, b) => b.v.length - a.v.length)

// 종목명에서 업종 키워드를 등장 순서대로 찾는다.
export function findKeywords(name) {
  const head = name.split(' ')[0]
  const found = []
  let i = 0
  while (i < head.length) {
    const hit = VARIANTS.find(({ v }) => head.startsWith(v, i))
    if (hit) {
      found.push(hit)
      i += hit.v.length
    } else i += 1
  }
  return found
}

// 회사 형태 표기 통일: (주) · 주식회사 · ㈜ → ㈜
const SUFFIX_ALIAS = { '(주)': '㈜', 주식회사: '㈜', '주)': '㈜' }

// ---------------------------------------------------------------- 시가총액 구간
// 원본 시가총액은 수백억 ~ 천조 원대(가상 데이터)이므로 국내 관행 대신 데이터 분포에 맞춘 고정 기준을 쓴다.
// 50조 이상 ≈ 상위 30%, 5조 미만 ≈ 하위 35%
export const CAP_TIERS = [
  { key: '대형주', min: 50e12 },
  { key: '중형주', min: 5e12 },
  { key: '소형주', min: 0 },
]
export const capTierOf = (cap) => (cap == null ? '미분류' : CAP_TIERS.find((t) => cap >= t.min).key)

// ---------------------------------------------------------------- 파싱
// 한 줄 = JSON 객체 1개 → 객체 배열. report 를 넘기면 읽지 못한 줄 수를 기록한다.
export function parseJsonl(text, report = {}) {
  const rows = []
  report.totalLines = 0
  report.badLines = 0
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    report.totalLines += 1
    try {
      const obj = JSON.parse(line)
      if (obj && typeof obj === 'object') rows.push(obj)
      else report.badLines += 1
    } catch {
      report.badLines += 1
    }
  }
  return rows
}

// ---------------------------------------------------------------- 정제 도우미
const NUM_FIELDS = ['open', 'high', 'low', 'close', 'volume', 'market_cap_krw']

// "83,670", "83670원", 83670 → 83670 / 빈 값·음수·숫자가 아닌 값 → null
function toNumber(v) {
  if (v == null || v === '') return null
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[,\s원주]/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : null
}

// 2024-04-30 / 2024/04/30 / 2024.04.30 / 20240430 → 2024-04-30
function normalizeDate(v) {
  if (v == null) return null
  const m = String(v).trim().match(/^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/)
  if (!m) return null
  const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  const d = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso
}

function normalizeName(v) {
  if (typeof v !== 'string') return null
  let name = v.replace(/\s+/g, ' ').trim()
  for (const [alias, std] of Object.entries(SUFFIX_ALIAS)) name = name.replace(alias, std)
  return name || null
}

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d

// ---------------------------------------------------------------- 전처리
// 원본 객체 배열 → 화면에서 쓸 항목 배열. report 에 처리 내역을 기록한다.
export function preprocess(rows, report = {}) {
  const r = Object.assign(report, {
    input: rows.length,
    missing: Object.fromEntries(['name', 'code', 'date', ...NUM_FIELDS].map((f) => [f, 0])),
    dropped: { noId: 0, badDate: 0, noPrice: 0, duplicate: 0 },
    fixed: { ohlc: 0, filledOpen: 0, filledHighLow: 0, codePadded: 0, nameNormalized: 0 },
    noSectorKeyword: 0,
  })

  const seen = new Set()
  const items = []

  for (const row of rows) {
    // 1) 결측값 개수 집계
    for (const f of Object.keys(r.missing)) {
      if (row[f] == null || row[f] === '' || (NUM_FIELDS.includes(f) && toNumber(row[f]) == null)) r.missing[f] += 1
    }

    // 2) 식별 필드: 이름 공백·회사 형태 표기 통일, 종목코드는 6자리 문자열
    const name = normalizeName(row.name)
    if (name && name !== row.name) r.fixed.nameNormalized += 1
    let code = row.code == null ? '' : String(row.code).replace(/\D/g, '')
    if (code && code.length < 6) {
      code = code.padStart(6, '0')
      r.fixed.codePadded += 1
    }
    if (!name || code.length !== 6) {
      r.dropped.noId += 1
      continue
    }

    // 3) 시간 필드: 여러 날짜 표기를 YYYY-MM-DD 로
    const date = normalizeDate(row.date)
    if (!date) {
      r.dropped.badDate += 1
      continue
    }

    // 4) 지표 필드: 종가가 없으면 분석이 불가능하므로 제외, 나머지는 보정
    let [open, high, low, close, volume, cap] = NUM_FIELDS.map((f) => toNumber(row[f]))
    if (close == null || close === 0) {
      r.dropped.noPrice += 1
      continue
    }
    if (open == null || open === 0) {
      open = close
      r.fixed.filledOpen += 1
    }
    if (high == null || low == null) {
      high ??= Math.max(open, close)
      low ??= Math.min(open, close)
      r.fixed.filledHighLow += 1
    }
    // 고가는 시가·종가·저가 이상, 저가는 그 이하여야 한다
    const hi = Math.max(high, open, close, low)
    const lo = Math.min(low, open, close, high)
    if (hi !== high || lo !== low) r.fixed.ohlc += 1
    high = hi
    low = lo

    // 5) 중복 제거: 같은 종목·같은 날짜는 처음 것만
    const key = `${code}|${date}`
    if (seen.has(key)) {
      r.dropped.duplicate += 1
      continue
    }
    seen.add(key)

    // 6) 분류 파생
    const keywords = findKeywords(name)
    const sector = keywords[0]?.sector ?? ETC_SECTOR
    if (!keywords.length) r.noSectorKeyword += 1
    const tags = [...new Set(keywords.map((k) => k.tag))]

    items.push({
      id: code,
      code,
      name,
      date,
      month: date.slice(0, 7),
      open,
      high,
      low,
      close,
      volume: volume ?? 0,
      marketCap: cap,
      sector,
      tags,
      capTier: capTierOf(cap),
      changeRate: round(((close - open) / open) * 100), // 일중 등락률(%) — 전일 종가가 없어 시가 기준
      volatility: round(((high - low) / open) * 100), // 일일 변동률(%) — 데이터 README 의 정의
      tradeValue: close * (volume ?? 0), // 거래대금(원)
      candle: close > open ? '양봉' : close < open ? '음봉' : '보합',
    })
  }

  r.output = items.length
  return items
}
