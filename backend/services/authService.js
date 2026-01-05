import User from '../models/userModel.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';

export const registerService = async ({ name, email, password, confirmPassword }) => {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new Error('Email already in use');
    }
    if (!name || !email || !password || !confirmPassword) {
        throw new Error('All fields are required');
    }
    if (password !== confirmPassword) {
        throw new Error('Passwords do not match');
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
        name,
        email,
        password: hashedPassword
    });
    return await newUser.save();
};

export const LoginService = async ({ email, password }) => {
    if (!email || !password) {
        throw new Error("Vui long nhap du thong tin dang nhap!");
    }

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET không được cấu hình. Vui lòng kiểm tra biến môi trường.");
    }

    const user = await User.findOne({ email });
    if (!user) throw new Error("Tai khoan khong ton tai!");

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new Error("Mat khau khong chinh xac!");

    const accessToken = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1d' },
    );

    const refreshToken = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
        { expiresIn: '7d' },
    );

    // Lưu token vào user
    user.accessToken = accessToken;
    user.refreshToken = refreshToken;
    await user.save();

    // Không trả password về client
    const userResponse = user.toObject();
    delete userResponse.password;

    return {
        accessToken,
        refreshToken,
        user: userResponse
    };
};

// Dang xuat: nhan token (Authorization Bearer) hoac email de xac dinh user
export const LogoutService = async ({ token, email }) => {
    if (!token && !email) {
        throw new Error("Token khong hop le!");
    }

    const query = [];
    if (token) {
        query.push({ accessToken: token }, { refreshToken: token });
    }
    if (email) {
        query.push({ email });
    }

    const user = await User.findOne({ $or: query });
    if (!user) throw new Error("Token khong hop le hoac da het han!");

    user.accessToken = null;
    user.refreshToken = null;
    await user.save();

    return { message: "Dang xuat thanh cong" };
};

//api quen mat khau
export const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

export const sendEmail = async (to, subject, text) => {
   try {
     const mailOptions = {
       from: `"Docify Support" <${process.env.EMAIL_USER}>`,
       to,
       subject,
       text,
     };
     
     await transporter.sendMail(mailOptions);
   } catch (error) {
     // Xử lý lỗi Gmail limit
     if (error.responseCode === 550 || error.message?.includes('Daily user sending limit')) {
       throw new Error('Đã vượt quá giới hạn gửi email hàng ngày. Vui lòng thử lại sau 24 giờ hoặc liên hệ quản trị viên.');
     }
     // Xử lý lỗi xác thực
     if (error.code === 'EAUTH' || error.message?.includes('Invalid login')) {
       throw new Error('Lỗi xác thực email. Vui lòng kiểm tra cấu hình EMAIL_USER và EMAIL_PASS.');
     }
     // Lỗi khác
     throw new Error(`Không thể gửi email: ${error.message || 'Lỗi không xác định'}`);
   }
}

let otpStore = {};

export const sendOtpService = async(email) => {
    const user = await User.findOne({ email });
    if(!user)throw new Error("User not found!");

    // Kiểm tra xem đã có OTP chưa hết hạn chưa (tránh spam)
    if(otpStore[email]) {
        throw new Error("OTP đã được gửi. Vui lòng đợi vài phút trước khi yêu cầu lại.");
    }

    //Tao OTP ngau nhien
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    otpStore[email] = otp;

    setTimeout( () => delete otpStore[email], 5*60*1000); //sau 5p xoa otp

    try {
        await sendEmail(email, "Mã xác thực quên mật khẩu", `Mã OTP của bạn là: ${otp}`);
    } catch (error) {
        // Xóa OTP nếu gửi email thất bại
        delete otpStore[email];
        throw error;
    }

    return {
        message: "OTP sent to email"
    };
}

export const verifyOtpService = async (email, otp) => {
   if(otpStore[email] !== otp)throw new Error("Invalid or expired OTP");

   // Sử dụng JWT_RESET_SECRET hoặc fallback về JWT_SECRET
   const resetSecret = process.env.JWT_RESET_SECRET || process.env.JWT_SECRET;
   if(!resetSecret) {
       throw new Error("JWT secret không được cấu hình. Vui lòng kiểm tra biến môi trường JWT_SECRET hoặc JWT_RESET_SECRET.");
   }

   const token = jwt.sign(
    { email },
    resetSecret,
    {expiresIn: "10m"}
   );

   delete otpStore[email]; //Xoa OTP sau khi xac thuc thanh cong

   return { message: "Xac thuc OTP thanh cong", token};
}

export const resetPasswordService = async(token, newPassword) => {
    try{
       // Sử dụng JWT_RESET_SECRET hoặc fallback về JWT_SECRET
       const resetSecret = process.env.JWT_RESET_SECRET || process.env.JWT_SECRET;
       if(!resetSecret) {
           throw new Error("JWT secret không được cấu hình. Vui lòng kiểm tra biến môi trường JWT_SECRET hoặc JWT_RESET_SECRET.");
       }

       const decoded = jwt.verify(token, resetSecret);
       const user = await User.findOne({ email: decoded.email });

       if(!user)throw new Error("Khong tim thay nguoi dung");

       const hashed = await bcrypt.hash(newPassword, 10);
       user.password = hashed;
       await user.save();

       return{ message: 'Dat lai mat khau thanh cong! '};
      }catch(error){
        // Nếu là lỗi về secret, trả về lỗi cụ thể
        if(error.message?.includes('secret')) {
            throw error;
        }
        throw new Error("Token khong hop le hoac da het han!")
    }
}

// Google Login Service
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleLoginService = async (idToken) => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET が設定されていません。環境変数を確認してください。");
        }

        if (!process.env.GOOGLE_CLIENT_ID) {
            throw new Error("GOOGLE_CLIENT_ID が設定されていません。");
        }

        // Verify Google ID token
        const ticket = await client.verifyIdToken({
            idToken: idToken,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        const { email, name, sub: googleId, picture } = payload;

        if (!email) {
            throw new Error("Googleアカウントからメールアドレスを取得できませんでした。");
        }

        // Tìm user theo googleId
        let user = await User.findOne({ googleId: googleId });
        
        if (!user) {
            // Kiểm tra xem email đã tồn tại chưa
            const existingUser = await User.findOne({ email: email });
            
            if (existingUser) {
                // Nếu email đã tồn tại (đã đăng ký local hoặc phương thức khác),
                // liên kết luôn tài khoản Google với user hiện có
                user = existingUser;
                user.googleId = googleId;
                // Giữ nguyên provider hiện tại nếu đã có, nếu chưa thì set là 'local'
                if (!user.provider) {
                    user.provider = 'local';
                }
                user.isVerified = true;
            } else {
                // Tạo user mới
                user = new User({
                    name: name || email.split('@')[0],
                    email: email,
                    provider: 'google',
                    googleId: googleId,
                    isVerified: true,
                });
            }
        } else {
            // Cập nhật thông tin nếu có thay đổi
            if (name && user.name !== name) {
                user.name = name;
            }
        }

        await user.save();

        // Tạo JWT tokens
        const accessToken = jwt.sign(
            { userId: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '1d' },
        );

        const refreshToken = jwt.sign(
            { userId: user._id, email: user.email },
            process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
            { expiresIn: '7d' },
        );

        // Lưu tokens vào user
        user.accessToken = accessToken;
        user.refreshToken = refreshToken;
        await user.save();

        // Không trả password về client
        const userResponse = user.toObject();
        delete userResponse.password;

        return {
            accessToken,
            refreshToken,
            user: userResponse
        };
    } catch (error) {
        if (error.message?.includes('JWT_SECRET') || error.message?.includes('GOOGLE_CLIENT_ID')) {
            throw error;
        }
        throw new Error(`Googleログインに失敗しました: ${error.message || '不明なエラー'}`);
    }
}