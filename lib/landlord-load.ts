import { all } from "./db";
import { today } from "./format";
import { landlordAlerts, type LandlordAlert, type LandlordCfg } from "./landlord-due";

/** Các nhà (tất cả nhà) tới hạn đóng tiền chủ nhà trong 10 ngày tới hoặc đã quá hạn. Lỗi đọc thì không hiện nhắc, không làm hỏng trang. */
export async function loadLandlordAlerts(): Promise<LandlordAlert[]> {
  try {
    const rows = await all<{ id: number; name: string; key: string; value: string }>(
      `SELECT h.id, h.name, s.key, s.value FROM houses h JOIN house_settings s ON s.house_id=h.id
       WHERE s.key IN ('landlord_cycle','landlord_due','landlord_amount','rent_cost_monthly')`);
    const by = new Map<number, LandlordCfg>();
    for (const r of rows) {
      const id = Number(r.id);
      const c = by.get(id) ?? { houseId: id, houseName: String(r.name), cycle: 0, due: "", amount: 0, rentMonthly: 0 };
      const v = String(r.value ?? "");
      if (r.key === "landlord_cycle") c.cycle = Number(v) || 0;
      else if (r.key === "landlord_due") c.due = v;
      else if (r.key === "landlord_amount") c.amount = Number(v) || 0;
      else c.rentMonthly = Number(v) || 0;
      by.set(id, c);
    }
    return landlordAlerts([...by.values()], today());
  } catch {
    return [];
  }
}
