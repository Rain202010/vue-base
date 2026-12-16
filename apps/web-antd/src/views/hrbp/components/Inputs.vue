<script setup lang="ts">
import { choices, labels, words } from './schema';
import type { Row } from '#/api/hrbp';
const { employeeCreate, eventForm } = defineProps<{
  employeeCreate?: boolean;
  eventForm?: boolean;
  model: Row;
  keys: string;
  rules?: boolean;
  period?: boolean;
}>();
const number =
  /Id$|^(dayOffset|metricVersion|amount|target|weight|basePay|factor|offset|payFactor)$/;
const json = /^(tiers|manual|rates|columnMapping|allocation|options)$/;
const list =
  /^(requiredFields|printFields|userIds|employeeIds|categories|costCategories|incomeCategories|dedup|permissions)$/;
function options(key: string, rules?: boolean, period?: boolean) {
  if (key === 'employmentStatus' && employeeCreate)
    return ['PENDING', 'TRIAL', 'REGULAR'];
  if (key === 'employmentStatus' && eventForm) return ['TRIAL', 'REGULAR'];
  if (key === 'type' && rules)
    return ['WEIGHTED', 'TIERED', 'ARITHMETIC', 'MANUAL'];
  if (key === 'reportType' && period) return ['WEEKLY', 'MONTHLY'];
  return choices[key];
}
const dragging = { index: -1 };
function move(items: Row[], from: number, to: number) {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return;
  items.splice(to, 0, ...items.splice(from, 1));
}
function update(e: Event, m: Row, k: string) {
  const el = e.target as HTMLTextAreaElement;
  try {
    m[k] = el.value ? JSON.parse(el.value) : undefined;
    el.setCustomValidity('');
  } catch {
    el.setCustomValidity('请填写有效 JSON');
  }
}
</script>
<template>
  <div class="inputs">
    <template v-for="k in keys.split(' ').filter(Boolean)" :key="k">
      <div v-if="['fields', 'items'].includes(k)" class="wide">
        <fieldset v-for="(item, i) in model[k]" :key="i">
          <legend
            draggable="true"
            style="cursor: grab"
            @dragstart="dragging.index = Number(i)"
            @dragover.prevent
            @drop.prevent="move(model[k], dragging.index, Number(i))"
            @dragend="dragging.index = -1"
          >
            ⠿ {{ labels[k] }} {{ Number(i) + 1 }}
          </legend>
          <Inputs
            :model="item"
            :rules="k === 'items'"
            :keys="
              k === 'items'
                ? 'key type metricIdentifier target weight ' +
                  (item.type === 'TIERED'
                    ? 'tiers'
                    : item.type === 'ARITHMETIC'
                      ? 'factor offset'
                      : '')
                : 'fieldKey label description fieldType scope unit currency metricIdentifier metricVersion aggregation required ' +
                  (item.aggregation === 'RATIO'
                    ? ' numerator denominator '
                    : ' ') +
                  (item.fieldType === 'OPTION' ? 'options' : '')
            "
          />
          <button type="button" :disabled="!Number(i)" @click="move(model[k], Number(i), Number(i)-1)">上移</button>
          <button type="button" :disabled="Number(i)+1 === model[k].length" @click="move(model[k], Number(i), Number(i)+1)">下移</button>
          <button type="button" @click="model[k].splice(i, 1)">移除</button>
        </fieldset>
        <button
          type="button"
          @click="
            (model[k] ??= []).push(
              k === 'fields'
                ? { fieldType: 'TEXT', scope: 'PERSONAL', required: false }
                : { type: 'WEIGHTED' },
            )
          "
        >
          ＋ 添加{{ labels[k] }}
        </button>
      </div>
      <label v-else :class="{ wide: json.test(k) || list.test(k) }"
        >{{ labels[k] || k }}
        <select v-if="options(k, rules, period)" v-model="model[k]">
          <option :value="undefined">请选择</option>
          <option v-for="v in options(k, rules, period)" :key="v" :value="v">
            {{
              k === 'employmentStatus' && v === 'PENDING'
                ? '待入职'
                : words[v] || v
            }}
          </option>
        </select>
        <input
          v-else-if="
            k === 'required' || k === 'confirmation' || k === 'confirmed'
          "
          v-model="model[k]"
          type="checkbox"
        />
        <textarea
          v-else-if="json.test(k)"
          :value="JSON.stringify(model[k])"
          :placeholder="
            k === 'tiers'
              ? '[{&quot;min&quot;:0,&quot;score&quot;:80}]'
              : k === 'options'
                ? '[&quot;选项一&quot;]'
                : 'JSON 对象'
          "
          @input="update($event, model, k)"
        ></textarea>
        <textarea
          v-else-if="list.test(k)"
          :value="model[k]?.join(', ')"
          placeholder="多项用逗号分隔"
          @change="
            model[k] = ($event.target as HTMLTextAreaElement).value
              .split(/[,，\s]+/)
              .filter(Boolean)
              .map((v) =>
                ['employeeIds', 'userIds'].includes(k) ? Number(v) : v,
              )
          "
        ></textarea>
        <textarea
          v-else-if="
            [
              'summary',
              'issues',
              'reason',
              'comment',
              'reviewComment',
            ].includes(k)
          "
          v-model="model[k]"
        ></textarea>
        <input
          v-else-if="number.test(k)"
          v-model.number="model[k]"
          type="number"
          step="any"
        />
        <input
          v-else
          v-model="model[k]"
          :type="
            /Date$|periodStart|periodEnd/.test(k)
              ? 'date'
              : /^(period|effectivePeriod)$/.test(k)
                ? 'month'
                : k === 'cutoffAt'
                  ? 'datetime-local'
                  : 'text'
          "
        />
      </label>
    </template>
  </div>
</template>
