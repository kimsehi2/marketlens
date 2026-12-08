<template>
  <div class="sector-grid">
    <RouterLink
      v-for="s in summary"
      :key="s.sector"
      :to="{ name: 'ItemsList', query: { sector: s.sector } }"
      class="sector-card card"
      :style="{ '--c': sectorColor(s.sector) }"
    >
      <span class="sector-icon">{{ SECTOR_ICONS[s.sector] }}</span>
      <b>{{ s.sector }}</b>
      <span class="muted small">{{ fmtNumber(s.count) }}개 종목</span>
      <span class="small">
        상승 비율 <b :class="s.upRatio >= 50 ? 'up' : 'down'">{{ s.upRatio.toFixed(1) }}%</b>
      </span>
      <span class="bar"><span :style="{ width: `${s.upRatio}%` }"></span></span>
    </RouterLink>
  </div>
</template>

<script setup>
// 메인 페이지 — 업종별 종목 (F1104)
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { sectorSummary } from '@/utils/stats'
import { SECTOR_ICONS, fmtNumber, sectorColor } from '@/utils/format'

const props = defineProps({ items: { type: Array, required: true } })
const summary = computed(() => sectorSummary(props.items))
</script>
