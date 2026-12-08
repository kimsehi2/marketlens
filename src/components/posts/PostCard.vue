<template>
  <RouterLink :to="{ name: 'PostDetail', params: { postId: post.id } }" class="post-card card">
    <div class="post-cover" :style="cover">
      <img v-if="post.attachments?.[0]" :src="post.attachments[0].dataUrl" alt="" />
      <span v-else class="post-cover-icon">{{ SECTOR_ICONS[post.sector] ?? '📈' }}</span>
      <span class="opinion" :class="'op-' + post.opinion">{{ post.opinion }}</span>
    </div>
    <div class="post-body">
      <h3>{{ post.title }}</h3>
      <p class="muted small clamp">{{ post.content }}</p>
      <p class="small"><b>{{ post.itemName }}</b> <span class="muted">· {{ post.sector }}</span></p>
      <p class="muted small">{{ post.author }} · {{ fmtDay(post.createdAt) }} · ♥ {{ post.likes }} · 💬 {{ post.comments.length }}<span v-if="post.attachments?.length"> · 📎 {{ post.attachments.length }}</span></p>
    </div>
  </RouterLink>
</template>

<script setup>
// 게시글 카드 — 게시글 목록과 메인 페이지(인기 게시글)에서 함께 쓴다
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { SECTOR_ICONS, fmtDay, sectorColor } from '@/utils/format'

const props = defineProps({ post: { type: Object, required: true } })

// 첨부 차트가 없으면 업종 색 그라데이션을 커버로 쓴다
const cover = computed(() => {
  const c = sectorColor(props.post.sector)
  return { background: `linear-gradient(135deg, ${c}, ${c}88)` }
})
</script>
