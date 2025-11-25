// app.js
import express from "express";
import cors from "cors";
import morgan from "morgan";
import translateRouter from "./routers/translateRoute.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.json({ message: "API running 🚀" });
});

app.use("/api/translate", translateRouter);

export default app;
