<script lang="ts" setup>
import { auditStockIn, getStockIn, getStockInPage } from '#/api/pallet';
import BillPage from '../components/bill-page.vue';
</script>
<template>
  <BillPage
    bill-type="in"
    title="历史入库单据"
    permission="pallet:stock-in"
    time-field="inTime"
    time-title="入库时间"
    :query="getStockInPage"
    :get="getStockIn"
    :audit="auditStockIn"
  />
</template>
