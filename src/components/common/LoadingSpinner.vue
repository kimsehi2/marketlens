<template>
  <div class="spinner-wrap" role="status">
    <span class="spinner"></span>
    <p>{{ message }}</p>
  </div>
</template>

<script setup>
// 로딩 표시
defineProps({ message: { type: String, default: '불러오는 중...' } })
</script>

<style scoped>
.spinner-wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 32px 0; color: var(--muted); }
.spinner { width: 32px; height: 32px; border: 3px solid #e5e7eb; border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
