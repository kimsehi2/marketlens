<template>
  <section class="narrow">
    <p v-if="!item" class="empty">종목을 찾을 수 없습니다. <RouterLink :to="{ name: 'ItemsList' }">목록으로</RouterLink></p>
    <template v-else>
      <h1>{{ editing ? '토론 글 수정' : '새 토론 글 작성' }}</h1>

      <!-- 참조할 종목 정보 카드 -->
      <ItemCard :item="item" :link="false" class="ref-card" />

      <div class="card">
        <PostForm
          :item="item"
          :initial="editing ?? {}"
          :submit-label="editing ? '수정 완료' : '등록'"
          @submit="save"
          @cancel="router.back()"
        >
          <ChartAttachPanel v-model="attachments" :item="item" :items="items" />
        </PostForm>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ItemCard from '@/components/items/ItemCard.vue'
import PostForm from '@/components/posts/PostForm.vue'
import ChartAttachPanel from '@/components/posts/ChartAttachPanel.vue'

// 상태는 props 로 받고, 게시글 저장은 emit 으로 App 에 알린다
const props = defineProps({
  items: { type: Array, required: true },
  posts: { type: Array, required: true },
})
const emit = defineEmits(['create-post', 'update-post'])
const route = useRoute()
const router = useRouter()

const item = computed(() => props.items.find((x) => x.id === String(route.params.itemId)))

// ?edit=게시글id 로 들어오면 수정 모드
const editing = computed(() => props.posts.find((p) => p.id === route.query.edit))
const attachments = ref(editing.value ? [...editing.value.attachments] : [])

function save(form) {
  const it = item.value
  if (editing.value) {
    emit('update-post', { id: editing.value.id, ...form, attachments: attachments.value })
    router.push({ name: 'PostDetail', params: { postId: editing.value.id } })
    return
  }
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  emit('create-post', { id, itemId: it.id, itemName: it.name, sector: it.sector, ...form, attachments: attachments.value })
  router.push({ name: 'PostDetail', params: { postId: id } })
}
</script>
