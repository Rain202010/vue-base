<script setup lang="ts">
import type { Row } from '#/api/hrbp';
defineProps<{ entries: Row[]; caption: string }>();
</script>

<template>
  <section :aria-label="caption">
    <h3>{{ caption }}</h3>
    <p v-if="!entries.length">暂无历史记录</p>
    <ol>
      <li v-for="entry in entries" :key="entry.id">
        <strong>{{ entry.startDate }} 至 {{ entry.endDate || '未设截止日' }}</strong>
        <p v-if="entry.name">{{ entry.name }}</p>
        <p v-else>
          部门 {{ entry.deptId }} · 岗位 {{ entry.positionId }}
          · 主管 {{ entry.supervisorId ?? '未指定' }}
          <span v-if="entry.gradeCode"> · 职级 {{ entry.gradeCode }}</span>
        </p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
section { margin: 16px 0; }
ol { padding: 0 0 0 18px; list-style: disc; }
li { border-left: 2px solid #20977555; padding: 6px 14px; }
li::marker { color: #209775; }
</style>
