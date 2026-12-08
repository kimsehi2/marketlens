<template>
  <article class="card chart-card">
    <header class="chart-head">
      <div>
        <h3>{{ title }} <small v-if="lib" class="lib">{{ lib }}</small></h3>
        <p v-if="desc" class="muted small">{{ desc }}</p>
      </div>
      <button v-if="downloadable" type="button" class="btn btn-ghost btn-sm" title="PNG로 저장" @click="$emit('download')">
        ⬇ PNG
      </button>
    </header>
    <div v-if="$slots.controls" class="chart-controls"><slot name="controls" /></div>
    <slot />
    <footer v-if="$slots.footer" class="chart-foot"><slot name="footer" /></footer>
  </article>
</template>

<script setup>
// 차트 카드 공통 틀 — 제목, 라이브러리 표시, 컨트롤 영역, PNG 저장 버튼
defineProps({
  title: { type: String, required: true },
  lib: { type: String, default: '' },
  desc: { type: String, default: '' },
  downloadable: { type: Boolean, default: true },
})
defineEmits(['download'])
</script>
