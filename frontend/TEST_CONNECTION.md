# Hướng dẫn Test Kết nối Backend

## Kiểm tra kết nối

### 1. Đảm bảo Backend đang chạy
```bash
cd backend
npm start
```
Backend sẽ chạy tại: `http://localhost:5000`

### 2. Đảm bảo Frontend đang chạy
```bash
cd frontend
npm start
```
Frontend sẽ chạy tại: `http://localhost:3000`

### 3. Test các chức năng Translate

#### Test Document Viewer:
1. Đăng nhập vào hệ thống
2. Vào trang List, click "View" trên một item
3. Chọn text trong Document Viewer
4. Chọn một option từ dropdown (フリガナ, 定義, 例)
5. Kết quả dịch sẽ hiển thị ở góc trên bên phải

#### Test Chatbox:
1. Vào trang Chatbox (click nút "Chatbox" ở header)
2. Click nút "翻訳" trên một message
3. Bản dịch sẽ hiển thị dưới message gốc

### 4. Kiểm tra API trực tiếp

Mở browser console và chạy:
```javascript
// Test health check
fetch('http://localhost:5000/api/translate/health')
  .then(res => res.json())
  .then(data => console.log('Health:', data));

// Test translate text
fetch('http://localhost:5000/api/translate/text', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Hello', from: 'auto', to: 'vi' })
})
  .then(res => res.json())
  .then(data => console.log('Translate:', data));
```

## Lưu ý

- Đảm bảo backend có file `.env` với `GEMINI_API_KEY`
- Nếu backend chạy ở port khác, cập nhật `REACT_APP_API_URL` trong `.env` của frontend
- Kiểm tra CORS nếu gặp lỗi khi gọi API

