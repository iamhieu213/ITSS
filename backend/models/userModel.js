import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true },
    password: { type: String, default: null },
    provider: { type: String, enum: ["local", "google"], default: "local" },
    googleId: { type: String, default: null },
    role: { type: String, default: "teacher" },
    isVerified: { type: Boolean, default: false },
    // Lưu token để phục vụ cho việc đăng nhập
    accessToken: { type: String, default: null },
    refreshToken: { type: String, default: null }
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
