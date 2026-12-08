<template>
  <section>
    <p v-if="!post" class="empty">게시글을 찾을 수 없습니다. <RouterLink :to="{ name: 'PostsList' }">목록으로</RouterLink></p>
    <template v-else>
      <header class="post-hero" :style="{ background: `linear-gradient(135deg, ${sectorColor(post.sector)}, #1f2937)` }">
        <span class="opinion big" :class="'op-' + post.opinion">{{ post.opinion }}</span>
        <h1>{{ post.title }}</h1>
        <p>
          {{ post.author }} · 작성 {{ fmtDate(post.createdAt) }}
          <span v-if="post.updatedAt"> · 수정 {{ fmtDate(post.updatedAt) }}</span>
        </p>
      </header>

      <div class="post-layout">
        <aside>
          <ItemCard v-if="item" :item="item" />
          <p v-else class="muted small">{{ post.itemName }} (데이터에서 찾을 수 없음)</p>
          <div class="post-actions">
            <RouterLink :to="{ name: 'PostWrite', params: { itemId: post.itemId }, query: { edit: post.id } }" class="btn btn-ghost btn-sm">수정</RouterLink>
            <button type="button" class="btn btn-ghost btn-sm danger" @click="remove">삭제</button>
          </div>
        </aside>

        <div>
          <article class="card post-content">
            <p v-for="(line, i) in post.content.split('\n')" :key="i">{{ line || ' ' }}</p>

            <!-- F1116 첨부된 차트 -->
            <div v-if="post.attachments?.length" class="attachments">
              <h4>📎 첨부 차트</h4>
              <figure v-for="(a, i) in post.attachments" :key="i">
                <img :src="a.dataUrl" :alt="a.title" />
                <figcaption class="muted small">{{ a.title }}</figcaption>
              </figure>
            </div>

            <div class="post-foot">
              <button type="button" class="btn btn-ghost btn-sm like" @click="emit('like-post', post.id)">♥ 공감 {{ post.likes }}</button>
              <span class="muted small">💬 {{ post.comments.length }}</span>
            </div>
          </article>

          <article class="card">
            <h3>댓글 {{ post.comments.length }}</h3>
            <CommentForm @add="(c) => emit('add-comment', { postId: post.id, ...c })" />
            <ul class="comments">
              <li v-for="c in post.comments" :key="c.id">
                <div>
                  <b>{{ c.author }}</b> <span class="muted small">{{ fmtDate(c.createdAt) }}</span>
                  <p>{{ c.content }}</p>
                </div>
                <button type="button" class="link-btn small" @click="emit('delete-comment', { postId: post.id, commentId: c.id })">삭제</button>
              </li>
            </ul>
          </article>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CommentForm from '@/components/comments/CommentForm.vue'
import ItemCard from '@/components/items/ItemCard.vue'
import { fmtDate, sectorColor } from '@/utils/format'

// 상태는 props 로 받고, 댓글 작성 등 변경은 emit 으로 App 에 알린다
const props = defineProps({
  items: { type: Array, required: true },
  posts: { type: Array, required: true },
})
const emit = defineEmits(['add-comment', 'delete-comment', 'like-post', 'delete-post'])
const route = useRoute()
const router = useRouter()

const post = computed(() => props.posts.find((p) => p.id === route.params.postId))
const item = computed(() => props.items.find((x) => x.id === post.value?.itemId))

function remove() {
  if (!confirm('이 글을 삭제할까요?')) return
  emit('delete-post', post.value.id)
  router.push({ name: 'PostsList' })
}
</script>
