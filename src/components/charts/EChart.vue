<template>
  <div ref="el" :style="{ width: '100%', height }"></div>
</template>

<script setup>
// ECharts 공통 래퍼 — option 을 받아 차트를 그리고, option 이 바뀌면 다시 그린다.
// 사용: <EChart :option="option" height="360px" @point-click="..." />
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: String, default: '360px' },
})
const emit = defineEmits(['point-click'])

const el = ref(null)
const chart = shallowRef(null)
let observer

const BASE = {
  textStyle: { fontFamily: "'Pretendard', system-ui, sans-serif" },
  animationDuration: 400,
}

onMounted(() => {
  chart.value = echarts.init(el.value)
  chart.value.setOption({ ...BASE, ...props.option })
  chart.value.on('click', (params) => emit('point-click', params))
  // 화면 크기가 바뀌면 차트 크기도 맞춘다
  observer = new ResizeObserver(() => chart.value?.resize())
  observer.observe(el.value)
})

watch(
  () => props.option,
  (option) => chart.value?.setOption({ ...BASE, ...option }, { notMerge: true }),
)

onBeforeUnmount(() => {
  observer?.disconnect()
  chart.value?.dispose()
})

// 이미지 dataURL (F1116) — 흰 배경으로 저장한다
function toImage(type = 'png') {
  return chart.value?.getDataURL({ type, pixelRatio: type === 'png' ? 2 : 1.5, backgroundColor: '#ffffff' }) ?? null
}

defineExpose({ chart, toImage })
</script>
