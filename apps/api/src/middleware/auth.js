import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { query } from "../db/index.js";

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length)
      : "";

    if (!token) {
      res.status(401).json({ error: "Missing auth token" });
      return;
    }

    const payload = jwt.verify(token, config.jwtSecret);
    const userResult = await query(
      "SELECT id, email, created_at FROM users WHERE id = $1",
      [payload.userId]
    );

    const user = userResult.rows[0];
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      createdAt: user.created_at
    };

    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

