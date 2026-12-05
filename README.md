# Tạo Bill KD Ngoài

Web tĩnh (HTML + JS), chạy độc lập trên trình duyệt, không cần Claude, không cần server.
Import file Excel của đối tác → xuất file bill đúng mẫu import hệ thống Logistic (đối tác 561).

## Cách dùng
1. Mở trang (GitHub Pages) hoặc tải repo về rồi mở `index.html` bằng Chrome/Edge.
2. Nhập Mã số nhân viên + SĐT (trang tự nhớ trên máy).
3. Kéo thả file Excel đối tác (tự nhận cột PO / Mã PO / Số PO…, Số hóa đơn, SL, Mã kho, Mã SP, Trọng lượng…).
4. Chọn KTT phát cuối, gán trọng lượng/kích thước nếu thiếu → **Xuất file Excel import**.
   - **Xuất tổng SP theo KTT phát**: file Excel 3 sheet (Tổng theo KTT · Chi tiết SP theo KTT · Chi tiết bill), tính theo các KTT đang chọn.
5. Tạo bill tự động (khuyên dùng):
   - Cài 1 lần: kéo nút "⚡ Tạo Bill KD" (mục 4 trên trang) lên thanh bookmark.
   - Mở Logistic → TransportShipping, đăng nhập → bấm bookmark → trang tạo bill mở dạng khung nổi trên Logistic.
   - Import file, chọn KTT → "Tạo bill trên Logistic": tự kiểm tra số dòng, Import file → Upload → đọc kết quả → bấm "Tải file PDF chứng từ".
   Cách tay: Tạo mới → Import Excel → Import file → chọn file → Upload File.

## Quy tắc đang áp dụng
- Kho gửi 2393, Đối tác VC 561, Hình thức VC 105, Số kiện mặc định 1 (sửa được từng bill, hoặc lấy cột Số kiện trong file), Kiểm đếm 1, Đóng kiện gỗ 0, Loại chứng từ 5.
- Tên người gửi: "HCM - Kho TT ĐMX Bình Dương".
- 1 PO = 1 bill. Thiếu Mã kho → lấy từ đầu mã PO (VD 00287PO… → kho 287).
- Họ tên người nhận = user 58423; thiếu SĐT người nhận → điền SĐT người gửi.
- Ghi chú bill: `PO: … - HĐ: … - Tổng SP: … - KTT phát: <tên kho trung tâm>`.
- Có cột Trọng lượng trong file thì lấy luôn; không có thì tra Master data theo Mã SP.

## Dữ liệu nguồn
- Bảng Tuyến KTT (mã kho → KTT phát cuối, tỉnh) nhúng sẵn trong `index.html` (bản 04/12/2026).
- Cập nhật: mục 5 trên trang → tải file Tuyến GNNB (tab "Tuyến Tổng hợp") và file Master data. Dữ liệu lưu trong trình duyệt của máy đó.

## Cấu trúc
- `index.html` — giao diện + toàn bộ xử lý.
- `bkd-logistic.js` — script chạy trong trang Logistic (nạp bằng bookmark): mở khung nổi, nhận file, tự import, đọc kết quả, tải PDF.
- `lib/xlsx.full.min.js` — SheetJS 0.18.5 (đọc/ghi Excel, chạy offline).
