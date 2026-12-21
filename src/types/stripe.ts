export type KeyMode = "test" | "live" | "restricted";

export interface AccountInfo {
  id: string;
  name: string | null;
  email: string | null;
  country: string | null;
  defaultCurrency: string;
}

export interface StatusResponse {
  connected: boolean;
  mode?: KeyMode;
  keySource?: "header" | "env";
  envConfigured: boolean;
  envMode: KeyMode | null;
  envPublishableKey: string | null;
  account: AccountInfo | null;
}

export interface BalanceAmount {
  amount: number;
  currency: string;
}

export interface ChargeRow {
  id: string;
  amount: number;
  amount_refunded: number;
  currency: string;
  status: string;
  refunded: boolean;
  paid: boolean;
  description: string | null;
  receipt_email: string | null;
  billing_email: string | null;
  billing_name: string | null;
  receipt_url: string | null;
  payment_intent: string | null;
  customer: string | null;
  payment_method_brand: string | null;
  payment_method_last4: string | null;
  failure_message: string | null;
  created: number;
}

export interface CustomerRow {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  description: string | null;
  balance: number;
  currency: string;
  created: number;
}

export interface PriceRow {
  id: string;
  unit_amount: number | null;
  currency: string;
  type: string;
  interval: string | null;
}

export interface ProductRow {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  created: number;
  prices: PriceRow[];
}

export interface InvoiceRow {
  id: string;
  number: string | null;
  customer_name: string | null;
  customer_email: string | null;
  amount_due: number;
  amount_paid: number;
  currency: string;
  status: string | null;
  hosted_invoice_url: string | null;
  created: number;
}

export interface PayoutRow {
  id: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  description: string | null;
  arrival_date: number;
  created: number;
}

export interface BalanceTxRow {
  id: string;
  amount: number;
  fee: number;
  net: number;
  currency: string;
  type: string;
  status: string;
  description: string | null;
  created: number;
}

export interface OverviewData {
  mode: KeyMode;
  keySource: "header" | "env";
  days: number;
  primaryCurrency: string;
  warnings: string[];
  balance: {
    available: BalanceAmount[];
    pending: BalanceAmount[];
  };
  kpis: {
    grossVolume: number;
    refundedVolume: number;
    netVolume: number;
    totalCharges: number;
    succeededCount: number;
    failedCount: number;
    pendingCount: number;
    refundedCount: number;
    successRate: number;
    customerCount: number;
    activeSubscriptionCount: number;
  };
  chartSeries: {
    date: string;
    gross: number;
    refunded: number;
    count: number;
  }[];
  statusBreakdown: {
    name: string;
    value: number;
    color: string;
  }[];
  charges: ChargeRow[];
  customers: CustomerRow[];
  products: ProductRow[];
  invoices: InvoiceRow[];
  payouts: PayoutRow[];
  balanceTransactions: BalanceTxRow[];
}
