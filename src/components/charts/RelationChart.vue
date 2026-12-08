<template>
  <ChartCard
    title="지표 간 관계"
    lib="ECharts · 산점도"
    :desc="`${pair.desc} · 상관계수 r = ${r.toFixed(2)} (${pair.log ? '로그 변환 기준' : '원값 기준'}) · 점을 누르면 종목 상세로 이동`"
    @download="downloadDataUrl(toImage('png'), `지표관계_${pair.label}.png`)"
  >
    <template #controls>
      <button
        v-for="p in PAIRS"
        :key="p.key"
        type="button"
        class="chip"
        :class="{ active: pairKey === p.key }"
        @click="pairKey = p.key"
      >
        {{ p.label }}
      </button>
    </template>
    <p v-if="!items.length" class="empty">조건에 맞는 종목이 없습니다.</p>
    <EChart v-else ref="echartRef" :option="option" :height="height" @point-click="onClick" />
  </ChartCard>
</template>

<script setup>
// 지표 간 관계 (ECharts) — 최대 10,000개의 점을 그리므로 Canvas 대량 렌더링(large 모드)이 되는 ECharts 를 쓴다. (F1114)
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import EChart from './EChart.vue'
import ChartCard from './ChartCard.vue'
import { groupBy, pearson } from '@/utils/stats'
import { SECTOR_NAMES } from '@/utils/preprocess'
import { downloadDataUrl, fmtKrwShort, sectorColor } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  height: { type: String, default: '380px' },
  highlightId: { type: String, default: '' }, // 강조할 종목 (게시글 첨부용)
  initialPair: { type: String, default: 'capVol' },
})

const PAIRS = [
  {
    key: 'capVol',
    label: '시가총액 × 변동률',
    desc: '규모가 큰 종목은 덜 흔들릴까? — 대형주인데 변동률이 큰 종목을 찾는다',
    x: 'marketCap', xName: '시가총액(원, 로그)', xLog: true, xFmt: fmtKrwShort,
    y: 'volatility', yName: '일일 변동률(%)', yLog: false, yFmt: (v) => `${v}%`,
    log: true,
  },
  {
    key: 'volValue',
    label: '거래량 × 거래대금',
    desc: '거래량이 많을수록 거래대금도 클까? — 가격대가 높은 종목은 위쪽으로 떨어진다',
    x: 'volume', xName: '거래량(주, 로그)', xLog: true, xFmt: fmtKrwShort,
    y: 'tradeValue', yName: '거래대금(원, 로그)', yLog: true, yFmt: fmtKrwShort,
    log: true,
  },
  {
    key: 'volChange',
    label: '변동률 × 등락률',
    desc: '장중 흔들림이 클수록 그날 결과도 극단적일까? — 부채꼴 모양이면 변동률이 등락 폭의 상한',
    x: 'volatility', xName: '일일 변동률(%)', xLog: false, xFmt: (v) => `${v}%`,
    y: 'changeRate', yName: '일중 등락률(%)', yLog: false, yFmt: (v) => `${v}%`,
    log: false,
  },
]

const pairKey = ref(props.initialPair)
const pair = computed(() => PAIRS.find((p) => p.key === pairKey.value))

const valid = computed(() => props.items.filter((x) => x[pair.value.x] > 0 || !pair.value.xLog).filter((x) => x[pair.value.y] > 0 || !pair.value.yLog))

const r = computed(() => {
  const p = pair.value
  const fx = (v) => (p.xLog ? Math.log10(v) : v)
  const fy = (v) => (p.yLog ? Math.log10(v) : v)
  return pearson(valid.value.map((x) => fx(x[p.x])), valid.value.map((x) => fy(x[p.y])))
})

const option = computed(() => {
  const p = pair.value
  const bySector = groupBy(valid.value, (x) => x.sector)
  const highlight = props.highlightId ? valid.value.find((x) => x.id === props.highlightId) : null
  const series = SECTOR_NAMES.filter((s) => bySector.has(s)).map((s) => ({
    name: s,
    type: 'scatter',
    large: true, // 점이 많을 때 한 번에 그린다
    largeThreshold: 2000,
    symbolSize: 5,
    itemStyle: { color: sectorColor(s), opacity: highlight ? 0.25 : 0.6 },
    data: bySector.get(s).map((x) => ({ value: [x[p.x], x[p.y]], id: x.id, name: x.name })),
  }))
  if (highlight) {
    series.push({
      name: highlight.name,
      type: 'effectScatter',
      symbolSize: 14,
      itemStyle: { color: '#111' },
      label: { show: true, formatter: highlight.name, position: 'top', fontWeight: 'bold' },
      data: [{ value: [highlight[p.x], highlight[p.y]], id: highlight.id, name: highlight.name }],
      z: 10,
    })
  }
  return {
    grid: { left: 72, right: 24, top: 44, bottom: 56 },
    legend: { type: 'scroll', top: 0, textStyle: { fontSize: 11 } },
    tooltip: {
      trigger: 'item',
      formatter: (prm) =>
        `<b>${prm.data.name}</b> (${prm.seriesName})<br/>${p.xName.split('(')[0]}: ${p.xFmt(prm.value[0])}<br/>${p.yName.split('(')[0]}: ${p.yFmt(prm.value[1])}`,
    },
    xAxis: {
      type: p.xLog ? 'log' : 'value',
      name: p.xName,
      nameLocation: 'middle',
      nameGap: 32,
      scale: true,
      axisLabel: { formatter: p.xFmt },
      splitLine: { lineStyle: { color: '#eef0f3' } },
    },
    yAxis: {
      type: p.yLog ? 'log' : 'value',
      name: p.yName,
      nameLocation: 'middle',
      nameGap: 52,
      scale: true,
      axisLabel: { formatter: p.yFmt },
      splitLine: { lineStyle: { color: '#eef0f3' } },
    },
    series,
  }
})

const router = useRouter()
function onClick(params) {
  if (params.data?.id) router.push({ name: 'ItemDetail', params: { itemId: params.data.id } })
}

const echartRef = ref(null)
const toImage = (type) => echartRef.value?.toImage(type) ?? null
defineExpose({ toImage, title: computed(() => `지표 간 관계 · ${pair.value.label}`) })

</script>
