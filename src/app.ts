import express from "express";
import type { Request, Response } from "express";
import cors from "cors";

// router
import authRouter from "./routes/auth.routes.js";

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
  })
);

// router
app.use("/api/auth", authRouter);

/** test */
app.get("/", (req: Request, res: Response) => {
  res.send("Hello from Express + TypeScript!");
});

export default app;
