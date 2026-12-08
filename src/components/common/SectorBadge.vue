<template>
  <span class="badge" :style="{ background: sectorColor(sector) }">{{ SECTOR_ICONS[sector] }} {{ sector }}</span>
</template>

<script setup>
import { SECTOR_ICONS, sectorColor } from '@/utils/format'
defineProps({ sector: { type: String, required: true } })
</script>
