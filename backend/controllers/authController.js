import { registerService, LoginService, LogoutService, sendOtpService, verifyOtpService, resetPasswordService, googleLoginService } from "../services/authService.js";

export const registerController = async (req, res, next) => {
    try {
        const { name, email, password, confirmPassword } = req.body;
        const newUser = await registerService({ name, email, password, confirmPassword });
        
        // Không trả về password trong response
        const userResponse = {
            _id: newUser._id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            provider: newUser.provider,
            isVerified: newUser.isVerified,
            createdAt: newUser.createdAt,
            updatedAt: newUser.updatedAt
        };

        return res.status(201).json({ 
            success: true,
            message: 'User registered successfully', 
            data: userResponse 
        });
    } catch (error) {
        // Phân loại lỗi
        if (error.message === 'Email already in use') {
            return res.status(409).json({ 
                success: false,
                message: error.message 
            });
        }
        if (error.message === 'All fields are required' || error.message === 'Passwords do not match') {
            return res.status(400).json({ 
                success: false,
                message: error.message 
            });
        }
        // Lỗi khác sẽ được middleware xử lý
        next(error);
    }
}

export const LoginController = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await LoginService({ email, password });
        res.status(200).json({
            success: true,
            message: "Dang nhap thanh cong",
            data: user,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

export const LogoutController = async (req,res) => {
    try {
        // Ưu tiên lấy token từ header Authorization: Bearer <token>
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
        // Cho phép fallback qua body.email nếu cần
        const { email } = req.body || {};

        const result = await LogoutService({ token, email });

        res.status(200).json({
            success: true,
            message: result.message
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

//Quen mat khau
//Buoc 1: Gui ma OTP ve gmail
export const sendOtpEmail = async(req,res) => {
    try{
        const { email } = req.body;
    if(!email){
        return res.status(400).json({
            success: false,
            message: "Email la bat buoc",
        })
    };
    const result = await sendOtpService(email);
    res.status(200).json({
        success: true,
        message: "Gui ma xac thuc thanh cong",
        result,
    })
    }catch(error){
        // Xác định status code dựa trên loại lỗi
        let statusCode = 400;
        if(error.message?.includes('giới hạn') || error.message?.includes('limit')) {
            statusCode = 429; // Too Many Requests
        } else if(error.message?.includes('xác thực') || error.message?.includes('EAUTH')) {
            statusCode = 500; // Internal Server Error
        }
        res.status(statusCode).json({
            success: false,
            message: error.message
        })
    }
    
}

//Buoc 2: Xac thuc ma Otp
export const verifyOtpEmail = async(req,res) => {
    try{
        const { email, otp } = req.body;
       if(!email || !otp) {
          return res.status(400).json({
             success: false,
             message: "Email và OTP là bắt buộc",
          });
       }
       
       const result = await verifyOtpService(email, otp);
       res.status(200).json({
         success: true,
         ...result,
       });
    }catch(error){
        res.status(400).json({
            success: false,
            message: error.message
        })
    }
}

//dat lai mat khau
export const resetPassword = async (req,res) => {
   try{
      const { token, newPassword } = req.body;
      if(!token || !newPassword) {
         return res.status(400).json({
            success: false,
            message: "Token và mật khẩu mới là bắt buộc",
         });
      }
      
      const result = await resetPasswordService(token, newPassword);
      res.status(200).json({
         success: true,
         ...result,
      });
   }catch(err){
      res.status(404).json({
         success: false,
         message: err.message || "Lỗi khi đặt lại mật khẩu",
      });
   }
}

//Dang nhap Google
export const googleLoginController = async (req, res) => {
    try {
        const { idToken } = req.body;
        
        if (!idToken) {
            return res.status(400).json({
                success: false,
                message: "Google IDトークンは必須です",
            });
        }

        const result = await googleLoginService(idToken);
        
        res.status(200).json({
            success: true,
            message: "Googleログインに成功しました",
            data: result,
        });
    } catch (error) {
        let statusCode = 400;
        if (error.message?.includes('JWT_SECRET') || error.message?.includes('GOOGLE_CLIENT_ID')) {
            statusCode = 500;
        } else if (error.message?.includes('đã được đăng ký')) {
            statusCode = 409;
        }
        
        res.status(statusCode).json({
            success: false,
            message: error.message || "Googleログインに失敗しました",
        });
    }
}