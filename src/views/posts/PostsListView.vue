<template>
  <section>
    <div class="page-head">
      <div>
        <h1>투자 토론</h1>
        <p class="muted">종목 상세 페이지에서 글을 쓸 수 있어요. 차트를 첨부해 근거를 보여 주세요.</p>
      </div>
      <RouterLink :to="{ name: 'ItemsList' }" class="btn btn-primary">✍️ 종목 골라 글쓰기</RouterLink>
    </div>

    <div class="filter-row">
      <div class="chips">
        <button type="button" class="chip" :class="{ active: !sector }" @click="sector = ''">전체 {{ posts.length }}</button>
        <button v-for="s in sectorsInPosts" :key="s.name" type="button" class="chip" :class="{ active: sector === s.name }" @click="sector = s.name">
          {{ s.name }} {{ s.count }}
        </button>
      </div>
    </div>
    <div class="filter-row tabs">
      <button type="button" :class="{ active: sort === 'latest' }" @click="sort = 'latest'">최신순</button>
      <button type="button" :class="{ active: sort === 'popular' }" @click="sort = 'popular'">인기순</button>
      <span class="filter-label">의견</span>
      <select v-model="opinion" class="input input-sm">
        <option value="">전체</option>
        <option>매수</option>
        <option>관망</option>
        <option>매도</option>
      </select>
      <span class="muted small push-right">{{ list.length }}개의 글</span>
    </div>

    <p v-if="!list.length" class="empty">아직 글이 없습니다.</p>
    <div class="post-grid">
      <PostCard v-for="p in list" :key="p.id" :post="p" />
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PostCard from '@/components/posts/PostCard.vue'
import { SECTOR_NAMES } from '@/utils/format'

// App 이 내려 주는 게시글
const props = defineProps({ posts: { type: Array, required: true } })

const sector = ref('')
const sort = ref('latest')
const opinion = ref('')

// 게시글이 있는 업종만 필터 버튼으로 보여 준다
const sectorsInPosts = computed(() =>
  SECTOR_NAMES.map((name) => ({ name, count: props.posts.filter((p) => p.sector === name).length })).filter((s) => s.count),
)

const list = computed(() => {
  const l = props.posts.filter((p) => (!sector.value || p.sector === sector.value) && (!opinion.value || p.opinion === opinion.value))
  return sort.value === 'popular'
    ? l.sort((a, b) => b.likes + b.comments.length - (a.likes + a.comments.length))
    : l.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
})
</script>
