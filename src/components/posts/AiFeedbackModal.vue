<template>
  <div class="modal-backdrop" @click.self="!loading && $emit('close')">
    <div class="modal card" role="dialog" aria-modal="true">
      <template v-if="loading">
        <h3>AI 피드백 진행 중</h3>
        <LoadingSpinner message="✍️ AI가 문장을 다듬고 있어요..." />
      </template>

      <template v-else-if="error">
        <h3>AI 피드백 실패</h3>
        <p class="alert">{{ error }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" @click="$emit('close')">닫기</button>
        </div>
      </template>

      <template v-else-if="result">
        <h3>AI 피드백 결과</h3>
        <p class="ai-summary">💬 {{ result.summary }}</p>

        <div class="diff-legend small"><span class="del">삭제된 부분</span> <span class="ins">추가된 부분</span></div>
        <div v-if="titleParts" class="diff-box">
          <b class="muted small">제목</b><br />
          <span v-for="(p, i) in titleParts" :key="i" :class="{ ins: p.added, del: p.removed }">{{ p.value }}</span>
        </div>
        <div class="diff-box">
          <b class="muted small">내용</b><br />
          <span v-for="(p, i) in contentParts" :key="i" :class="{ ins: p.added, del: p.removed }">{{ p.value }}</span>
        </div>

        <h4 v-if="result.changes.length">수정 세부 내역</h4>
        <ul class="change-list">
          <li v-for="(c, i) in result.changes" :key="i">
            <span class="del">{{ c.before }}</span> → <span class="ins">{{ c.after }}</span>
            <p class="muted small">{{ c.reason }}</p>
          </li>
        </ul>

        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" @click="$emit('close')">돌아가기</button>
          <button type="button" class="btn btn-primary" @click="$emit('apply', result)">적용</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
// F1118 AI 피드백 전후 비교 — diff 패키지로 바뀐 부분을 표시한다
import { computed } from 'vue'
import { diffWordsWithSpace } from 'diff'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

const props = defineProps({
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  result: { type: Object, default: null }, // { title, content, summary, changes }
  original: { type: Object, required: true }, // { title, content }
})
defineEmits(['close', 'apply'])

const contentParts = computed(() => (props.result ? diffWordsWithSpace(props.original.content, props.result.content) : []))
const titleParts = computed(() =>
  props.result && props.result.title !== props.original.title ? diffWordsWithSpace(props.original.title, props.result.title) : null,
)
</script>
