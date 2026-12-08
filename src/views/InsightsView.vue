<template>
  <section>
    <div class="page-head">
      <div>
        <h1>마켓 인사이트</h1>
        <p class="muted">2024년 {{ fmtNumber(items.length) }}개 종목의 일별 시세를 업종·기간·규모별로 살펴봅니다.</p>
      </div>
      <span class="muted small">Chart.js · Apache ECharts</span>
    </div>

    <!-- 필터 -->
    <div class="card filters">
      <div class="filter-row">
        <span class="filter-label">업종</span>
        <div class="chips">
          <button type="button" class="chip" :class="{ active: !sectors.length }" @click="sectors = []">전체</button>
          <button
            v-for="s in SECTOR_NAMES"
            :key="s"
            type="button"
            class="chip"
            :class="{ active: sectors.includes(s) }"
            :style="sectors.includes(s) ? { background: sectorColor(s), borderColor: sectorColor(s) } : {}"
            @click="toggleSector(s)"
          >
            {{ s }}
          </button>
        </div>
      </div>
      <div class="filter-row">
        <span class="filter-label">기간</span>
        <select v-model="monthFrom" class="input input-sm">
          <option v-for="m in months" :key="m" :value="m">{{ m }}</option>
        </select>
        <span>~</span>
        <select v-model="monthTo" class="input input-sm">
          <option v-for="m in months" :key="m" :value="m">{{ m }}</option>
        </select>

        <span class="filter-label">규모</span>
        <select v-model="capTier" class="input input-sm">
          <option value="">전체</option>
          <option v-for="t in CAP_TIER_NAMES" :key="t" :value="t">{{ t }}</option>
        </select>

        <span class="filter-label">캔들</span>
        <select v-model="candle" class="input input-sm">
          <option value="">전체</option>
          <option value="양봉">양봉(상승)</option>
          <option value="음봉">음봉(하락)</option>
        </select>

        <button type="button" class="btn btn-ghost btn-sm" @click="reset">초기화</button>
      </div>
    </div>

    <!-- 요약 지표 -->
    <div class="kpis">
      <div class="kpi card">
        <span class="kpi-label">종목 수</span>
        <b class="kpi-value">{{ fmtNumber(filtered.length) }}개</b>
      </div>
      <div class="kpi card">
        <span class="kpi-label">평균 등락률</span>
        <b class="kpi-value" :class="changeClass(kpi.avgChange)">{{ fmtPct(kpi.avgChange, 3) }}</b>
      </div>
      <div class="kpi card">
        <span class="kpi-label">상승 종목 비율</span>
        <b class="kpi-value">{{ kpi.upRatio.toFixed(1) }}%</b>
      </div>
      <div class="kpi card">
        <span class="kpi-label">평균 변동률</span>
        <b class="kpi-value">{{ kpi.avgVolatility.toFixed(2) }}%</b>
      </div>
      <div class="kpi card">
        <span class="kpi-label">거래대금 합계</span>
        <b class="kpi-value">{{ fmtKrwShort(kpi.tradeValue) }}원</b>
      </div>
    </div>

    <!-- 차트: 필터가 바뀌면 filtered 가 바뀌고, 모든 차트가 함께 갱신된다 -->
    <div class="grid-2">
      <CategoryCompareChart :items="filtered" />
      <DistributionChart :items="filtered" />
    </div>
    <div class="grid-2">
      <RelationChart :items="filtered" />
      <TrendChart :items="filtered" />
    </div>

    <AiInsightPanel :items="filtered" :filter-label="filterLabel" />

    <DataStructurePanel :items="items" :report="report" />
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import CategoryCompareChart from '@/components/charts/CategoryCompareChart.vue'
import DistributionChart from '@/components/charts/DistributionChart.vue'
import RelationChart from '@/components/charts/RelationChart.vue'
import TrendChart from '@/components/charts/TrendChart.vue'
import AiInsightPanel from '@/components/insights/AiInsightPanel.vue'
import DataStructurePanel from '@/components/insights/DataStructurePanel.vue'
import { mean, sum } from '@/utils/stats'
import { CAP_TIER_NAMES, SECTOR_NAMES, changeClass, fmtKrwShort, fmtNumber, fmtPct, sectorColor } from '@/utils/format'

// App 이 내려 주는 항목 데이터와 전처리 리포트
const props = defineProps({
  items: { type: Array, required: true },
  report: { type: Object, default: () => ({}) },
})

const months = computed(() => [...new Set(props.items.map((x) => x.month))].sort())

// ---------------------------------------------------------------- 필터 상태
const sectors = ref([])
const capTier = ref('')
const candle = ref('')
const monthFrom = ref(months.value[0] ?? '')
const monthTo = ref(months.value.at(-1) ?? '')

function toggleSector(s) {
  sectors.value = sectors.value.includes(s) ? sectors.value.filter((x) => x !== s) : [...sectors.value, s]
}
function reset() {
  sectors.value = []
  capTier.value = ''
  candle.value = ''
  monthFrom.value = months.value[0]
  monthTo.value = months.value.at(-1)
}

// 필터를 적용한 항목
const filtered = computed(() => {
  const [from, to] = monthFrom.value <= monthTo.value ? [monthFrom.value, monthTo.value] : [monthTo.value, monthFrom.value]
  return props.items.filter(
    (x) =>
      (!sectors.value.length || sectors.value.includes(x.sector)) &&
      (!capTier.value || x.capTier === capTier.value) &&
      (!candle.value || x.candle === candle.value) &&
      x.month >= from &&
      x.month <= to,
  )
})

const filterLabel = computed(() =>
  [
    sectors.value.length ? sectors.value.join('·') : '전체 업종',
    `${monthFrom.value}~${monthTo.value}`,
    capTier.value || '전체 규모',
    candle.value || '',
  ]
    .filter(Boolean)
    .join(' / '),
)

const kpi = computed(() => {
  const f = filtered.value
  return {
    avgChange: mean(f, (x) => x.changeRate),
    avgVolatility: mean(f, (x) => x.volatility),
    upRatio: f.length ? (f.filter((x) => x.candle === '양봉').length / f.length) * 100 : 0,
    tradeValue: sum(f, (x) => x.tradeValue),
  }
})
</script>
