<template>
  <header class="navbar">
    <div class="navbar-inner">
      <RouterLink :to="{ name: 'Landing' }" class="brand">Market<span>Lens</span></RouterLink>
      <nav class="nav-links">
        <RouterLink :to="{ name: 'ItemsList' }">종목 탐색</RouterLink>
        <RouterLink :to="{ name: 'Insights' }">마켓 인사이트</RouterLink>
        <RouterLink :to="{ name: 'PostsList' }">투자 토론</RouterLink>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>
