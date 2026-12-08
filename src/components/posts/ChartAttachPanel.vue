<template>
  <div class="attach-panel">
    <div class="field">
      <span>차트 첨부 <small class="muted">({{ modelValue.length }}/{{ MAX }}개 첨부됨)</small></span>
    </div>

    <div v-if="modelValue.length" class="thumbs">
      <figure v-for="(a, i) in modelValue" :key="i" class="thumb">
        <img :src="a.dataUrl" :alt="a.title" />
        <figcaption>{{ a.title }}</figcaption>
        <button type="button" class="thumb-x" title="첨부 취소" @click="remove(i)">×</button>
      </figure>
    </div>

    <div class="card attach-box">
      <div class="filter-row">
        <span class="filter-label">차트</span>
        <div class="chips">
          <button v-for="c in CHARTS" :key="c.key" type="button" class="chip" :class="{ active: chartKey === c.key }" @click="chartKey = c.key">
            {{ c.label }}
          </button>
        </div>
      </div>
      <div v-if="chartKey !== 'position'" class="filter-row">
        <span class="filter-label">데이터</span>
        <div class="chips">
          <button type="button" class="chip" :class="{ active: scope === 'all' }" @click="scope = 'all'">전체 종목</button>
          <button type="button" class="chip" :class="{ active: scope === 'sector' }" @click="scope = 'sector'">{{ item.sector }}만</button>
        </div>
      </div>

      <!-- 인사이트 화면과 같은 차트 컴포넌트를 재사용한다 -->
      <ItemPositionChart v-if="chartKey === 'position'" ref="chartRef" :item="item" :items="items" :show-table="false" />
      <CategoryCompareChart v-else-if="chartKey === 'compare'" ref="chartRef" :items="scoped" />
      <RelationChart v-else-if="chartKey === 'relation'" ref="chartRef" :items="scoped" :highlight-id="item.id" />
      <TrendChart v-else-if="chartKey === 'trend'" ref="chartRef" :items="scoped" />
      <DistributionChart v-else ref="chartRef" :items="scoped" />

      <div class="form-foot">
        <span class="muted small">차트 위 버튼으로 지표를 바꾼 뒤 첨부할 수 있습니다.</span>
        <button type="button" class="btn btn-primary btn-sm" :disabled="modelValue.length >= MAX" @click="attach">📎 이 차트 첨부</button>
      </div>
    </div>
  </div>
</template>

<script setup>
// F1116 게시글에 차트 이미지 첨부 — 선택한 차트를 JPEG dataURL 로 바꿔 게시글에 담는다
import { computed, ref } from 'vue'
import CategoryCompareChart from '@/components/charts/CategoryCompareChart.vue'
import DistributionChart from '@/components/charts/DistributionChart.vue'
import ItemPositionChart from '@/components/charts/ItemPositionChart.vue'
import RelationChart from '@/components/charts/RelationChart.vue'
import TrendChart from '@/components/charts/TrendChart.vue'

const props = defineProps({
  item: { type: Object, required: true },
  items: { type: Array, required: true },
  modelValue: { type: Array, required: true }, // [{ title, dataUrl }]
})
const emit = defineEmits(['update:modelValue'])

const MAX = 3 // localStorage 용량(약 5MB)을 고려한 제한
const CHARTS = [
  { key: 'position', label: '이 종목의 업종 내 위치' },
  { key: 'compare', label: '업종별 비교' },
  { key: 'relation', label: '지표 간 관계' },
  { key: 'trend', label: '기간별 추이' },
  { key: 'distribution', label: '지표 분포' },
]
const chartKey = ref('position')
const scope = ref('all')
const scoped = computed(() => (scope.value === 'all' ? props.items : props.items.filter((x) => x.sector === props.item.sector)))

const chartRef = ref(null)

function attach() {
  const dataUrl = chartRef.value?.toImage('jpeg') // PNG 보다 용량이 작다
  if (!dataUrl) return
  const scopeLabel = chartKey.value === 'position' || scope.value === 'all' ? '' : ` (${props.item.sector})`
  emit('update:modelValue', [...props.modelValue, { title: `${chartRef.value.title}${scopeLabel}`, dataUrl }])
}

function remove(i) {
  emit('update:modelValue', props.modelValue.filter((_, idx) => idx !== i))
}
</script>
