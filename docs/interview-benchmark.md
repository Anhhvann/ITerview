# Đánh giá thử khả năng chấm phỏng vấn

Ngày chạy: 14/12/2026. Mô hình: Viettel NetMind Qwen3.8-27B-FP8. Bài thử dùng API phiên phỏng vấn của ứng dụng ở chế độ mô phỏng và dữ liệu trả lời do nhóm xây dựng.

## Cách thử

- Ba câu hỏi tiếng Việt ở cấp Junior, mỗi câu thuộc một hướng: Data, Frontend hoặc Software.
- Mỗi câu có bốn câu trả lời: đúng, thiếu ý, sai và lạc đề. Khoảng điểm tham chiếu được đặt trước khi gọi mô hình. Thang điểm là 0–10. Câu lạc đề còn phải được nhận diện với nhãn tương ứng.
- Mỗi mẫu được gửi trong một phiên độc lập. Kết quả lưu câu hỏi, câu trả lời, khoảng điểm tham chiếu, điểm của mô hình, nhận xét, trích dẫn và hành động tiếp theo.
- Tiêu chí kỹ thuật đối chiếu với tài liệu [PostgreSQL về JOIN](https://www.postgresql.org/docs/current/tutorial-join.html), [W3C về nhãn biểu mẫu](https://www.w3.org/WAI/tutorials/forms/labels/) và [RFC 9110 về tính lũy đẳng](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2).

## Kết quả

Lần đầu, 9/12 mẫu đạt tiêu chí tham chiếu. Cả ba mẫu lạc đề bị ghi là lỗi đánh giá. Ứng dụng yêu cầu điểm theo tiêu chí dù mô hình có thể nhận diện lạc đề mà để trống các điểm thành phần. Sau khi sửa, ứng dụng chấp nhận nhãn lạc đề có trích dẫn khớp lời đáp và nhận xét, quy về 0 điểm ở mức độ đáp ứng câu hỏi và chuyển sang làm rõ câu hỏi.

Lần chạy lại đạt 12/12 theo tiêu chí tham chiếu. Ba câu lạc đề đều được nhận diện và dẫn tới câu hỏi làm rõ.

| Hướng | Đúng | Thiếu ý | Sai | Lạc đề |
|---|---:|---:|---:|---:|
| Data | 10 | 4 | 2 | 0 |
| Frontend | 8 | 4 | 2 | 0 |
| Software | 8 | 4 | 2 | 0 |

Xem [điểm, nhận xét và trích dẫn cho từng mẫu](./interview-benchmark-results.jsonl).

## Chạy lại

Chạy tại thư mục dự án với nhà cung cấp AI đã được cấu hình trong `.env.local`. Lệnh dưới đây dùng PowerShell.

```powershell
$env:INTERVIEW_DEBUG_ENGINE = 'viettel-qwen'
npm exec -- tsx scripts/interview-debug-live.ts benchmark
```

Đọc các dòng bắt đầu bằng `RESULT benchmark`. Mỗi hướng có một dòng kết quả. Điểm có thể thay đổi giữa các lần chạy mô hình.

## Giới hạn

Đây là phép thử chức năng quy mô nhỏ với mẫu tự soạn và mốc tham chiếu của nhóm phát triển. Kết quả chưa đo độ đồng thuận với giám khảo độc lập hay chất lượng trên câu trả lời của ứng viên thật. Phép thử chưa bao gồm các cấp độ khác, tiếng Anh và nhận dạng giọng nói qua micro thật.
