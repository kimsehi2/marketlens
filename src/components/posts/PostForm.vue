<template>
  <form class="post-form" @submit.prevent="submit">
    <label class="field">
      <span>제목 <small class="muted">{{ title.length }}/60</small></span>
      <input v-model="title" class="input" maxlength="60" placeholder="예) 시총 상위인데 변동률도 높은 이유" />
    </label>

    <div class="field">
      <span>투자 의견</span>
      <div class="chips">
        <button
          v-for="o in OPINIONS"
          :key="o"
          type="button"
          class="chip"
          :class="['op-' + o, { active: opinion === o }]"
          @click="opinion = o"
        >
          {{ o }}
        </button>
      </div>
    </div>

    <label class="field">
      <span>내용 <small class="muted">{{ content.length }}/2000</small></span>
      <textarea
        v-model="content"
        class="input"
        rows="9"
        maxlength="2000"
        placeholder="차트에서 발견한 점, 이 종목에 대한 생각을 자유롭게 적어 주세요."
      ></textarea>
    </label>
    <div class="ai-row">
      <button type="button" class="btn btn-ghost btn-sm" :disabled="!content.trim() || !hasGmsKey" @click="requestFeedback">
        ✨ AI 글 다듬기
      </button>
      <span v-if="!hasGmsKey" class="muted small">.env 에 GMS_KEY 를 넣으면 사용할 수 있습니다.</span>
    </div>

    <label class="field">
      <span>작성자</span>
      <input v-model.trim="author" class="input" maxlength="20" placeholder="비우면 익명" />
    </label>

    <slot />

    <p v-if="message" class="alert">{{ message }}</p>
    <div class="form-foot">
      <button type="button" class="btn btn-ghost" @click="$emit('cancel')">취소</button>
      <button class="btn btn-primary">{{ submitLabel }}</button>
    </div>

    <AiFeedbackModal
      v-if="modal"
      :loading="aiLoading"
      :error="aiError"
      :result="aiResult"
      :original="{ title, content }"
      @close="modal = false"
      @apply="applyFeedback"
    />
  </form>
</template>

<script setup>
// 게시글 입력 폼. 입력값은 부모(PostWriteView)로, 저장은 App 이 한다.
import { ref } from 'vue'
import { chat, hasGmsKey } from '@/api/gms'
import AiFeedbackModal from './AiFeedbackModal.vue'

const props = defineProps({
  item: { type: Object, default: null }, // 글의 대상 종목 (AI 프롬프트 맥락)
  initial: { type: Object, default: () => ({}) }, // 수정할 때 기존 값
  submitLabel: { type: String, default: '등록' },
})
const emit = defineEmits(['submit', 'cancel'])

const OPINIONS = ['매수', '관망', '매도']
const title = ref(props.initial.title ?? '')
const content = ref(props.initial.content ?? '')
const opinion = ref(props.initial.opinion ?? '관망')
const author = ref(props.initial.author ?? '')
const message = ref('')

function submit() {
  if (title.value.trim().length < 2) return (message.value = '제목을 2자 이상 입력해 주세요.')
  if (content.value.trim().length < 10) return (message.value = '내용을 10자 이상 입력해 주세요.')
  message.value = ''
  emit('submit', {
    title: title.value.trim(),
    content: content.value.trim(),
    opinion: opinion.value,
    author: author.value || '익명',
  })
}

// ---------------------------------------------------------------- F1118 AI 글쓰기 지원
const modal = ref(false)
const aiLoading = ref(false)
const aiError = ref('')
const aiResult = ref(null)

const SYSTEM = `당신은 주식 커뮤니티 게시글을 다듬는 한국어 편집자입니다.
맞춤법·띄어쓰기·어색한 문장을 고치고, 수치 표현을 명확히 하되 글쓴이의 의견과 말투는 유지하세요.
사실을 새로 지어내지 마세요.
'무조건 오른다'처럼 단정적인 투자 표현은 '~할 것으로 기대한다' 같은 표현으로 완화하세요.
반드시 다음 JSON으로만 답하세요:
{"title": "다듬은 제목", "content": "다듬은 본문(줄바꿈 유지)", "summary": "무엇을 고쳤는지 한 문장",
 "changes": [{"before": "원래 표현", "after": "바꾼 표현", "reason": "이유"}]}
changes 는 중요한 것 최대 5개만 쓰세요.`

async function requestFeedback() {
  modal.value = true
  aiLoading.value = true
  aiError.value = ''
  aiResult.value = null
  const it = props.item
  const context = it
    ? `대상 종목: ${it.name}(${it.code}), ${it.sector}, ${it.date} 종가 ${it.close}원, 등락률 ${it.changeRate}%, 변동률 ${it.volatility}%`
    : ''
  try {
    const res = await chat(
      [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: `${context}\n\n[제목]\n${title.value}\n\n[본문]\n${content.value}` },
      ],
      { json: true },
    )
    aiResult.value = {
      title: String(res.title ?? title.value),
      content: String(res.content ?? content.value),
      summary: String(res.summary ?? ''),
      changes: Array.isArray(res.changes) ? res.changes : [],
    }
  } catch (e) {
    aiError.value = e.message
  } finally {
    aiLoading.value = false
  }
}

function applyFeedback(r) {
  title.value = r.title.slice(0, 60)
  content.value = r.content.slice(0, 2000)
  modal.value = false
}
</script>
