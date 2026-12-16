<script lang="ts" setup>
import { h, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';

import { message, Modal } from 'ant-design-vue';

import {
  createFactory,
  createOrder,
  getFactorySimpleList,
  getOrder,
  getOwnerSimpleList,
  getProductSimpleList,
  getStockPage,
} from '#/api/pallet';
import {
  createOrderPrintDocument,
  printPalletDocument,
} from '#/utils/pallet-print';

type ItemKey = 'carryItems' | 'deliveryItems';

const router = useRouter();
const tabs = useTabs();
const owners = ref<any[]>([]);
const factories = ref<any[]>([]);
const products = ref<any[]>([]);
const stockByPallet = ref<Record<number, any>>({});
const saving = ref(false);
const factoryOpen = ref(false);
const factorySaving = ref(false);
const factoryForm = reactive({
  name: '',
  address: '',
  contactPerson: '',
  contactPhone: '',
  defaultFactory: false,
  remark: '',
});
const form = reactive<any>({
  ownerId: undefined,
  factoryId: undefined,
  delivery: false,
  carry: false,
  deliveryItems: [],
  carryItems: [],
  hasGoods: false,
  productItems: [],
  remark: '',
});

const groups = [
  {
    key: 'deliveryItems' as const,
    field: 'delivery' as const,
    label: '送板入仓',
    title: '送板入仓商品',
    enabled: () => form.delivery,
  },
  {
    key: 'carryItems' as const,
    field: 'carry' as const,
    label: '带板出仓',
    title: '带板出仓商品',
    enabled: () => form.carry,
  },
];

function resetForm() {
  Object.assign(form, {
    ownerId: undefined,
    factoryId: undefined,
    delivery: false,
    carry: false,
    deliveryItems: [],
    carryItems: [],
    hasGoods: false,
    productItems: [],
    remark: '',
  });
  factories.value = [];
  stockByPallet.value = {};
}

watch(
  () => [form.delivery, form.carry],
  async () => {
    for (const group of groups) {
      if (group.enabled() && form[group.key].length === 0) addItem(group.key);
      if (!group.enabled()) form[group.key] = [];
    }
    if (!form.factoryId) {
      form.factoryId =
        factories.value.find((factory) => factory.defaultFactory)?.id ??
        factories.value[0]?.id;
    }
    await loadStock();
  },
);

onMounted(async () => {
  [owners.value, products.value] = await Promise.all([
    getOwnerSimpleList(),
    getProductSimpleList(),
  ]);
});

async function ownerChanged(id?: number) {
  form.factoryId = undefined;
  factories.value = id ? await getFactorySimpleList(id) : [];
  form.factoryId =
    factories.value.find((factory) => factory.defaultFactory)?.id ??
    factories.value[0]?.id;
  await loadStock();
}

async function loadStock() {
  stockByPallet.value = {};
  if (!form.ownerId || !form.factoryId) return;
  const result = await getStockPage({
    pageNo: 1,
    pageSize: 1000,
    ownerId: form.ownerId,
    factoryId: form.factoryId,
  });
  stockByPallet.value = Object.fromEntries(
    (result.list || []).map((stock) => [stock.palletId, stock]),
  );
}

function addItem(key: ItemKey) {
  form[key].push({ palletId: undefined, quantity: 1 });
}

function removeItem(key: ItemKey, index: number | string) {
  form[key].splice(Number(index), 1);
}

function addProductItem() {
  form.productItems = [{ productName: '原车卡板', quantity: 0 }];
}

watch(
  () => form.hasGoods,
  (hasGoods) => {
    if (hasGoods && form.productItems.length === 0) addProductItem();
    if (!hasGoods) form.productItems = [];
  },
);

function productOptions(key: ItemKey, items: any[], current?: number | string) {
  const selected = new Set(
    items.map((item) => item.palletId).filter((id) => id !== current),
  );
  return products.value.map((product) => {
    const available = currentQuantity(product.id);
    return {
      ...product,
      optionLabel:
        key === 'carryItems'
          ? `${product.name}（可用 ${available}）`
          : product.name,
      disabled: selected.has(product.id),
    };
  });
}

function currentQuantity(palletId?: number) {
  if (!palletId) return 0;
  const stock = stockByPallet.value[palletId];
  return stock?.quantity ?? stock?.availableQuantity ?? 0;
}

function openFactoryModal() {
  if (!form.ownerId) return message.warning('请先选择货主');
  Object.assign(factoryForm, {
    name: '',
    address: '',
    contactPerson: '',
    contactPhone: '',
    defaultFactory: false,
    remark: '',
  });
  factoryOpen.value = true;
}

async function saveFactory() {
  if (!factoryForm.name.trim()) return message.warning('请填写工厂名称');
  factorySaving.value = true;
  try {
    const id = await createFactory({
      ...factoryForm,
      ownerId: form.ownerId,
      status: 0,
      sort: 0,
    });
    factories.value = await getFactorySimpleList(form.ownerId);
    form.factoryId =
      id ?? factories.value.find((item) => item.name === factoryForm.name)?.id;
    factoryOpen.value = false;
    message.success('工厂已创建并选中');
    await loadStock();
  } finally {
    factorySaving.value = false;
  }
}

function confirmNegativeStock(items: any[]) {
  const warnings = items
    .map((item) => {
      const product = products.value.find(
        (value) => value.id === item.palletId,
      );
      const before = currentQuantity(item.palletId);
      const delivery =
        form.deliveryItems.find(
          (value: any) => value.palletId === item.palletId,
        )?.quantity ?? 0;
      const after = before + delivery - item.quantity;
      return after < 0
        ? `${product?.name ?? `卡板 ${item.palletId}`}：当前 ${before}，本次送板入仓 ${delivery}、带板出仓 ${item.quantity}，生效后 ${after}`
        : undefined;
    })
    .filter(Boolean);
  if (warnings.length === 0) return Promise.resolve(true);
  return new Promise<boolean>((resolve) => {
    Modal.confirm({
      title: '库存不足，将产生负库存',
      content: () =>
        h('div', [
          h('p', '以下卡板库存不足，提交后库存将为负数：'),
          ...warnings.map((warning) => h('div', warning)),
          h('p', { class: 'mt-3' }, '负库存不会阻止开单，是否仍要提交并生效？'),
        ]),
      okText: '仍然提交',
      cancelText: '返回修改',
      okType: 'danger',
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    });
  });
}

async function save() {
  if (!form.ownerId) return message.warning('请选择货主');
  if (!form.factoryId) return message.warning('请选择所属工厂');
  if (form.hasGoods) {
    if (form.productItems.length === 0)
      return message.warning('有货时商品明细不能为空');
  }
  for (const group of groups) {
    const items = form[group.key];
    if (group.enabled() && items.length === 0)
      return message.warning(`${group.title}至少添加一项`);
    if (
      items.some(
        (item: any) => !item.palletId || !item.quantity || item.quantity <= 0,
      )
    )
      return message.warning(`请完整填写${group.title}，数量必须大于 0`);
    const ids = items.map((item: any) => item.palletId);
    if (new Set(ids).size !== ids.length)
      return message.warning(`${group.title}中同一卡板产品不能重复`);
  }
  if (!(await confirmNegativeStock(form.carryItems))) return;

  saving.value = true;
  try {
    const orderId = await createOrder({
      ownerId: form.ownerId,
      factoryId: form.factoryId,
      delivery: form.delivery,
      carry: form.carry,
      deliveryItems: form.deliveryItems,
      carryItems: form.carryItems,
      hasGoods: form.hasGoods,
      productItems: form.hasGoods ? form.productItems : undefined,
      remark: form.remark,
    });
    message.success('开单已提交并生效');
    try {
      const order = await getOrder(orderId);
      printPalletDocument('order', createOrderPrintDocument(order));
    } catch {
      message.warning('开单成功，但自动打印加载失败，请到开单管理中重新打印');
    }
    resetForm();
    await tabs.closeCurrentTab();
    await router.replace({ path: '/pallet/order', query: { orderId } });
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Page auto-content-height>
    <div class="order-page">
      <header class="order-header">
        <div>
          <h1>新增开单</h1>
          <p>提交后立即生效，并同步生成放行条和库存变动</p>
        </div>
        <a-button ghost @click="router.push('/pallet/order')">
          返回列表
        </a-button>
      </header>

      <a-form class="order-form" layout="vertical">
        <section class="form-section">
          <h2 class="section-title">基础信息</h2>
          <a-row :gutter="24">
            <a-col :xs="24" :md="12">
              <a-form-item label="货主" required>
                <a-select
                  v-model:value="form.ownerId"
                  show-search
                  placeholder="请选择货主"
                  :options="owners"
                  :field-names="{ label: 'name', value: 'id' }"
                  :filter-option="
                    (input: string, option: any) => option.name.includes(input)
                  "
                  @change="ownerChanged"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12">
              <a-form-item required>
                <template #label>
                  <span>所属工厂</span>
                  <a-button
                    v-access:code="['pallet:factory:create']"
                    class="ml-2"
                    type="link"
                    size="small"
                    :disabled="!form.ownerId"
                    @click="openFactoryModal"
                  >
                    + 立即添加工厂
                  </a-button>
                </template>
                <a-select
                  v-model:value="form.factoryId"
                  :disabled="!form.ownerId"
                  :placeholder="form.ownerId ? '请选择工厂' : '请先选择货主'"
                  :options="factories"
                  :field-names="{ label: 'name', value: 'id' }"
                  @change="loadStock"
                />
              </a-form-item>
            </a-col>
          </a-row>
        </section>

        <section class="form-section">
          <h2 class="section-title">货物信息</h2>
          <a-form-item label="是否有货出仓" required>
            <a-radio-group v-model:value="form.hasGoods">
              <a-radio :value="false">无货</a-radio>
              <a-radio :value="true">有货</a-radio>
            </a-radio-group>
          </a-form-item>
          <div v-if="form.hasGoods" class="goods-items">
            <div class="goods-header">
              <span>商品明细</span>
            </div>
            <div class="item-row item-head goods-row fixed-goods-row">
              <span>商品名称</span><span>数量</span>
            </div>
            <div
              v-for="(item, index) in form.productItems"
              :key="index"
              class="item-row goods-row fixed-goods-row"
            >
              <a-input v-model:value="item.productName" disabled />
            <a-input-number
              v-model:value="item.quantity"
              class="w-full"
              placeholder="请输入数量"
            />
            </div>
          </div>
        </section>

        <section class="form-section">
          <h2 class="section-title">卡板业务</h2>
          <div class="business-list">
            <div
              v-for="group in groups"
              :key="group.key"
              class="business-module"
              :class="{ active: group.enabled() }"
            >
              <div class="business-header">
                <div class="business-switch">
                  <span>是否{{ group.label }}</span>
                  <a-switch v-model:checked="form[group.field]" size="small" />
                </div>
                <a-button
                  v-if="group.enabled()"
                  type="primary"
                  size="small"
                  ghost
                  @click="addItem(group.key)"
                >
                  + 添加商品
                </a-button>
              </div>
              <div v-if="group.enabled()" class="items-table">
                <div class="item-row item-head">
                  <span>卡板产品</span><span>数量</span><span>操作</span>
                </div>
                <div
                  v-for="(item, index) in form[group.key]"
                  :key="index"
                  class="item-row"
                >
                  <a-select
                    v-model:value="item.palletId"
                    placeholder="请选择卡板产品"
                    :options="
                      productOptions(group.key, form[group.key], item.palletId)
                    "
                    :field-names="{ label: 'optionLabel', value: 'id' }"
                  />
                  <div>
                    <a-input-number
                      v-model:value="item.quantity"
                      :min="1"
                      :precision="0"
                      class="w-full"
                      placeholder="请输入数量"
                    />
                    <div
                      v-if="group.key === 'carryItems' && item.palletId"
                      class="stock-tip"
                    >
                      当前库存：{{ currentQuantity(item.palletId) }}
                    </div>
                  </div>
                  <a-button
                    danger
                    type="link"
                    @click="removeItem(group.key, index)"
                  >
                    删除
                  </a-button>
                </div>
              </div>
            </div>
          </div>
          <a-alert
            v-if="!form.delivery && !form.carry"
            class="mt-4"
            type="info"
            show-icon
            message="当前为仅放行开单，无需填写卡板商品。"
          />
        </section>

        <section class="form-section">
          <h2 class="section-title">备注信息</h2>
          <a-form-item label="备注" class="mb-0">
            <a-textarea
              v-model:value="form.remark"
              :rows="4"
              :maxlength="500"
              show-count
              placeholder="请输入备注（选填）"
            />
          </a-form-item>
        </section>

        <footer class="form-actions">
          <a-button size="large" @click="router.push('/pallet/order')">
            取消
          </a-button>
          <a-button
            v-access:code="['pallet:order:create']"
            type="primary"
            size="large"
            :loading="saving"
            @click="save"
          >
            提交并生效
          </a-button>
        </footer>
      </a-form>
      <a-modal
        v-model:open="factoryOpen"
        title="立即添加工厂"
        :confirm-loading="factorySaving"
        @ok="saveFactory"
      >
        <a-form layout="vertical">
          <a-alert
            class="mb-4"
            type="info"
            show-icon
            :message="`新工厂将归属于当前货主：${
              owners.find((item) => item.id === form.ownerId)?.name ?? ''
            }`"
          />
          <a-form-item label="工厂名称" required>
            <a-input v-model:value="factoryForm.name" :maxlength="100" />
          </a-form-item>
          <a-form-item label="地址">
            <a-input v-model:value="factoryForm.address" />
          </a-form-item>
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="联系人">
                <a-input v-model:value="factoryForm.contactPerson" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="联系电话">
                <a-input v-model:value="factoryForm.contactPhone" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-form-item label="默认工厂">
            <a-switch v-model:checked="factoryForm.defaultFactory" />
          </a-form-item>
          <a-form-item label="备注">
            <a-textarea v-model:value="factoryForm.remark" :maxlength="500" />
          </a-form-item>
        </a-form>
      </a-modal>
    </div>
  </Page>
</template>

<style scoped>
.order-page {
  max-width: 1200px;
  min-height: 100%;
  margin: 0 auto;
  overflow: hidden;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 2px 12px rgb(0 0 0 / 8%);
}
.order-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  color: #fff;
  background: #409eff;
}
.order-header h1 {
  margin: 0;
  color: inherit;
  font-size: 20px;
  font-weight: 600;
}
.order-header p {
  margin: 4px 0 0;
  color: rgb(255 255 255 / 78%);
  font-size: 13px;
}
.order-form {
  padding: 4px 24px 28px;
}
.form-section {
  padding: 20px 0 4px;
  border-bottom: 1px solid #ebeef5;
}
.section-title {
  margin: 0 0 18px;
  padding-left: 10px;
  border-left: 4px solid #409eff;
  color: #303133;
  font-size: 16px;
  font-weight: 600;
  line-height: 20px;
}
.business-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.goods-items {
  overflow: hidden;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
}
.goods-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  font-weight: 500;
}
.goods-row {
  border-top: 1px solid #ebeef5;
}
.fixed-goods-row {
  grid-template-columns: minmax(260px, 1fr) 220px;
}
.business-module {
  overflow: hidden;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fafafa;
  transition: border-color 0.2s;
}
.business-module.active {
  border-color: #91caff;
  background: #fff;
}
.business-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  padding: 8px 14px;
}
.business-switch {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #303133;
  font-size: 14px;
  font-weight: 500;
}
.items-table {
  overflow: hidden;
  border-top: 1px solid #ebeef5;
}
.item-row {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) 220px 80px;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  border-bottom: 1px solid #ebeef5;
}
.item-row:last-child {
  border-bottom: 0;
}
.item-head {
  color: #606266;
  font-size: 14px;
  font-weight: 500;
  background: #f5f7fa;
}
.stock-tip {
  margin-top: 4px;
  color: #409eff;
  font-size: 12px;
  line-height: 18px;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 24px;
}
@media (max-width: 767px) {
  .order-form {
    padding-right: 16px;
    padding-left: 16px;
  }
  .item-head {
    display: none;
  }
  .item-row {
    grid-template-columns: 1fr;
  }
}
</style>
