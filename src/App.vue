<template>
  <NavBar />
  <main class="container">
    <LoadingSpinner v-if="status === 'loading'" message="시세 데이터를 불러오는 중..." />
    <p v-else-if="status === 'error'" class="alert">데이터를 불러오지 못했습니다: {{ error }}</p>
    <!--
      화면(View)에는 필요한 상태를 props 로 내려 주고, 바꾸는 일은 이벤트로 올려 받는다.
      View 는 받은 상태를 직접 고치지 않고 emit 으로 App 에 알린다.
    -->
    <RouterView v-else-if="status === 'ready'" v-slot="{ Component, route }">
      <component
        :is="Component"
        :key="route.fullPath.split('?')[0]"
        v-bind="viewProps(route.name)"
        @create-post="createPost"
        @update-post="updatePost"
        @delete-post="deletePost"
        @like-post="likePost"
        @add-comment="addComment"
        @delete-comment="deleteComment"
      />
    </RouterView>
  </main>
  <footer class="site-footer">
    <p>MarketLens · 데이터: finance_economy.jsonl (교육용 가상 시세) · 투자 판단의 근거로 사용하지 마세요.</p>
  </footer>
</template>

<script setup>
// 앱 전체가 함께 쓰는 상태(항목 데이터, 게시글)를 App 한 곳에서 관리한다.
import { onMounted, ref, shallowRef, watch } from 'vue'
import { RouterView } from 'vue-router'
import axios from 'axios'
import NavBar from '@/components/NavBar.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import { parseJsonl, preprocess } from '@/utils/preprocess'
import { SEED_POSTS } from '@/utils/seed'

// ---------------------------------------------------------------- 항목 데이터
const items = shallowRef([]) // 약 10,000건은 바뀌지 않으므로 깊은 반응형이 필요 없다
const report = shallowRef({}) // 전처리 내역 (데이터 구조 화면, README 용)
const status = ref('idle') // idle | loading | ready | error
const error = ref('')

async function load() {
  status.value = 'loading'
  try {
    // public/data/ 의 JSONL 을 문자열 그대로 받아(JSON 자동 파싱 방지) 파싱 → 전처리
    const { data } = await axios.get(`${import.meta.env.BASE_URL}data/finance_economy.jsonl`, {
      responseType: 'text',
      transformResponse: [(d) => d],
    })
    const rep = {}
    const rows = parseJsonl(data, rep)
    items.value = Object.freeze(preprocess(rows, rep))
    report.value = rep
    status.value = 'ready'
  } catch (e) {
    error.value = e.message
    status.value = 'error'
  }
}
onMounted(load)

// ---------------------------------------------------------------- 게시글·댓글
// 백엔드가 없으므로 localStorage 에 저장해 새로고침 후에도 유지한다.
// 게시글: { id, itemId, itemName, sector, title, content, opinion, author, createdAt, updatedAt,
//          likes, comments: [{ id, author, content, createdAt }], attachments: [{ title, dataUrl }] }
const STORAGE_KEY = '11-pjt.posts'
const saved = localStorage.getItem(STORAGE_KEY)
const posts = ref(saved ? JSON.parse(saved) : SEED_POSTS) // 처음 방문하면 예시 게시글을 보여 준다
const storageError = ref('')
watch(
  posts,
  (v) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(v))
      storageError.value = ''
    } catch {
      // 차트 이미지를 많이 첨부하면 localStorage 용량(약 5MB)을 넘을 수 있다
      storageError.value = '저장 공간이 부족해 새로고침 후에는 일부 내용이 사라질 수 있습니다.'
      alert(storageError.value)
    }
  },
  { deep: true, immediate: true },
)

const findPost = (id) => posts.value.find((p) => p.id === id)
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function createPost(post) {
  posts.value.unshift({ likes: 0, comments: [], attachments: [], createdAt: new Date().toISOString(), ...post })
}

function updatePost({ id, ...changes }) {
  const p = findPost(id)
  if (p) Object.assign(p, changes, { updatedAt: new Date().toISOString() })
}

function deletePost(id) {
  posts.value = posts.value.filter((p) => p.id !== id)
}

function likePost(id) {
  const p = findPost(id)
  if (p) p.likes += 1
}

function addComment({ postId, author, content }) {
  findPost(postId)?.comments.push({ id: newId(), author: author || '익명', content, createdAt: new Date().toISOString() })
}

function deleteComment({ postId, commentId }) {
  const p = findPost(postId)
  if (p) p.comments = p.comments.filter((c) => c.id !== commentId)
}

// ---------------------------------------------------------------- View 별로 내려 줄 props
// 화면이 선언하지 않은 값은 내려 주지 않는다. (선언하지 않은 props 는 HTML 속성으로 붙는다)
function viewProps(name) {
  if (name === 'ItemsList') return { items: items.value }
  if (name === 'Insights') return { items: items.value, report: report.value }
  if (name === 'PostsList') return { posts: posts.value }
  return { items: items.value, posts: posts.value }
}
</script>
