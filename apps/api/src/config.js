import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });
dotenv.config();

function parseAllowedOrigins(input) {
  return String(input || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const config = {
  port: Number(process.env.PORT || 4000),
  databaseUrl:
    process.env.DATABASE_URL ||
    "postgres://postgres:postgres@localhost:5432/english_life",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.0-flash",
  jwtSecret: process.env.JWT_SECRET || "dev-only-change-me",
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:5173",
  allowedOrigins: parseAllowedOrigins(
    process.env.WEB_ORIGIN || "http://localhost:5173"
  )
};
