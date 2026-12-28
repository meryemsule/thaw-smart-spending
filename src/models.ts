export type Category = "head" | "shoe" | "bag" | "box";
export type Reason = "mood" | "like" | "sale" | "bored" | "reward" | "need";
export type Outcome = "bought" | "saved";
export type Status = Outcome | "open" | "deleted";
export type RangeDays = 7 | 30 | 90;
export interface Settings {
  avatar?: number;
  nickname?: string;
  portrait?: string;
  limits?: Partial<Record<Category, number>>;
  income: number;
  work: number;
  expense: number;
  saving: number;
  days: number;
  updated: number;
}
export interface Product {
  photo?: string;
  funded?: boolean;
  mood?: "happy" | "calm" | "tense" | "sad";
  intent?: "want" | "need";
  observedAt?: number;
  barcode?: string;
  tracking?: import("./domain/prices").Tracking;
  id: string;
  kind: Category;
  price: number;
  rate: number;
  url: string;
  name: string;
  note: string;
  status: Exclude<Status, "deleted">;
  updated: number;
  until: number;
  reason?: Reason | null;
  frozenAt?: number;
  incomeBand?: number;
  decidedAt?: number;
  goalId?: string | null;
}
export interface RemovedProduct {
  id: string;
  status: "deleted";
  updated: number;
}
export interface Goal {
  id: string;
  name: string;
  target: number;
  actual: number;
  updated: number;
  deleted?: false;
}
export interface RemovedGoal {
  id: string;
  updated: number;
  deleted: true;
}
export type Observation = {
  url: string;
  name: string;
  price: number;
  at: number;
};
export interface Records {
  observations?: Observation[];
  settings: Settings;
  products: Record<string, Product | RemovedProduct>;
  goals: Record<string, Goal | RemovedGoal>;
}
export type Commit = (next: Records, key: string) => void;
export type Entry = Product | RemovedProduct | Goal | RemovedGoal | Settings;
export type HistoryRow = Pick<
  Product,
  "kind" | "price" | "rate" | "updated" | "status" | "decidedAt" | "reason"
>;
export interface Decision {
  day: string;
  status: Outcome;
  category: Category;
  reason?: Reason;
  kurus: number;
  minutes: number;
}
export interface Query {
  end: string;
  days: RangeDays;
  decisions: Decision[];
}
export interface Outcomes {
  saved: number;
  bought: number;
}
export interface Period extends Outcomes {
  saved_kurus: number;
  spent_kurus: number;
  minutes: number;
}
export interface Bucket extends Period {
  start: string;
  end: string;
}
export interface Report {
  current: Period;
  previous: Period;
  buckets: Bucket[];
  categories: Partial<Record<Category, number>>;
  reasons: Partial<Record<Reason, Outcomes>>;
}
export type Screen =
  | "loading"
  | "intro"
  | "home"
  | "calc"
  | "edit"
  | "add"
  | "freeze"
  | "setup"
  | "detail"
  | "decision"
  | "remove"
  | "buy"
  | "result"
  | "profile"
  | "finance"
  | "appearance"
  | "awards"
  | "insights"
  | "goals"
  | "account";
