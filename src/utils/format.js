// 여러 화면과 차트에서 함께 쓰는 포맷과 색상
import { SECTOR_NAMES } from './preprocess'

const nf = new Intl.NumberFormat('ko-KR')
export const fmtNumber = (n) => (n == null ? '-' : nf.format(Math.round(n)))
export const fmtDate = (iso) => new Date(iso).toLocaleString('ko-KR')
export const fmtDay = (iso) => new Date(iso).toLocaleDateString('ko-KR')
export const fmtWon = (n) => (n == null ? '-' : `${fmtNumber(n)}원`)

// 큰 금액: 1조 2,345억 → "1.2조", 3,456억 → "3,456억"
export function fmtKrwShort(n) {
  if (n == null) return '-'
  const abs = Math.abs(n)
  if (abs >= 1e12) return `${(n / 1e12).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}조`
  if (abs >= 1e8) return `${fmtNumber(n / 1e8)}억`
  if (abs >= 1e4) return `${fmtNumber(n / 1e4)}만`
  return fmtNumber(n)
}

// 등락률: +1.23% / -0.45%
export const fmtPct = (n, digits = 2) => (n == null ? '-' : `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`)

// 국내 증시 관례: 상승 빨강, 하락 파랑
export const UP = '#e5484d'
export const DOWN = '#3b6fe0'
export const FLAT = '#8b8d98'
export const changeColor = (n) => (n > 0 ? UP : n < 0 ? DOWN : FLAT)
export const changeClass = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat')

// 업종별 색상 (차트·배지에서 같은 업종은 항상 같은 색)
export const SECTOR_COLORS = {
  '반도체·전자': '#4f6bed',
  'IT·소프트웨어': '#0ea5b7',
  '바이오·헬스케어': '#e0569a',
  '에너지·소재': '#f59e0b',
  '산업재·모빌리티': '#7c5cdb',
  '금융·부동산': '#16a34a',
  '소비재·유통': '#ef6c35',
  '미디어·엔터': '#c04fd1',
  '기타·지주': '#64748b',
}
export const sectorColor = (s) => SECTOR_COLORS[s] ?? '#64748b'

// 업종 아이콘 (이미지 대신 이모지 사용 — 외부 이미지 라이선스 문제 없음)
export const SECTOR_ICONS = {
  '반도체·전자': '🔌',
  'IT·소프트웨어': '💻',
  '바이오·헬스케어': '🧬',
  '에너지·소재': '⚡',
  '산업재·모빌리티': '🚢',
  '금융·부동산': '🏦',
  '소비재·유통': '🛍️',
  '미디어·엔터': '🎬',
  '기타·지주': '🏢',
}

export const CAP_TIER_NAMES = ['대형주', '중형주', '소형주']
export { SECTOR_NAMES }

// dataURL → 파일 다운로드 (F1116)
export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}
