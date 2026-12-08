<template>
  <ChartCard
    title="업종별 비교"
    lib="Chart.js · 막대"
    :desc="current.desc"
    @download="downloadDataUrl(toImage('png'), `업종별비교_${current.label}.png`)"
  >
    <template #controls>
      <button
        v-for="m in METRIC_OPTIONS"
        :key="m.key"
        type="button"
        class="chip"
        :class="{ active: metric === m.key }"
        @click="metric = m.key"
      >
        {{ m.label }}
      </button>
    </template>
    <p v-if="!summary.length" class="empty">조건에 맞는 종목이 없습니다.</p>
    <div v-else class="chart-box" :style="{ height }">
      <Bar ref="chartRef" :data="data" :options="options" />
    </div>
  </ChartCard>
</template>

<script setup>
// 분류별 비교 (Chart.js) — 업종별 종목 수 또는 지표 평균을 막대로 비교한다. (F1113)
import { computed, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import { baseOptions, chartjsToImage } from './chartjs'
import ChartCard from './ChartCard.vue'
import { sectorSummary } from '@/utils/stats'
import { downloadDataUrl, fmtKrwShort, fmtNumber, fmtPct, sectorColor, UP, DOWN } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  height: { type: String, default: '320px' },
})

const METRIC_OPTIONS = [
  { key: 'count', label: '종목 수', desc: '업종별 종목 수 — 표본 크기가 다르므로 평균 비교 시 함께 확인', fmt: (v) => `${fmtNumber(v)}개` },
  { key: 'avgChange', label: '평균 등락률', desc: '업종별 평균 일중 등락률(종가-시가)/시가 — 0보다 크면 상승 우위', fmt: (v) => fmtPct(v, 3) },
  { key: 'upRatio', label: '상승 비율', desc: '업종별 양봉(종가>시가) 종목 비율 — 50% 기준선과 비교', fmt: (v) => `${v.toFixed(1)}%` },
  { key: 'avgVolatility', label: '평균 변동률', desc: '업종별 평균 일일 변동률(고가-저가)/시가 — 클수록 장중 흔들림이 큼', fmt: (v) => `${v.toFixed(2)}%` },
  { key: 'avgTradeValue', label: '평균 거래대금', desc: '업종별 평균 거래대금(종가×거래량) — 자금이 몰리는 업종', fmt: (v) => fmtKrwShort(v) },
]

const metric = ref('count')
const current = computed(() => METRIC_OPTIONS.find((m) => m.key === metric.value))

// 10,000건 → 업종 9개 요약으로 집계한 뒤 차트에 넘긴다
const summary = computed(() => {
  const rows = sectorSummary(props.items)
  return [...rows].sort((a, b) => b[metric.value] - a[metric.value])
})

const data = computed(() => {
  const values = summary.value.map((s) => s[metric.value])
  const signed = metric.value === 'avgChange'
  return {
    labels: summary.value.map((s) => s.sector),
    datasets: [
      {
        label: current.value.label,
        data: values,
        backgroundColor: signed
          ? values.map((v) => (v >= 0 ? UP : DOWN))
          : summary.value.map((s) => sectorColor(s.sector)),
        borderRadius: 6,
        maxBarThickness: 48,
      },
    ],
  }
})

const options = computed(() => {
  const fmt = current.value.fmt
  const opts = baseOptions({ yTick: (v) => fmt(v) })
  opts.plugins.tooltip = {
    callbacks: {
      label: (ctx) => {
        const s = summary.value[ctx.dataIndex]
        return [`${current.value.label}: ${fmt(ctx.parsed.y)}`, `종목 수: ${fmtNumber(s.count)}개`]
      },
    },
  }
  if (metric.value === 'avgChange') opts.scales.y.beginAtZero = false
  if (metric.value === 'upRatio') {
    opts.scales.y.beginAtZero = false
    opts.scales.y.suggestedMin = 40
    opts.scales.y.suggestedMax = 60
  }
  return opts
})

const chartRef = ref(null)
const toImage = (type) => chartjsToImage(chartRef.value, type)
defineExpose({ toImage, title: computed(() => `업종별 비교 · ${current.value.label}`) })
</script>
