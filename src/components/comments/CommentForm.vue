<template>
  <form class="comment-form" @submit.prevent="submit">
    <input v-model.trim="author" class="input input-sm" maxlength="20" placeholder="닉네임 (비우면 익명)" />
    <textarea v-model.trim="content" class="input" rows="3" maxlength="500" placeholder="댓글을 입력하세요"></textarea>
    <div class="form-foot">
      <span class="muted small">{{ content.length }}/500</span>
      <button class="btn btn-primary btn-sm" :disabled="!content">댓글 작성</button>
    </div>
  </form>
</template>

<script setup>
// 댓글 작성 폼. 저장은 App 이 하므로 작성한 댓글을 이벤트로 넘긴다.
import { ref } from 'vue'

const emit = defineEmits(['add'])
const author = ref('')
const content = ref('')

function submit() {
  if (!content.value) return
  emit('add', { author: author.value, content: content.value })
  content.value = ''
}
</script>
