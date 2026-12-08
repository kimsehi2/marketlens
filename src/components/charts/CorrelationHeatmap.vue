<template>
  <EChart ref="echartRef" :option="option" :height="height" />
</template>

<script setup>
// 수치 필드 간 상관 관계 히트맵 (ECharts) — 데이터 점검용 (F1101)
import { computed, ref } from 'vue'
import EChart from './EChart.vue'

const props = defineProps({
  labels: { type: Array, required: true },
  matrix: { type: Array, required: true }, // n×n 피어슨 상관계수
  height: { type: String, default: '340px' },
})

const option = computed(() => {
  const data = []
  props.matrix.forEach((row, i) => row.forEach((v, j) => data.push([j, i, +v.toFixed(2)])))
  return {
    grid: { left: 72, right: 16, top: 8, bottom: 72 },
    tooltip: { formatter: (p) => `${props.labels[p.value[1]]} × ${props.labels[p.value[0]]}<br/>r = ${p.value[2]}` },
    xAxis: { type: 'category', data: props.labels, axisLabel: { rotate: 30 }, splitArea: { show: true } },
    yAxis: { type: 'category', data: props.labels, splitArea: { show: true } },
    visualMap: {
      min: -1,
      max: 1,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemHeight: 140,
      inRange: { color: ['#3b6fe0', '#f5f6f8', '#e5484d'] },
    },
    series: [{ type: 'heatmap', data, label: { show: true, fontSize: 11 } }],
  }
})

const echartRef = ref(null)
defineExpose({ toImage: (type) => echartRef.value?.toImage(type) ?? null })
</script>
