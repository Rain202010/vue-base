<script setup lang="ts">
import type { Row } from '#/api/hrbp';
import ReportFields from './ReportFields.vue';

defineProps<{ fields: Row[] }>();
</script>

<template>
  <fieldset disabled aria-label="一人两店只读预览">
    <legend>一人两店只读预览</legend>
    <section v-if="fields.some((f) => f.scope === 'PERSONAL')">
      <h3>个人填写</h3>
      <ReportFields :model="{}" :fields="fields" scope="PERSONAL" />
    </section>
    <template v-if="fields.some((f) => f.scope === 'SHOP')">
      <section v-for="shop in ['示例店铺甲', '示例店铺乙']" :key="shop">
        <h3>{{ shop }}</h3>
        <ReportFields :model="{}" :fields="fields" scope="SHOP" />
      </section>
    </template>
  </fieldset>
</template>
