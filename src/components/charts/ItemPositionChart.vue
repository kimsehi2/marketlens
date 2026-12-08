<template>
  <ChartCard
    :title="`${item.sector} 업종 안에서의 위치`"
    lib="Chart.js · 가로 막대"
    :desc="`같은 업종 ${fmtNumber(peers.length)}개 종목 중 백분위 (100%에 가까울수록 상위)`"
    @download="downloadDataUrl(toImage('png'), `${item.name}_업종내위치.png`)"
  >
    <div class="chart-box" :style="{ height }">
      <Bar ref="chartRef" :data="data" :options="options" />
    </div>
    <table v-if="showTable" class="table">
      <thead>
        <tr><th>지표</th><th class="num">이 종목</th><th class="num">업종 평균</th><th class="num">업종 내 위치</th></tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.key">
          <td>{{ r.label }}</td>
          <td class="num">{{ r.fmt(r.value) }}</td>
          <td class="num">{{ r.fmt(r.avg) }}</td>
          <td class="num"><b>상위 {{ Math.max(1, Math.round(100 - r.pct)) }}%</b></td>
        </tr>
      </tbody>
    </table>
  </ChartCard>
</template>

<script setup>
// 항목 상세 시각화 (F1109) — 이 종목이 같은 업종 안에서 지표별로 어디쯤 있는지
import { computed, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import { baseOptions, chartjsToImage } from './chartjs'
import ChartCard from './ChartCard.vue'
import { mean, percentileRank } from '@/utils/stats'
import { downloadDataUrl, fmtKrwShort, fmtNumber, fmtPct, sectorColor } from '@/utils/format'

const props = defineProps({
  item: { type: Object, required: true },
  items: { type: Array, required: true },
  height: { type: String, default: '220px' },
  showTable: { type: Boolean, default: true },
})

const METRICS = [
  { key: 'marketCap', label: '시가총액', fmt: fmtKrwShort },
  { key: 'tradeValue', label: '거래대금', fmt: fmtKrwShort },
  { key: 'volume', label: '거래량', fmt: (v) => `${fmtKrwShort(v)}주` },
  { key: 'volatility', label: '변동률', fmt: (v) => `${v.toFixed(2)}%` },
  { key: 'changeRate', label: '등락률', fmt: (v) => fmtPct(v) },
]

const peers = computed(() => props.items.filter((x) => x.sector === props.item.sector))

const rows = computed(() =>
  METRICS.map((m) => {
    const vals = peers.value.map((x) => x[m.key] ?? 0)
    return { ...m, value: props.item[m.key] ?? 0, avg: mean(vals), pct: percentileRank(vals, props.item[m.key] ?? 0) }
  }),
)

const data = computed(() => ({
  labels: rows.value.map((r) => r.label),
  datasets: [
    {
      label: '업종 내 백분위',
      data: rows.value.map((r) => +r.pct.toFixed(1)),
      backgroundColor: sectorColor(props.item.sector),
      borderRadius: 6,
      barThickness: 18,
    },
  ],
}))

const options = computed(() => {
  const o = baseOptions({ horizontal: true, yTick: (v) => `${v}%` })
  o.scales.x.max = 100
  o.scales.x.title = { display: true, text: `${props.item.sector} ${peers.value.length}개 종목 중 백분위` }
  o.plugins.tooltip = { callbacks: { label: (ctx) => `백분위 ${ctx.parsed.x}% (${rows.value[ctx.dataIndex].fmt(rows.value[ctx.dataIndex].value)})` } }
  return o
})

const chartRef = ref(null)
const toImage = (type) => chartjsToImage(chartRef.value, type)
defineExpose({ toImage, title: computed(() => `${props.item.name} · ${props.item.sector} 업종 내 위치`) })
</script>
