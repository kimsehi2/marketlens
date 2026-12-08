<template>
  <article class="card">
    <header class="chart-head">
      <div>
        <h3>🌐 외화로 본 종가</h3>
        <p class="muted small">Frankfurter 환율 API · 거래일({{ item.date }}) 환율과 최신 환율로 종가 {{ fmtWon(item.close) }}을 환산합니다.</p>
      </div>
    </header>
    <LoadingSpinner v-if="loading" message="환율을 불러오는 중..." />
    <p v-else-if="error" class="alert">{{ error }}</p>
    <table v-else class="table">
      <thead>
        <tr>
          <th>통화</th>
          <th class="num">거래일 기준<br /><small class="muted">{{ past?.date }}</small></th>
          <th class="num">최신 기준<br /><small class="muted">{{ latest?.date }}</small></th>
          <th class="num">원화 가치 변화</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="c in rows" :key="c.code">
          <td>{{ c.name }} <small class="muted">{{ c.code }}</small></td>
          <td class="num">{{ c.symbol }}{{ c.past }}</td>
          <td class="num">{{ c.symbol }}{{ c.now }}</td>
          <td class="num" :class="changeClass(c.diff)">{{ fmtPct(c.diff) }}</td>
        </tr>
      </tbody>
    </table>
    <p class="muted small">원화 가치 변화가 +이면 같은 원화 주가를 외화로 바꿨을 때 더 많이 받는다는 뜻입니다. (해외 투자자 관점의 환차익)</p>
  </article>
</template>

<script setup>
// F1119 외부 API 연동 — 종목 종가를 거래일 당시 / 최신 환율로 환산
import { computed, onMounted, ref } from 'vue'
import { CURRENCIES, getKrwRates } from '@/api/exchange'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import { changeClass, fmtPct, fmtWon } from '@/utils/format'

const props = defineProps({ item: { type: Object, required: true } })

const past = ref(null)
const latest = ref(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    ;[past.value, latest.value] = await Promise.all([getKrwRates(props.item.date), getKrwRates('latest')])
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})

const fmt = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

const rows = computed(() =>
  CURRENCIES.map((c) => {
    const p = props.item.close * past.value.rates[c.code]
    const n = props.item.close * latest.value.rates[c.code]
    return { ...c, past: fmt(p, c.digits), now: fmt(n, c.digits), diff: ((n - p) / p) * 100 }
  }),
)
</script>
