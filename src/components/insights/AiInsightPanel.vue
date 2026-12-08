<template>
  <article class="card ai-panel">
    <header class="chart-head">
      <div>
        <h3>✨ AI 시각화 분석</h3>
        <p class="muted small">
          현재 필터 조건의 <b>집계 결과</b>(업종별·월별·규모별 평균, 상관계수)만 GMS로 보냅니다. 원본 {{ fmtNumber(items.length) }}건은 보내지 않습니다.
        </p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" :disabled="loading || !items.length || !hasGmsKey" @click="analyze">
        {{ result ? '다시 분석' : 'AI 분석' }}
      </button>
    </header>

    <p v-if="!hasGmsKey" class="alert">.env 에 GMS_KEY 를 설정하면 AI 분석을 사용할 수 있습니다.</p>
    <LoadingSpinner v-else-if="loading" message="AI가 차트를 읽고 있어요..." />
    <p v-else-if="error" class="alert">{{ error }}</p>
    <p v-else-if="!result" class="muted small">버튼을 누르면 현재 대시보드의 특징과 인사이트를 요약합니다.</p>

    <template v-if="result && !loading">
      <div class="ai-grid">
        <section v-for="col in COLUMNS" :key="col.key" class="ai-col" :style="{ borderTopColor: col.color }">
          <h4>{{ col.title }}</h4>
          <ul>
            <li v-for="(t, i) in result[col.key]" :key="i">{{ t }}</li>
          </ul>
        </section>
      </div>
      <p class="muted small">분석 기준: {{ analyzedLabel }} · 모델 {{ GMS_MODEL }}</p>
    </template>

    <details class="small">
      <summary>AI에게 보내는 집계 데이터 보기</summary>
      <pre class="payload">{{ JSON.stringify(payload, null, 1) }}</pre>
    </details>
  </article>
</template>

<script setup>
// F1117 AI 기반 시각화 분석
import { computed, ref } from 'vue'
import { chat, GMS_MODEL, hasGmsKey } from '@/api/gms'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import { groupBy, mean, pearson, periodSummary, sectorSummary } from '@/utils/stats'
import { fmtNumber } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  filterLabel: { type: String, default: '전체' },
})

const COLUMNS = [
  { key: 'features', title: '핵심 특징', color: '#4f6bed' },
  { key: 'insights', title: '인사이트', color: '#6c5ce7' },
  { key: 'cautions', title: '해석할 때 주의할 점', color: '#f59e0b' },
]

const r2 = (n) => Math.round(n * 100) / 100

// 차트에 쓰인 것과 같은 집계 결과만 추려서 보낸다 (크레딧 절약)
const payload = computed(() => {
  const items = props.items
  const tiers = groupBy(items, (x) => x.capTier)
  const log = (v) => Math.log10(Math.max(v, 1))
  return {
    조건: props.filterLabel,
    종목수: items.length,
    전체: {
      평균등락률: r2(mean(items, (x) => x.changeRate)),
      평균변동률: r2(mean(items, (x) => x.volatility)),
      상승비율: r2((items.filter((x) => x.candle === '양봉').length / (items.length || 1)) * 100),
      평균거래대금_억원: Math.round(mean(items, (x) => x.tradeValue) / 1e8),
    },
    업종별: sectorSummary(items).map((s) => ({
      업종: s.sector,
      종목수: s.count,
      평균등락률: r2(s.avgChange),
      상승비율: r2(s.upRatio),
      평균변동률: r2(s.avgVolatility),
      평균거래대금_억원: Math.round(s.avgTradeValue / 1e8),
    })),
    규모별: [...tiers.entries()].map(([k, g]) => ({
      규모: k,
      종목수: g.length,
      평균변동률: r2(mean(g, (x) => x.volatility)),
      평균등락률: r2(mean(g, (x) => x.changeRate)),
    })),
    월별: periodSummary(items, 'month').map((m) => ({
      월: m.period,
      종목수: m.count,
      상승: m.up,
      하락: m.down,
      평균등락률: r2(m.avgChange),
    })),
    상관계수: {
      로그시가총액_변동률: r2(pearson(items.map((x) => log(x.marketCap ?? 1)), items.map((x) => x.volatility))),
      로그거래량_로그거래대금: r2(pearson(items.map((x) => log(x.volume)), items.map((x) => log(x.tradeValue)))),
      변동률_등락률절댓값: r2(pearson(items.map((x) => x.volatility), items.map((x) => Math.abs(x.changeRate)))),
    },
  }
})

const SYSTEM = `당신은 주식 시장 데이터 시각화를 해설하는 애널리스트입니다.
입력은 가상의 국내 주식 일별 시세 데이터(종목당 하루치)를 업종·월·규모별로 집계한 JSON입니다.
등락률은 (종가-시가)/시가, 변동률은 (고가-저가)/시가입니다.
수치를 근거로 들어 한국어로 답하고, 투자 권유는 하지 마세요.
반드시 다음 JSON 형식으로만 답하세요:
{"features": [문장 3개], "insights": [문장 3개], "cautions": [문장 2~3개]}
각 문장은 80자 이내로 쓰세요.`

const result = ref(null)
const loading = ref(false)
const error = ref('')
const analyzedLabel = ref('')
const cache = new Map() // 같은 조건을 다시 분석할 때는 요청하지 않는다

async function analyze() {
  const body = JSON.stringify(payload.value)
  error.value = ''
  if (cache.has(body) && !result.value) {
    result.value = cache.get(body)
    return
  }
  loading.value = true
  try {
    const res = await chat(
      [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: body },
      ],
      { json: true },
    )
    const clean = Object.fromEntries(COLUMNS.map((c) => [c.key, Array.isArray(res[c.key]) ? res[c.key].map(String) : []]))
    cache.set(body, clean)
    result.value = clean
    analyzedLabel.value = `${props.filterLabel} · ${fmtNumber(props.items.length)}개 종목`
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>
