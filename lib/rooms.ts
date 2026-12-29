import { readAll } from "./db";
import { currentMonth, overdueDate, today } from "./format";
import { MARKED_VACANT } from "./vacant";
import { roomDebt } from "./room-debt";

export type RoomStatus = "ok" | "vacant" | "debt" | "overdue";
export type RoomTile = {
  id: number; code: string; floor: number; floorLabel: string; kind: string;
  tenant: string | null; phone: string; people: number | null; rent: number;
  status: RoomStatus; debt: number; vacantDays: number | null;
};

/** Thứ tự hiển thị của một tầng/khu theo tên: hầm, trệt, lửng, tầng 1, 2, 3..., rồi các khu khác, cuối cùng là "Khác". */
export function floorOrder(label: string): number {
  const l = label.trim().toLowerCase();
  const m = l.match(/^t[aầ]ng\s*(\d+)/);
  if (m) return Number(m[1]);
  if (/h[aầ]m/.test(l)) return -1;
  if (/tr[eệ]t/.test(l)) return 0;
  if (/l[uử]ng/.test(l)) return 0.5;
  if (l === "khác") return 999;
  return 500;
}

/** Tầng của phòng theo số phòng: 201 -> tầng 2, 1205 -> tầng 12, B01 -> tầng hầm. Không đoán được thì xếp vào "Khác". */
export function floorOf(code: string): { n: number; label: string } {
  const c = code.trim();
  if (/^b\d*/i.test(c)) return { n: -1, label: "Tầng hầm" };
  const m = c.match(/^(\d+?)(\d{2})$/);
  if (m) return { n: Number(m[1]), label: `Tầng ${Number(m[1])}` };
  return { n: 999, label: "Khác" };
}

/** Danh sách phòng của một nhà kèm trạng thái: đang thuê, trống, nợ tiền, quá hạn. */
export async function roomTiles(houseId: number): Promise<RoomTile[]> {
  const [roomsR, invR] = await readAll([
    { sql: `SELECT r.id, r.code, r.rent, r.floor_label, r.kind, t.name tname, t.phone, t.people,
              (SELECT MAX(x.move_out) FROM tenants x WHERE x.room_id=r.id AND x.active=0) last_out,
              ${MARKED_VACANT} marked
            FROM rooms r LEFT JOIN tenants t ON t.room_id=r.id AND t.active=1 WHERE r.house_id=? ORDER BY r.code`, args: [currentMonth(), houseId] },
    { sql: `SELECT i.room_id, i.month, i.total, i.due_date, i.period_start, i.state, COALESCE((SELECT SUM(amount) FROM payments WHERE invoice_id=i.id),0) paid,
              EXISTS(SELECT 1 FROM invoice_lines l WHERE l.invoice_id=i.id AND l.label='Nợ kỳ trước') carries
            FROM invoices i JOIN rooms r ON r.id=i.room_id WHERE r.house_id=?`, args: [houseId] },
  ]);
  const rooms = roomsR as { id: number; code: string; rent: number; floor_label: string; kind: string; tname: string | null; phone: string | null; people: number | null; last_out: string | null; marked: number }[];
  const inv = invR as { room_id: number; month: string; total: number; due_date: string; period_start: string | null; state: string; paid: number; carries: number }[];
  const t0 = today();
  const out: RoomTile[] = rooms.map((r) => {
    const { debt, late } = roomDebt(inv.filter((i) => i.room_id === r.id).map((i) => ({ ...i, due_date: overdueDate(i.period_start, i.due_date), carriesDebt: !!Number(i.carries) })), t0);
    const f = r.floor_label ? { n: floorOrder(r.floor_label), label: r.floor_label } : floorOf(r.code);
    const marked = !!Number(r.marked);
    const vacant = r.tname === null || marked;
    let vacantDays: number | null = null;
    if (vacant && !marked && r.last_out && /^\d{4}-\d{2}-\d{2}$/.test(r.last_out)) {
      vacantDays = Math.max(0, Math.round((Date.parse(t0) - Date.parse(r.last_out)) / 86400000));
    }
    return {
      id: r.id, code: r.code, floor: f.n, floorLabel: f.label, kind: r.kind, tenant: vacant ? null : r.tname, phone: vacant ? "" : r.phone ?? "", people: vacant ? null : r.people, rent: r.rent,
      status: vacant ? "vacant" : debt > 0 ? (late ? "overdue" : "debt") : "ok", debt: r.tname === null ? 0 : debt, vacantDays,
    };
  });
  // Số phòng sắp xếp tự nhiên (2, 10 sau 9...)
  return out.sort((a, b) => a.floor - b.floor || a.code.localeCompare(b.code, "vi", { numeric: true }));
}
