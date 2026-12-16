import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace CattleStatisticsApi {
  export interface DashboardOverview {
    inStockCount: number;
    soldCount: number;
    deadCount: number;
    totalCount: number;
    totalInStockInvestment: number;
    totalEstimatedValue: number;
    totalEstimatedProfit: number;
    totalSaleRevenue: number;
    totalSaleCost: number;
    totalSaleProfit: number;
    avgProfitRate: number;
    monthlyNewCount: number;
    monthlySoldCount: number;
    monthlyFeedCost: number;
    monthlyMedicineCost: number;
    monthlyOtherCost: number;
    monthlyTotalCost: number;
  }

  export interface PieChartItem {
    name: string;
    value: number;
    percentage: number;
  }

  export interface ChartData {
    categories: string[];
    series: Array<{
      data: any[];
      name: string;
      type: 'bar' | 'line' | 'scatter';
    }>;
  }

  export interface MonthlyTrendItem {
    month: string;
    newCount: number;
    soldCount: number;
    purchaseAmount: number;
    saleAmount: number;
    profitAmount: number;
    feedCost: number;
    medicineCost: number;
    otherCost: number;
    totalCost: number;
  }

  export interface PenRankingItem {
    penCode: string;
    barnName: string;
    headCount: number;
    totalInvestment: number;
    totalFeedCost: number;
    totalCost: number;
    totalEstimatedValue: number;
    totalEstimatedProfit: number;
    avgDailyGain: number;
    avgCostPerHead: number;
    avgProfitPerHead: number;
  }

  export interface CattleEfficiencyItem {
    cattleId: number;
    earTag: string;
    penCode: string;
    arrivalDate: string;
    daysInFarm: number;
    arrivalWeight: number;
    estimatedWeight: number;
    weightGain: number;
    avgDailyGain: number;
    totalCost: number;
    estimatedProfit: number;
    costPerJin: number;
  }

  export interface AlertItem {
    cattleId: number;
    earTag: string;
    penCode: string;
    arrivalDate: string;
    daysInFarm: number;
    estimatedWeight: number;
    avgDailyGain: number;
    estimatedProfit: number;
    alertType: string;
    alertDesc: string;
  }

  export interface ProfitScatterItem {
    cost: number;
    profit: number;
    earTag: string;
  }
}

export function getDashboardOverview() {
  return requestClient.get<CattleStatisticsApi.DashboardOverview>(
    '/cattle/statistics/dashboard-overview',
  );
}

export function refreshDashboard() {
  return requestClient.post<boolean>('/cattle/statistics/dashboard-refresh');
}

export function getStatusDistribution() {
  return requestClient.get<CattleStatisticsApi.PieChartItem[]>(
    '/cattle/statistics/status-distribution',
  );
}

export function getBarnHeadDistribution() {
  return requestClient.get<CattleStatisticsApi.PieChartItem[]>(
    '/cattle/statistics/barn-head-distribution',
  );
}

export function getWeightDistributionChart() {
  return requestClient.get<CattleStatisticsApi.ChartData>(
    '/cattle/statistics/weight-distribution-chart',
  );
}

export function getArrivalMonthDistribution() {
  return requestClient.get<CattleStatisticsApi.ChartData>(
    '/cattle/statistics/arrival-month-distribution',
  );
}

export function getDaysInFarmDistribution() {
  return requestClient.get<CattleStatisticsApi.ChartData>(
    '/cattle/statistics/days-in-farm-distribution',
  );
}

export function getCostCompositionPie() {
  return requestClient.get<CattleStatisticsApi.PieChartItem[]>(
    '/cattle/statistics/cost-composition-pie',
  );
}

export function getPenCostComparison() {
  return requestClient.get<CattleStatisticsApi.ChartData>(
    '/cattle/statistics/pen-cost-comparison',
  );
}

export function getMonthlyTrend(months?: number) {
  return requestClient.get<CattleStatisticsApi.MonthlyTrendItem[]>(
    '/cattle/statistics/monthly-trend',
    { params: { months } },
  );
}

export function getPenRanking(params?: { sortBy?: string; topN?: number }) {
  return requestClient.get<CattleStatisticsApi.PenRankingItem[]>(
    '/cattle/statistics/pen-ranking',
    { params },
  );
}

export function getCattleEfficiencyRanking(params?: {
  asc?: boolean;
  sortBy?: string;
  topN?: number;
}) {
  return requestClient.get<CattleStatisticsApi.CattleEfficiencyItem[]>(
    '/cattle/statistics/cattle-efficiency-ranking',
    { params },
  );
}

export function getAlertList(params: PageParam & { alertType?: string }) {
  return requestClient.get<PageResult<CattleStatisticsApi.AlertItem>>(
    '/cattle/statistics/alert-list',
    { params },
  );
}

export function refreshAlerts() {
  return requestClient.post<boolean>('/cattle/statistics/alert-refresh');
}

export function getSaleProfitDistribution() {
  return requestClient.get<CattleStatisticsApi.PieChartItem[]>(
    '/cattle/statistics/sale-profit-distribution',
  );
}

export function getSaleUnitPriceDistribution() {
  return requestClient.get<CattleStatisticsApi.ChartData>(
    '/cattle/statistics/sale-unit-price-distribution',
  );
}

export function getDaysVsGainScatter() {
  return requestClient.get<CattleStatisticsApi.ChartData>(
    '/cattle/statistics/days-vs-gain-scatter',
  );
}

export function getProfitScatter() {
  return requestClient.get<CattleStatisticsApi.ProfitScatterItem[]>(
    '/cattle/statistics/profit-scatter',
  );
}

export function refreshAll() {
  return requestClient.post<boolean>('/cattle/statistics/refresh-all');
}
