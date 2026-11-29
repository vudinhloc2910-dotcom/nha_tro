/** Cách tính nợ của một phòng (tab Phòng và trang từng phòng dùng chung). Hàm thuần, không đụng database. */
export type DebtInv = {
  month: string; total: number; paid: number; due_date: string; state: string;
  /** Hóa đơn này đã gồm dòng "Nợ kỳ trước" (số còn thiếu đã chứa nợ các tháng cũ) */
  carriesDebt: boolean;
};

/**
 * Chỉ tính hóa đơn ĐÃ TỚI HẠN mà chưa thu đủ; hóa đơn chưa tới hạn không phải nợ.
 * Không cộng trùng: hóa đơn mới nhất có dòng "Nợ kỳ trước" đã chứa nợ các tháng cũ nên các hóa đơn cũ hơn bỏ qua.
 */
export function roomDebt(invs: DebtInv[], today: string): { debt: number; late: boolean } {
  const due = invs
    .filter((i) => i.total - i.paid > 0 && (i.state === "overdue" || i.due_date <= today))
    .sort((a, b) => b.month.localeCompare(a.month));
  const top = due[0];
  const mine = top && top.carriesDebt ? [top] : due;
  const debt = mine.reduce((a, i) => a + (i.total - i.paid), 0);
  const late = mine.some((i) => i.state === "overdue" || (i.state !== "unpaid" && i.due_date < today));
  return { debt, late };
}
