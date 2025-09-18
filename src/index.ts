import app from "./app.js";
import dotenv from "dotenv";

dotenv.config();

const PORT: number = parseInt(process.env.PORT || "4000", 10);

app.listen(PORT, () => {
  console.log(`✅ Server is running at http://localhost:${PORT}`);
});
