# Hướng dẫn cấu hình Google OAuth

## Lỗi "origin_mismatch" - Cách khắc phục

### Bước 1: Vào Google Cloud Console
1. Truy cập: https://console.cloud.google.com/
2. Chọn project của bạn
3. Vào **APIs & Services** > **Credentials**
4. Tìm OAuth 2.0 Client ID của bạn
5. Click vào để chỉnh sửa

### Bước 2: Cấu hình Authorized JavaScript origins
Trong phần **"Authorized JavaScript origins"**, thêm:
```
http://localhost:5000
```tô
⚠️ **Lưu ý**: Không có dấu `/` ở cuối

### Bước 3: Cấu hình Authorized redirect URIs (nếu cần)
Trong phần **"Authorized redirect URIs"**, thêm:
```
http://localhost:3000/api/auth/google/callback
```

### Bước 4: Lưu và đợi
- Click **"Save"**
- Đợi 1-2 phút để Google cập nhật
- Xóa cache trình duyệt hoặc dùng chế độ ẩn danh

## Cấu hình Environment Variables

### Backend (.env trong thư mục `backend/`)
```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/your-database-name
JWT_SECRET=your-super-secret-jwt-key
JWT_RESET_SECRET=your-reset-password-secret
GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_GOOGLE_CLIENT_SECRET
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### Frontend (.env trong thư mục `frontend/`)
```env
PORT=5000
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
```

## Kiểm tra

Sau khi cấu hình:
- Backend chạy trên: http://localhost:3000
- Frontend chạy trên: http://localhost:5000
- Google OAuth sẽ hoạt động từ: http://localhost:5000

