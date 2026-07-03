import { Router, type IRouter } from "express";
import { AdminLoginBody, AdminLoginResponse } from "@workspace/api-zod";
import { verifyPassword, createAdminToken } from "../lib/adminAuth";

const router: IRouter = Router();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; windowStart: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    attempts.set(ip, { count: 1, windowStart: now });
    return false;
  }
  entry.count += 1;
  if (attempts.size > 1000) {
    for (const [key, value] of attempts) {
      if (now - value.windowStart > WINDOW_MS) attempts.delete(key);
    }
  }
  return entry.count > MAX_ATTEMPTS;
}

router.post("/admin/login", (req, res) => {
  const ip = req.ip ?? "unknown";
  if (isRateLimited(ip)) {
    req.log.warn({ ip }, "admin login rate limited");
    res.status(429).json({ error: "محاولات كثيرة — حاولي مرة أخرى بعد 15 دقيقة" });
    return;
  }
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "طلب غير صالح" });
    return;
  }
  if (!verifyPassword(parsed.data.password)) {
    req.log.warn("admin login failed");
    res.status(401).json({ error: "كلمة المرور غير صحيحة" });
    return;
  }
  attempts.delete(ip);
  const data = AdminLoginResponse.parse({ token: createAdminToken() });
  res.json(data);
});

export default router;
