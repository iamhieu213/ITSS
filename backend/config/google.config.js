import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/userModel.js";

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: process.env.GOOGLE_CALLBACK_URL || "/api/auth/google/callback",
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const googleEmail = profile.emails[0].value;
                const googleId = profile.id;

                // Kiểm tra user đã tồn tại hay chưa (theo googleId)
                let user = await User.findOne({ googleId: googleId });

                // Nếu chưa có user google -> kiểm tra email trùng
                if(!user){
                    const existingEmailUser = await User.findOne({ email: googleEmail });

                    if(existingEmailUser){
                        // Nếu email đã tồn tại (tài khoản local), liên kết Google với user hiện có
                        user = existingEmailUser;
                        user.googleId = googleId;
                        if (!user.provider) {
                            user.provider = "local";
                        }
                        user.isVerified = true;
                        await user.save();
                    }

                    // Nếu chưa có user nào thì tạo tài khoản mới
                    if(!user){
                        user = new User({
                            name: profile.displayName,
                            email: googleEmail,
                            provider: "google",
                            googleId: googleId,
                            isVerified: true,
                        });
                        await user.save();
                    }
                }

                return done(null, user);
            }catch(error){
                console.error("Lỗi khi đăng nhập Google:", error);
                return done(error, null);
            }
        }
    )
);

passport.serializeUser((user, done) => done(null, user._id));
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});