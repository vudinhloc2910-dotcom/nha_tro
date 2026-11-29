/** Lịch đóng tiền chủ nhà: hàm thuần (không đụng database) để dễ kiểm thử. */
export const LANDLORD_REMIND_DAYS = 10;
export const LANDLORD_CYCLES = [1, 3, 6, 12] as const;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDate = (s: string) => DATE_RE.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;

/** Cộng n tháng, giữ nguyên ngày; tháng ngắn hơn thì lùi về ngày cuối tháng (31/1 + 1 tháng = 28/2). */
export function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12), nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${String(nm + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** Số ngày từ a đến b (b sau a thì dương). */
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export type LandlordCfg = { houseId: number; houseName: string; cycle: number; due: string; amount: number; rentMonthly: number };
export type LandlordAlert = { houseId: number; houseName: string; due: string; amount: number; days: number; cycle: number };

/** Số tiền mỗi kỳ: nhập tay thì dùng, để trống (0) thì lấy tiền thuê mỗi tháng × số tháng của kỳ. */
export const cycleAmount = (c: { amount: number; rentMonthly: number; cycle: number }) => (c.amount > 0 ? c.amount : c.rentMonthly * c.cycle);

/** Các nhà có hạn trong LANDLORD_REMIND_DAYS ngày tới hoặc đã quá hạn; nhà chưa cài lịch thì bỏ qua. Xếp theo hạn gần nhất. */
export function landlordAlerts(cfgs: LandlordCfg[], today: string): LandlordAlert[] {
  return cfgs
    .filter((c) => (LANDLORD_CYCLES as readonly number[]).includes(c.cycle) && isIsoDate(c.due))
    .map((c) => ({ houseId: c.houseId, houseName: c.houseName, due: c.due, amount: cycleAmount(c), days: daysBetween(today, c.due), cycle: c.cycle }))
    .filter((a) => a.days <= LANDLORD_REMIND_DAYS)
    .sort((a, b) => a.days - b.days);
}
