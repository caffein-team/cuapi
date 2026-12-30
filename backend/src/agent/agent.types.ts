/** Bentuk data yang dikembalikan alat get_dashboard_overview (dipakai perencana lokal). */
export type AnalyticsSummaryLike = {
  periode: { from: string; to: string; label: string; days: number };
  ringkasan: {
    spend: number;
    revenue: number;
    impressions: number;
    clicks: number;
    conversions: number;
    roas: number;
    ctrPct: number;
    cpc: number;
    cpm: number;
    cvrPct: number;
    cpa: number;
  };
  perbandingan: { spend: number | null; revenue: number | null; roas: number | null; conversions: number | null; clicks: number | null; ctr: number | null };
  platform: { platform: string; name: string; spend: number; revenue: number; conversions: number; roas: number; shareSpendPct: number }[];
  kampanyeTeratas: { id: number; name: string; platform: string; dailyBudget: number; status: string; roas: number }[];
};
