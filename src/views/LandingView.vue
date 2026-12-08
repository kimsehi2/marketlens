<template>
  <section>
    <div class="hero">
      <div class="hero-text">
        <p class="hero-kicker">데이터로 읽고, 함께 토론하는 주식 커뮤니티</p>
        <h1>Market<span>Lens</span></h1>
        <p>
          {{ fmtNumber(items.length) }}개 종목 · {{ tradingDays }}거래일 · {{ SECTOR_NAMES.length }}개 업종의 2024년 시세를 차트로 분석하고,
          발견한 인사이트를 토론으로 나눠 보세요.
        </p>
        <div class="hero-actions">
          <RouterLink :to="{ name: 'ItemsList' }" class="btn btn-primary">종목 탐색하기</RouterLink>
          <RouterLink :to="{ name: 'Insights' }" class="btn btn-light">마켓 인사이트 보기 →</RouterLink>
        </div>
      </div>
      <div class="hero-stats">
        <div><span>상승 종목</span><b class="up">{{ fmtNumber(stats.up) }}</b></div>
        <div><span>하락 종목</span><b class="down">{{ fmtNumber(stats.down) }}</b></div>
        <div><span>평균 변동률</span><b>{{ stats.avgVolatility.toFixed(2) }}%</b></div>
        <div><span>거래대금 합계</span><b>{{ fmtKrwShort(stats.tradeValue) }}</b></div>
      </div>
    </div>

    <div class="grid-2 landing-grid">
      <TopRanking :items="items" />
      <article class="card">
        <header class="chart-head">
          <h3>🔥 인기 토론</h3>
          <RouterLink :to="{ name: 'PostsList' }" class="small">전체 보기 →</RouterLink>
        </header>
        <p v-if="!popular.length" class="muted small">아직 글이 없습니다.</p>
        <ul class="related">
          <li v-for="p in popular" :key="p.id">
            <RouterLink :to="{ name: 'PostDetail', params: { postId: p.id } }">
              <span class="opinion" :class="'op-' + p.opinion">{{ p.opinion }}</span> {{ p.title }}
            </RouterLink>
            <span class="muted small">{{ p.itemName }} · ♥ {{ p.likes }} · 💬 {{ p.comments.length }}</span>
          </li>
        </ul>
      </article>
    </div>

    <h2>업종별 종목</h2>
    <p class="muted small">종목명에 들어 있는 업종 키워드로 분류했습니다. 업종을 누르면 해당 종목 목록으로 이동합니다.</p>
    <SectorOverview :items="items" />
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import TopRanking from '@/components/landings/TopRanking.vue'
import SectorOverview from '@/components/landings/SectorOverview.vue'
import { mean, sum } from '@/utils/stats'
import { SECTOR_NAMES, fmtKrwShort, fmtNumber } from '@/utils/format'

// App 이 내려 주는 상태
const props = defineProps({
  items: { type: Array, required: true },
  posts: { type: Array, required: true },
})

const tradingDays = computed(() => new Set(props.items.map((x) => x.date)).size)
const stats = computed(() => ({
  up: props.items.filter((x) => x.candle === '양봉').length,
  down: props.items.filter((x) => x.candle === '음봉').length,
  avgVolatility: mean(props.items, (x) => x.volatility),
  tradeValue: sum(props.items, (x) => x.tradeValue),
}))

// 공감 + 댓글 수가 많은 글 5개
const popular = computed(() =>
  [...props.posts].sort((a, b) => b.likes + b.comments.length - (a.likes + a.comments.length)).slice(0, 5),
)
</script>
