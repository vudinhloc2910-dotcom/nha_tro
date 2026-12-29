/**
 * Phòng được bấm "Trống" ở bảng Hóa đơn tháng (khách vẫn còn trong hồ sơ).
 * Dùng trong câu SQL có bảng rooms tên r; mỗi lần dùng cần truyền thêm MỘT tham số tháng (YYYY-MM).
 */
export const MARKED_VACANT = "COALESCE((SELECT value FROM room_month WHERE room_id=r.id AND key='vacant' AND month<=? ORDER BY month DESC LIMIT 1),'0')='1'";
/** Đang thuê = có khách và không bị đánh dấu trống. */
export const OCCUPIED = `(EXISTS (SELECT 1 FROM tenants t WHERE t.room_id=r.id AND t.active=1) AND NOT ${MARKED_VACANT})`;
