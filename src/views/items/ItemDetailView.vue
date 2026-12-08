<template>
  <section>
    <p v-if="!item" class="empty">종목을 찾을 수 없습니다. <RouterLink :to="{ name: 'ItemsList' }">목록으로</RouterLink></p>
    <template v-else>
      <div class="page-head">
        <div>
          <p class="crumb"><RouterLink :to="{ name: 'ItemsList', query: { sector: item.sector } }">{{ item.sector }}</RouterLink> › {{ item.code }}</p>
          <h1>{{ item.name }}</h1>
        </div>
        <RouterLink :to="{ name: 'PostWrite', params: { itemId: item.id } }" class="btn btn-primary">✍️ 토론 글 쓰기</RouterLink>
      </div>

      <div class="detail-top">
        <article class="card quote">
          <div class="item-top">
            <SectorBadge :sector="item.sector" />
            <span class="muted small">{{ item.capTier }} · 거래일 {{ item.date }}</span>
          </div>
          <div class="quote-price">
            <b>{{ fmtWon(item.close) }}</b>
            <span :class="changeClass(item.changeRate)">
              {{ item.changeRate > 0 ? '▲' : item.changeRate < 0 ? '▼' : '' }} {{ fmtWon(Math.abs(item.close - item.open)) }} ({{ fmtPct(item.changeRate) }})
            </span>
          </div>
          <p class="muted small">등락은 전일 종가가 없어 당일 시가 대비로 계산합니다.</p>
          <div class="tags">
            <span v-for="t in item.tags" :key="t" class="tag">#{{ t }}</span>
          </div>
        </article>

        <!-- 일봉 한 개를 SVG 로 직접 그린다 -->
        <article class="card candle-card">
          <svg viewBox="0 0 220 180" class="candle-svg" role="img" :aria-label="`${item.candle} 캔들`">
            <line :x1="60" :x2="60" :y1="y(item.high)" :y2="y(item.low)" :stroke="candleColor" stroke-width="2" />
            <rect x="40" :y="Math.min(y(item.open), y(item.close))" width="40" :height="Math.max(2, Math.abs(y(item.open) - y(item.close)))" :fill="candleColor" rx="2" />
            <text v-for="p in candleLabels" :key="p.label" x="96" :y="y(p.value) + 4" class="candle-label">{{ p.label }} {{ fmtNumber(p.value) }}</text>
          </svg>
          <p class="center small"><b :class="changeClass(item.changeRate)">{{ item.candle }}</b> · 변동폭 {{ fmtWon(item.high - item.low) }}</p>
        </article>

        <article class="card">
          <dl class="spec">
            <div><dt>시가</dt><dd>{{ fmtWon(item.open) }}</dd></div>
            <div><dt>고가</dt><dd class="up">{{ fmtWon(item.high) }}</dd></div>
            <div><dt>저가</dt><dd class="down">{{ fmtWon(item.low) }}</dd></div>
            <div><dt>종가</dt><dd>{{ fmtWon(item.close) }}</dd></div>
            <div><dt>거래량</dt><dd>{{ fmtNumber(item.volume) }}주</dd></div>
            <div><dt>거래대금</dt><dd>{{ fmtKrwShort(item.tradeValue) }}원</dd></div>
            <div><dt>시가총액</dt><dd>{{ fmtKrwShort(item.marketCap) }}원</dd></div>
            <div><dt>일일 변동률</dt><dd>{{ item.volatility.toFixed(2) }}%</dd></div>
          </dl>
        </article>
      </div>

      <div class="grid-2">
        <ItemPositionChart :item="item" :items="items" />
        <ExchangeRatePanel :item="item" />
      </div>

      <article class="card">
        <header class="chart-head">
          <h3>이 종목 토론 <small class="muted">{{ related.length }}개</small></h3>
          <RouterLink :to="{ name: 'PostWrite', params: { itemId: item.id } }" class="btn btn-ghost btn-sm">글 쓰기</RouterLink>
        </header>
        <p v-if="!related.length" class="muted small">아직 글이 없습니다. 첫 의견을 남겨 보세요.</p>
        <ul class="related">
          <li v-for="p in related" :key="p.id">
            <RouterLink :to="{ name: 'PostDetail', params: { postId: p.id } }">
              <span class="opinion" :class="'op-' + p.opinion">{{ p.opinion }}</span> {{ p.title }}
            </RouterLink>
            <span class="muted small">{{ p.author }} · ♥ {{ p.likes }} · 💬 {{ p.comments.length }}</span>
          </li>
        </ul>
      </article>

      <h3>같은 업종의 비슷한 규모 종목</h3>
      <div class="card-grid">
        <ItemCard v-for="x in similar" :key="x.id" :item="x" />
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import ItemPositionChart from '@/components/charts/ItemPositionChart.vue'
import ExchangeRatePanel from '@/components/items/ExchangeRatePanel.vue'
import ItemCard from '@/components/items/ItemCard.vue'
import SectorBadge from '@/components/common/SectorBadge.vue'
import { changeClass, changeColor, fmtKrwShort, fmtNumber, fmtPct, fmtWon } from '@/utils/format'

const props = defineProps({
  items: { type: Array, required: true },
  posts: { type: Array, default: () => [] },
})
const route = useRoute()

// :itemId 는 종목코드(문자열)
const item = computed(() => props.items.find((x) => x.id === String(route.params.itemId)))

const related = computed(() => props.posts.filter((p) => p.itemId === item.value?.id))

// 시가총액이 가까운 같은 업종 종목 4개
const similar = computed(() => {
  const it = item.value
  return props.items
    .filter((x) => x.sector === it.sector && x.id !== it.id)
    .sort((a, b) => Math.abs(Math.log((a.marketCap ?? 1) / it.marketCap)) - Math.abs(Math.log((b.marketCap ?? 1) / it.marketCap)))
    .slice(0, 4)
})

// 캔들 SVG 좌표 (고가 → 위, 저가 → 아래)
const candleColor = computed(() => changeColor(item.value.changeRate))
function y(v) {
  const { high, low } = item.value
  return high === low ? 90 : 20 + ((high - v) / (high - low)) * 140
}
const candleLabels = computed(() => {
  const it = item.value
  const labels = [
    { label: '고가', value: it.high },
    { label: '저가', value: it.low },
  ]
  // 시가·종가는 고가/저가와 겹치지 않을 때만 표시
  for (const [label, value] of [['시가', it.open], ['종가', it.close]]) {
    if (labels.every((l) => Math.abs(y(l.value) - y(value)) > 14)) labels.push({ label, value })
  }
  return labels
})
</script>
