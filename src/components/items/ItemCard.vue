<template>
  <component :is="link ? RouterLink : 'div'" v-bind="link ? { to: { name: 'ItemDetail', params: { itemId: item.id } } } : {}" class="item-card card">
    <div class="item-top">
      <SectorBadge :sector="item.sector" />
      <span class="muted small">{{ item.capTier }} · {{ item.date }}</span>
    </div>
    <h3 class="item-name">{{ item.name }} <small class="muted">{{ item.code }}</small></h3>
    <div class="item-price">
      <b>{{ fmtWon(item.close) }}</b>
      <span :class="changeClass(item.changeRate)">{{ item.changeRate > 0 ? '▲' : item.changeRate < 0 ? '▼' : '-' }} {{ fmtPct(item.changeRate) }}</span>
    </div>
    <dl class="item-meta">
      <div><dt>시가총액</dt><dd>{{ fmtKrwShort(item.marketCap) }}</dd></div>
      <div><dt>거래대금</dt><dd>{{ fmtKrwShort(item.tradeValue) }}</dd></div>
      <div><dt>변동률</dt><dd>{{ item.volatility.toFixed(2) }}%</dd></div>
    </dl>
  </component>
</template>

<script setup>
// 항목 하나를 카드로 보여 준다. 목록(ItemsListView)과 게시글 작성(PostWriteView)에서 함께 쓴다.
import { RouterLink } from 'vue-router'
import SectorBadge from '@/components/common/SectorBadge.vue'
import { changeClass, fmtKrwShort, fmtPct, fmtWon } from '@/utils/format'

defineProps({
  item: { type: Object, required: true },
  link: { type: Boolean, default: true }, // 누르면 상세로 이동할지
})
</script>
