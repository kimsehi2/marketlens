<template>
  <ChartCard
    title="기간별 시장 흐름"
    lib="ECharts · 누적 막대 + 선"
    :desc="unit === 'month' ? '월별 상승·하락 종목 수와 평균 등락률' : '거래일별 상승·하락 종목 수와 평균 등락률 — 아래 슬라이더로 기간 확대'"
    @download="downloadDataUrl(toImage('png'), `기간별추이_${unit}.png`)"
  >
    <template #controls>
      <button type="button" class="chip" :class="{ active: unit === 'month' }" @click="unit = 'month'">월별</button>
      <button type="button" class="chip" :class="{ active: unit === 'day' }" @click="unit = 'day'">일별</button>
    </template>
    <p v-if="!items.length" class="empty">조건에 맞는 종목이 없습니다.</p>
    <EChart v-else ref="echartRef" :option="option" :height="height" />
  </ChartCard>
</template>

<script setup>
// 시간 흐름에 따른 추이 (ECharts) — 데이터는 종목마다 하루치뿐이므로,
// 같은 날짜(월)에 기록된 종목들을 모아 "시장 전체"의 흐름으로 집계한다. (F1114)
import { computed, ref } from 'vue'
import EChart from './EChart.vue'
import ChartCard from './ChartCard.vue'
import { periodSummary } from '@/utils/stats'
import { downloadDataUrl, fmtKrwShort, fmtPct, UP, DOWN } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  height: { type: String, default: '360px' },
})

const unit = ref('month')
const rows = computed(() => periodSummary(props.items, unit.value))

const option = computed(() => {
  const r = rows.value
  const day = unit.value === 'day'
  return {
    grid: { left: 56, right: 64, top: 48, bottom: day ? 76 : 40 },
    legend: { top: 0, data: ['상승 종목', '하락 종목', '평균 등락률'] },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (ps) => {
        const row = r[ps[0].dataIndex]
        return `<b>${row.period}</b><br/>종목 ${row.count}개 (상승 ${row.up} · 하락 ${row.down})<br/>평균 등락률 ${fmtPct(row.avgChange, 3)}<br/>평균 변동률 ${row.avgVolatility.toFixed(2)}%<br/>거래대금 합계 ${fmtKrwShort(row.tradeValue)}`
      },
    },
    xAxis: { type: 'category', data: r.map((x) => x.period), axisTick: { alignWithLabel: true } },
    yAxis: [
      { type: 'value', name: '종목 수', splitLine: { lineStyle: { color: '#eef0f3' } } },
      { type: 'value', name: '평균 등락률(%)', axisLabel: { formatter: (v) => `${v}%` }, splitLine: { show: false } },
    ],
    dataZoom: day ? [{ type: 'slider', bottom: 16, height: 20 }, { type: 'inside' }] : [],
    series: [
      { name: '상승 종목', type: 'bar', stack: 'cnt', itemStyle: { color: UP, opacity: 0.75 }, data: r.map((x) => x.up) },
      { name: '하락 종목', type: 'bar', stack: 'cnt', itemStyle: { color: DOWN, opacity: 0.75 }, data: r.map((x) => x.down) },
      {
        name: '평균 등락률',
        type: 'line',
        yAxisIndex: 1,
        symbolSize: day ? 3 : 7,
        itemStyle: { color: '#111827' },
        lineStyle: { width: day ? 1 : 2 },
        data: r.map((x) => +x.avgChange.toFixed(3)),
        markLine: { silent: true, symbol: 'none', lineStyle: { type: 'dashed', color: '#9ca3af' }, data: [{ yAxis: 0 }] },
      },
    ],
  }
})

const echartRef = ref(null)
const toImage = (type) => echartRef.value?.toImage(type) ?? null
defineExpose({ toImage, title: computed(() => `기간별 시장 흐름 · ${unit.value === 'month' ? '월별' : '일별'}`) })
</script>
