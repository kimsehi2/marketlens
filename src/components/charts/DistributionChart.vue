<template>
  <ChartCard
    title="지표 분포"
    lib="Chart.js · 히스토그램"
    :desc="`${cur.desc} · 중앙값 ${cur.fmt(median)}`"
    @download="downloadDataUrl(toImage('png'), `분포_${cur.label}.png`)"
  >
    <template #controls>
      <button v-for="m in METRICS" :key="m.key" type="button" class="chip" :class="{ active: metric === m.key }" @click="metric = m.key">
        {{ m.label }}
      </button>
    </template>
    <p v-if="!items.length" class="empty">조건에 맞는 종목이 없습니다.</p>
    <div v-else class="chart-box" :style="{ height }">
      <Bar ref="chartRef" :data="data" :options="options" />
    </div>
  </ChartCard>
</template>

<script setup>
// 지표 분포 (Chart.js) — 구간별 종목 수를 미리 집계해 30여 개 막대만 그린다.
import { computed, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import { baseOptions, chartjsToImage } from './chartjs'
import ChartCard from './ChartCard.vue'
import { histogram, quantile } from '@/utils/stats'
import { downloadDataUrl, fmtNumber, UP, DOWN, FLAT } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  height: { type: String, default: '300px' },
})

const METRICS = [
  { key: 'changeRate', label: '등락률', desc: '일중 등락률 분포 — 0을 중심으로 좌우 대칭인지 확인', range: { min: -5, max: 5, step: 0.25 }, fmt: (v) => `${v.toFixed(2)}%` },
  { key: 'volatility', label: '변동률', desc: '일일 변동률 분포 — 대부분 몇 % 안에서 움직이는지 확인', range: { min: 0, max: 12.5, step: 0.5 }, fmt: (v) => `${v.toFixed(2)}%` },
]
const metric = ref('changeRate')
const cur = computed(() => METRICS.find((m) => m.key === metric.value))

const values = computed(() => props.items.map((x) => x[metric.value]))
const median = computed(() => quantile([...values.value].sort((a, b) => a - b), 0.5))
const bins = computed(() => histogram(values.value, cur.value.range))

const data = computed(() => ({
  labels: bins.value.map((b) => `${b.lo}`),
  datasets: [
    {
      label: '종목 수',
      data: bins.value.map((b) => b.count),
      backgroundColor: bins.value.map((b) =>
        metric.value !== 'changeRate' ? '#7c5cdb' : b.hi <= 0 ? DOWN : b.lo >= 0 ? UP : FLAT,
      ),
      barPercentage: 1,
      categoryPercentage: 0.95,
    },
  ],
}))

const options = computed(() => {
  const o = baseOptions({ xTitle: `${cur.value.label}(%) 구간 시작값`, yTitle: '종목 수' })
  o.plugins.tooltip = {
    callbacks: {
      title: (ctx) => {
        const b = bins.value[ctx[0].dataIndex]
        return `${b.lo}% ~ ${b.hi}%`
      },
      label: (ctx) => `${fmtNumber(ctx.parsed.y)}개 종목`,
    },
  }
  return o
})

const chartRef = ref(null)
const toImage = (type) => chartjsToImage(chartRef.value, type)
defineExpose({ toImage, title: computed(() => `지표 분포 · ${cur.value.label}`) })
</script>
