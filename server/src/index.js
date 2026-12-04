import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || "development-only-change-me";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "../data");
const dbFile = path.join(dataDir, "users.json");

app.use(cors({ origin: ["http://localhost:5173"], credentials: true }));
app.use(express.json({ limit: "20kb" }));

// Для учебного MVP используем JSON-файл вместо полноценной СУБД.
// Перед публикацией проекта следует заменить это хранилище на PostgreSQL.
function readUsers() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, "[]", "utf8");
  return JSON.parse(fs.readFileSync(dbFile, "utf8"));
}
function writeUsers(users) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(dbFile, JSON.stringify(users, null, 2), "utf8");
}
function publicUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}
function createToken(user) {
  return jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "7d" });
}

// Middleware проверяет подпись токена и загружает пользователя в req.user.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = readUsers().find(item => item.id === payload.sub);
    if (!user) return res.status(401).json({ error: "Аккаунт не найден" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Сессия истекла. Войдите снова." });
  }
}

app.get("/api/health", (_req, res) => res.json({ status: "ok", name: "NOX API" }));

app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (name.length < 2 || name.length > 24) return res.status(400).json({ error: "Имя должно содержать от 2 до 24 символов" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Укажите корректный email" });
  if (password.length < 8) return res.status(400).json({ error: "Пароль должен содержать минимум 8 символов" });
  const users = readUsers();
  if (users.some(user => user.email === email)) return res.status(409).json({ error: "Аккаунт с таким email уже существует" });
  const passwordHash = await bcrypt.hash(password, 12);
  const user = { id: crypto.randomUUID(), name, email, passwordHash, xp: 0, wins: 0, level: 1 };
  users.push(user); writeUsers(users);
  res.status(201).json({ token: createToken(user), user: publicUser(user) });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = readUsers().find(item => item.email === email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ error: "Неверная почта или пароль" });
  res.json({ token: createToken(user), user: publicUser(user) });
});

app.get("/api/auth/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

app.patch("/api/profile", requireAuth, (req, res) => {
  const users = readUsers();
  const index = users.findIndex(item => item.id === req.user.id);
  if (index < 0) return res.status(404).json({ error: "Пользователь не найден" });
  // Сервер сам ограничивает прирост, чтобы клиент не мог отправить бесконечные значения.
  const xpGain = Math.max(0, Math.min(100, Number(req.body.xp) || 0));
  const winGain = Math.max(0, Math.min(1, Number(req.body.wins) || 0));
  users[index].xp += xpGain;
  users[index].wins += winGain;
  users[index].level = Math.floor(users[index].xp / 200) + 1;
  writeUsers(users);
  res.json({ user: publicUser(users[index]) });
});

app.listen(PORT, () => console.log(`NOX API listening on http://localhost:${PORT}`));
