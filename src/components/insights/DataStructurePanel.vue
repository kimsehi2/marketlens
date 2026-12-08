<template>
  <article class="card">
    <header class="chart-head">
      <div>
        <h3>데이터 구조와 점검 결과</h3>
        <p class="muted small">전체 {{ fmtNumber(items.length) }}개 종목 기준 · 필터와 무관</p>
      </div>
    </header>
    <div class="ds-grid">
      <div>
        <h4>필드 역할</h4>
        <table class="table compact">
          <tbody>
            <tr><th>식별</th><td>name(종목명), code(종목코드 → itemId)</td></tr>
            <tr><th>분류</th><td>업종 <small class="muted">(종목명 키워드 → 9개)</small>, 시가총액 규모 <small class="muted">(3개 구간)</small>, 캔들(양봉/음봉/보합)</td></tr>
            <tr><th>시간</th><td>date(거래일) → month 파생</td></tr>
            <tr><th>지표</th><td>open·high·low·close, volume, market_cap_krw<br /><small class="muted">+ 파생: 등락률, 변동률, 거래대금</small></td></tr>
          </tbody>
        </table>

        <h4>전처리 요약</h4>
        <ul class="small ds-list">
          <li>전체 {{ fmtNumber(report.totalLines) }}줄 · 파싱 오류 {{ report.badLines }}줄 → 사용 {{ fmtNumber(report.output) }}건</li>
          <li>결측값: {{ missingText }}</li>
          <li>제외: 식별값 없음 {{ report.dropped?.noId }} · 날짜 오류 {{ report.dropped?.badDate }} · 종가 없음 {{ report.dropped?.noPrice }} · 중복 {{ report.dropped?.duplicate }}</li>
          <li>보정: 고가/저가 순서 {{ report.fixed?.ohlc }} · 시가 채움 {{ report.fixed?.filledOpen }} · 종목코드 0 채움 {{ report.fixed?.codePadded }} · 이름 표기 통일 {{ report.fixed?.nameNormalized }}</li>
          <li>업종 키워드 표기 통일: 세미컨덕터→반도체, 케미칼→화학, 네트웍스→네트워크 등 → 키워드 없는 {{ report.noSectorKeyword }}건은 '기타·지주'</li>
        </ul>

        <h4>IQR 기준 이상치</h4>
        <table class="table compact">
          <thead><tr><th>지표</th><th class="num">Q1</th><th class="num">중앙값</th><th class="num">Q3</th><th class="num">상한</th><th class="num">이상치</th></tr></thead>
          <tbody>
            <tr v-for="r in stats.iqr" :key="r.key">
              <td>{{ r.label }}</td>
              <td class="num">{{ fmtMetric(r.key, r.q1) }}</td>
              <td class="num">{{ fmtMetric(r.key, r.median) }}</td>
              <td class="num">{{ fmtMetric(r.key, r.q3) }}</td>
              <td class="num">{{ fmtMetric(r.key, r.upper) }}</td>
              <td class="num">{{ fmtNumber(r.outliers) }}건</td>
            </tr>
          </tbody>
        </table>
        <p class="muted small">시가총액·거래대금은 오른쪽으로 긴 분포라 이상치가 많지만 실제 대형주이므로 지우지 않고, 차트에서 로그 축을 사용합니다.</p>
      </div>
      <div>
        <h4>수치 필드 상관 관계 (Pearson r)</h4>
        <CorrelationHeatmap :labels="METRICS.map((m) => m.label)" :matrix="stats.corr" height="380px" />
      </div>
    </div>
  </article>
</template>

<script setup>
// F1101 (선택) 데이터 구조 분석 화면
import { computed } from 'vue'
import CorrelationHeatmap from '@/components/charts/CorrelationHeatmap.vue'
import { dataReport, METRICS } from '@/utils/stats'
import { fmtKrwShort, fmtNumber } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  report: { type: Object, required: true },
})

const stats = computed(() => dataReport(props.items))

const missingText = computed(() => {
  const m = props.report.missing ?? {}
  const total = Object.values(m).reduce((a, b) => a + b, 0)
  if (!total) return '0건 (모든 필드)'
  return Object.entries(m)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k} ${v}건(${((v / props.report.input) * 100).toFixed(1)}%)`)
    .join(', ')
})

function fmtMetric(key, v) {
  if (key === 'changeRate' || key === 'volatility') return `${v.toFixed(2)}%`
  if (key === 'close') return fmtNumber(v)
  return fmtKrwShort(v)
}
</script>
