<script lang="ts" setup>
import { auditStockOut, getStockOut, getStockOutPage } from '#/api/pallet';
import BillPage from '../components/bill-page.vue';
</script>
<template>
  <BillPage
    bill-type="out"
    title="历史出库单据"
    permission="pallet:stock-out"
    time-field="outTime"
    time-title="出库时间"
    :query="getStockOutPage"
    :get="getStockOut"
    :audit="auditStockOut"
  />
</template>
