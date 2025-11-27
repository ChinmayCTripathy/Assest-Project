export type Asset = {
  asset_id: string;
  asset_name: string;
  category: string;
  sub_category: string;
  location_type: string;
  location_name: string;
  district: string;
  quantity: number;
  unit: string;
  unit_cost_inr: number;
  total_cost_inr: number;
  purchase_date: string;
  warranty_expiry_date: string;
  amc_expiry_date: string;
  last_maintenance_date: string;
  status: string;
  criticality: string;
  batch_number?: string;
  expiry_date?: string;
  funding_source: string;
  supplier_name: string;
};

export type RagDocument = {
  id: string;
  text: string;
  source: string;
  tfidf: Record<string, number>;
};

export type RagIndex = {
  vocabulary: string[];
  idf: Record<string, number>;
  documents: RagDocument[];
};

export type RetrievedChunk = RagDocument & { score: number };
