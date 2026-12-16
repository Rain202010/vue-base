<script setup lang="ts">
import { labels, words } from './schema';
const percent = new Intl.NumberFormat('zh-CN', {
  style: 'percent',
  maximumFractionDigits: 4,
});
defineProps<{ value: any }>();
</script>
<template>
  <div v-if="value && typeof value === 'object'" class="record">
    <div v-for="(v, k) in value" :key="k">
      <strong>{{
        Array.isArray(value) ? Number(k) + 1 : labels[k] || k
      }}</strong
      ><span v-if="k === 'employmentStatus' && v === 'PENDING'">待入职</span
      ><span
        v-else-if="
          typeof v === 'number' &&
          ['completionRate', 'growthRate'].includes(String(k))
        "
        >{{ percent.format(v) }}</span
      ><RecordView v-else :value="v" />
    </div>
  </div>
  <span v-else :class="String(value) === 'MISSING' ? 'missing' : ''">{{
    words[value] ?? value ?? '—'
  }}</span>
</template>
<style scoped>
.record > div {
  display: grid;
  grid-template-columns: minmax(60px, 20%) 1fr;
  gap: 10px;
  padding: 6px;
  border-bottom: 1px solid #ddd5;
  overflow-wrap: anywhere;
}
strong {
  font-weight: 500;
  color: #778699;
}
.missing {
  color: #cf4535;
}
</style>
