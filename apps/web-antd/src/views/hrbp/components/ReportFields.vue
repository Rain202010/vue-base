<script setup lang="ts">
import type { Row } from '#/api/hrbp';
defineProps<{ model: Row; fields: Row[]; scope: string }>();
</script>
<template>
  <div class="inputs">
    <label
      v-for="f in fields.filter((x) => x.scope === scope)"
      :key="f.fieldKey"
      >{{ f.label }} {{ f.unit }} {{ f.required ? '*' : '' }}
      <small v-if="f.description">{{ f.description }}</small>
      <textarea
        v-if="f.fieldType === 'MULTILINE'"
        v-model="model[f.fieldKey]"
        :required="f.required"
      ></textarea>
      <select
        v-else-if="f.fieldType === 'OPTION'"
        v-model="model[f.fieldKey]"
        :required="f.required"
      >
        <option v-for="o in f.options" :key="o" :value="o">{{ o }}</option>
      </select>
      <input
        v-else-if="
          ['INTEGER', 'DECIMAL', 'AMOUNT', 'PERCENTAGE'].includes(f.fieldType)
        "
        v-model.number="model[f.fieldKey]"
        type="number"
        :step="f.fieldType === 'INTEGER' ? 1 : 'any'"
        :required="f.required"
      />
      <input
        v-else
        v-model="model[f.fieldKey]"
        :type="f.fieldType === 'DATE' ? 'date' : 'text'"
        :required="f.required"
      />
    </label>
  </div>
</template>
