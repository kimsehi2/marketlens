<template>
  <article class="card">
    <header class="chart-head">
      <h3>🏆 TOP {{ n }}</h3>
      <div class="chips">
        <button v-for="t in TABS" :key="t.key" type="button" class="chip" :class="{ active: tab === t.key }" @click="tab = t.key">{{ t.label }}</button>
      </div>
    </header>
    <ol class="ranking">
      <li v-for="(x, i) in ranked" :key="x.id">
        <RouterLink :to="{ name: 'ItemDetail', params: { itemId: x.id } }">
          <span class="rank" :class="{ top3: i < 3 }">{{ i + 1 }}</span>
          <span class="rank-name">{{ x.name }} <small class="muted">{{ x.sector }}</small></span>
          <span class="rank-value" :class="cur.colored ? changeClass(x.changeRate) : ''">{{ cur.fmt(x) }}</span>
        </RouterLink>
      </li>
    </ol>
  </article>
</template>

<script setup>
// 메인 페이지 — 주요 종목 TOP N (F1104)
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { changeClass, fmtKrwShort, fmtPct } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  n: { type: Number, default: 7 },
})

const TABS = [
  { key: 'cap', label: '시가총액', sort: (a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0), fmt: (x) => `${fmtKrwShort(x.marketCap)}원` },
  { key: 'value', label: '거래대금', sort: (a, b) => b.tradeValue - a.tradeValue, fmt: (x) => `${fmtKrwShort(x.tradeValue)}원` },
  { key: 'up', label: '상승률', sort: (a, b) => b.changeRate - a.changeRate, fmt: (x) => fmtPct(x.changeRate), colored: true },
  { key: 'down', label: '하락률', sort: (a, b) => a.changeRate - b.changeRate, fmt: (x) => fmtPct(x.changeRate), colored: true },
]
const tab = ref('cap')
const cur = computed(() => TABS.find((t) => t.key === tab.value))
const ranked = computed(() => [...props.items].sort(cur.value.sort).slice(0, props.n))
</script>
