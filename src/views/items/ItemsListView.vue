<template>
  <section class="list-layout">
    <aside class="sidebar">
      <input v-model.trim="query" class="input" type="search" placeholder="종목명·코드·키워드 검색" />
      <select v-model="sortKey" class="input">
        <option v-for="s in SORTS" :key="s.key" :value="s.key">{{ s.label }}</option>
      </select>
      <select v-model="capTier" class="input">
        <option value="">전체 규모</option>
        <option v-for="t in CAP_TIER_NAMES" :key="t" :value="t">{{ t }}</option>
      </select>

      <nav class="sector-nav">
        <button type="button" :class="{ active: !sector }" @click="sector = ''">
          <span>전체</span><small>{{ fmtNumber(countBySector.all) }}</small>
        </button>
        <button
          v-for="s in SECTOR_NAMES"
          :key="s"
          type="button"
          :class="{ active: sector === s }"
          :style="sector === s ? { borderLeftColor: sectorColor(s) } : {}"
          @click="sector = s"
        >
          <span>{{ SECTOR_ICONS[s] }} {{ s }}</span><small>{{ fmtNumber(countBySector[s] ?? 0) }}</small>
        </button>
      </nav>
    </aside>

    <div>
      <div class="page-head">
        <h1>{{ sector || '전체 종목' }} <small class="muted">· {{ fmtNumber(filtered.length) }}개</small></h1>
        <span class="muted small">{{ query ? `"${query}" 검색 결과` : '' }}</span>
      </div>

      <p v-if="!filtered.length" class="empty">조건에 맞는 종목이 없습니다.</p>
      <div class="card-grid">
        <ItemCard v-for="item in pageItems" :key="item.id" :item="item" />
      </div>

      <nav v-if="pageCount > 1" class="pagination">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="page === 1" @click="page = 1">«</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="page === 1" @click="page--">‹</button>
        <button
          v-for="p in pageButtons"
          :key="p"
          type="button"
          class="btn btn-sm"
          :class="p === page ? 'btn-primary' : 'btn-ghost'"
          @click="page = p"
        >
          {{ p }}
        </button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="page === pageCount" @click="page++">›</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="page === pageCount" @click="page = pageCount">»</button>
      </nav>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ItemCard from '@/components/items/ItemCard.vue'
import { CAP_TIER_NAMES, SECTOR_ICONS, SECTOR_NAMES, fmtNumber, sectorColor } from '@/utils/format'

// App 이 내려 주는 항목 데이터
const props = defineProps({ items: { type: Array, required: true } })

const route = useRoute()
const router = useRouter()

const PAGE_SIZE = 24
const SORTS = [
  { key: 'marketCap', label: '시가총액 높은 순', fn: (a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0) },
  { key: 'tradeValue', label: '거래대금 많은 순', fn: (a, b) => b.tradeValue - a.tradeValue },
  { key: 'up', label: '등락률 높은 순', fn: (a, b) => b.changeRate - a.changeRate },
  { key: 'down', label: '등락률 낮은 순', fn: (a, b) => a.changeRate - b.changeRate },
  { key: 'volatility', label: '변동률 큰 순', fn: (a, b) => b.volatility - a.volatility },
  { key: 'date', label: '최근 거래일 순', fn: (a, b) => b.date.localeCompare(a.date) },
  { key: 'name', label: '이름순', fn: (a, b) => a.name.localeCompare(b.name, 'ko') },
]

// 필터 상태는 주소(query)와 맞춰 두어 메인 페이지 링크·뒤로 가기에서도 유지된다
const sector = ref(route.query.sector ?? '')
const query = ref(route.query.q ?? '')
const sortKey = ref(route.query.sort ?? 'marketCap')
const capTier = ref(route.query.cap ?? '')
const page = ref(Number(route.query.page) || 1)

watch([sector, query, sortKey, capTier], () => (page.value = 1))
watch([sector, query, sortKey, capTier, page], () => {
  const q = { sector: sector.value, q: query.value, sort: sortKey.value, cap: capTier.value, page: page.value > 1 ? page.value : '' }
  router.replace({ query: Object.fromEntries(Object.entries(q).filter(([, v]) => v && v !== 'marketCap')) })
  window.scrollTo({ top: 0 })
})

// 업종 개수는 검색어·규모 조건이 반영된 값으로 보여 준다
const searched = computed(() => {
  const q = query.value.toLowerCase()
  return props.items.filter(
    (x) =>
      (!capTier.value || x.capTier === capTier.value) &&
      (!q || x.name.toLowerCase().includes(q) || x.code.includes(q) || x.tags.some((t) => t.toLowerCase().includes(q))),
  )
})

const countBySector = computed(() => {
  const c = { all: searched.value.length }
  for (const x of searched.value) c[x.sector] = (c[x.sector] ?? 0) + 1
  return c
})

const filtered = computed(() => {
  const list = sector.value ? searched.value.filter((x) => x.sector === sector.value) : [...searched.value]
  return list.sort(SORTS.find((s) => s.key === sortKey.value).fn)
})

// 페이지네이션 — 한 번에 24개만 그린다
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const pageItems = computed(() => filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))
const pageButtons = computed(() => {
  const start = Math.max(1, Math.min(page.value - 2, pageCount.value - 4))
  return Array.from({ length: Math.min(5, pageCount.value) }, (_, i) => start + i)
})
</script>
