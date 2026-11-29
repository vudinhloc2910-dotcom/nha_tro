"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { markLandlordPaid } from "./actions";
import { vnd } from "@/lib/format";
import type { LandlordAlert } from "@/lib/landlord-due";

const KEY = "landlord-popup-seen";
const dmy = (iso: string) => iso.split("-").reverse().join("/");

/** Khung nhắc đóng tiền chủ nhà giữa màn hình: hiện một lần mỗi lần mở tab/tải lại web, cho đến khi bấm "Đã đóng". */
export function LandlordPopup({ alerts }: { alerts: LandlordAlert[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (alerts.length === 0) return;
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch { /* không dùng được thì vẫn hiện */ }
    if (!seen) setOpen(true);
  }, [alerts.length]);

  function close() {
    setOpen(false);
    try { sessionStorage.setItem(KEY, "1"); } catch { /* bỏ qua */ }
  }

  async function paid(houseId: number) {
    setBusy(houseId); setErr("");
    try {
      const res = await markLandlordPaid(houseId);
      if (!res.ok) setErr(res.error ?? "Chưa lưu được");
      else router.refresh();
    } catch { setErr("Chưa lưu được, thử lại"); }
    setBusy(null);
  }

  if (!open || alerts.length === 0) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Nhắc đóng tiền chủ nhà">
      <div className="max-h-[85vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-5 shadow-2xl">
        <h2 className="text-lg font-bold text-amber-900">Sắp tới hạn đóng tiền chủ nhà</h2>
        <p className="mt-0.5 text-sm text-gray-600">Các nhà dưới đây còn không quá 10 ngày hoặc đã quá hạn đóng tiền cho chủ nhà.</p>
        <ul className="mt-3 space-y-2">
          {alerts.map((a) => {
            const late = a.days < 0;
            return (
              <li key={a.houseId} className={`rounded-xl border p-3 ${late ? "border-red-300 bg-red-50" : "border-amber-300 bg-amber-50"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-gray-900">{a.houseName}</div>
                    <div className="text-sm text-gray-700">Hạn {dmy(a.due)} · {a.amount > 0 ? vnd(a.amount) : "chưa có số tiền"} · {a.cycle} tháng/lần</div>
                    <div className={`text-sm font-semibold ${late ? "text-red-700" : "text-amber-800"}`}>{late ? `Đã quá hạn ${-a.days} ngày` : a.days === 0 ? "Hạn là hôm nay" : `Còn ${a.days} ngày`}</div>
                  </div>
                  <button type="button" disabled={busy === a.houseId} onClick={() => void paid(a.houseId)}
                    className="shrink-0 rounded-lg bg-brand-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-60">{busy === a.houseId ? "Đang lưu…" : "Đã đóng"}</button>
                </div>
              </li>
            );
          })}
        </ul>
        {err && <p className="mt-2 text-sm font-medium text-red-700">{err}</p>}
        <div className="mt-4 text-right"><button type="button" onClick={close} className="rounded-lg border border-gray-300 bg-white px-4 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50">Đóng</button></div>
      </div>
    </div>
  );
}
