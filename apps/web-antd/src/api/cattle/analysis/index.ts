import { requestClient } from '#/api/request';

export namespace CattleAnalysisApi {
  export interface PenSummary {
    penCode: string;
    headCount: number;
    avgArrivalWeight: number;
    avgArrivalPrice: number;
    avgEstimatedWeight: number;
    avgCost: number;
    weightRange: string;
  }

  export interface WeightDistribution {
    weightRange: string;
    headCount: number;
    avgWeight: number;
  }
}

export function getPenSummary() {
  return requestClient.get<CattleAnalysisApi.PenSummary[]>(
    '/cattle/analysis/pen-summary',
  );
}

export function getWeightDistribution() {
  return requestClient.get<CattleAnalysisApi.WeightDistribution[]>(
    '/cattle/analysis/weight-distribution',
  );
}