// Chart.js 공통 설정 — 모든 차트 종류를 등록하고, 글꼴·색·배경 등 기본값을 한 곳에서 정한다.
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)
Chart.defaults.font.family = "'Pretendard', system-ui, sans-serif"
Chart.defaults.font.size = 12
Chart.defaults.color = '#7a7d92'
Chart.defaults.borderColor = '#efeff6'
Chart.defaults.maintainAspectRatio = false
Chart.defaults.plugins.legend.labels.boxWidth = 12

// 이미지로 저장할 때 배경이 투명(JPEG 에서는 검정)이 되지 않도록 흰 배경을 먼저 칠한다. (F1116)
Chart.register({
  id: 'whiteBackground',
  beforeDraw(chart) {
    const { ctx, width, height } = chart
    ctx.save()
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  },
})

// 여러 차트가 함께 쓰는 옵션
export function baseOptions({ yTitle, xTitle, yTick, horizontal = false } = {}) {
  const valueAxis = horizontal ? 'x' : 'y'
  const catAxis = horizontal ? 'y' : 'x'
  return {
    responsive: true,
    animation: { duration: 400 },
    indexAxis: horizontal ? 'y' : 'x',
    plugins: { legend: { display: false } },
    scales: {
      [catAxis]: { grid: { display: false }, title: { display: !!xTitle, text: xTitle } },
      [valueAxis]: {
        beginAtZero: true,
        title: { display: !!yTitle, text: yTitle },
        ticks: yTick ? { callback: yTick } : {},
      },
    },
  }
}

// vue-chartjs 컴포넌트 ref → 이미지 dataURL
export function chartjsToImage(componentRef, type = 'png') {
  const chart = componentRef?.chart
  if (!chart) return null
  return type === 'jpeg' ? chart.toBase64Image('image/jpeg', 0.85) : chart.toBase64Image('image/png')
}
