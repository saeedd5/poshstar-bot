// tbot/server.js
import 'dotenv/config';
import express from 'express';
import AdminJS from 'adminjs';
import AdminJSExpress from '@adminjs/express';
import { Database, Resource } from '@adminjs/prisma';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import { prisma } from './src/config/db.js';

import { adminOptions } from './src/admin/options.js';
import { setupBot } from './src/bot/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3003;

// --- 1. تنظیمات CORS برای ارتباط با فرانت‌اند ---
const allowedOrigins = [process.env.FRONTEND_URL, 'https://poshstar.org'];
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// --- 2. فایل‌های استاتیک ---
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

AdminJS.registerAdapter({ Database, Resource });

const startServer = async () => {
  const admin = new AdminJS(adminOptions);
  app.use(session({
    secret: process.env.ADMIN_COOKIE_PASSWORD || 'secret-key',
    resave: false, saveUninitialized: true,
  }));
  const adminRouter = AdminJSExpress.buildRouter(admin);
  app.use(admin.options.rootPath, adminRouter);

  // ==========================================
  // 🌐 WEB APP API (مسیرهای ارتباطی برای Next.js)
  // ==========================================

  // گرفتن تمام محصولات با جزئیات کامل
  app.get('/api/products', async (req, res) => {
    try {
      const products = await prisma.product.findMany({
        include: { breeder: true } // تگ‌ها و قیمت‌ها در JSON هستند
      });
      res.json(products);
    } catch (e) { res.status(500).json({ error: 'Server Error' }); }
  });

  // گرفتن یک محصول خاص با آیدی
  app.get('/api/products/:id', async (req, res) => {
    try {
      const product = await prisma.product.findUnique({
        where: { id: req.params.id },
        include: { breeder: true }
      });
      if (product) res.json(product);
      else res.status(404).json({ error: 'Product not found' });
    } catch (e) { res.status(500).json({ error: 'Server Error' }); }
  });

  // گرفتن لیست تمام دسته‌ها، تگ‌ها و Breederها برای فیلتر
  app.get('/api/filters', async (req, res) => {
    try {
      const [categories, tags, breeders] = await Promise.all([
        prisma.category.findMany(),
        prisma.tag.findMany(),
        prisma.breeder.findMany(),
      ]);
      res.json({ categories, tags, breeders });
    } catch (e) { res.status(500).json({ error: 'Server Error' }); }
  });

  // (می‌توانید APIهای دیگر مثل ثبت سفارش را اینجا اضافه کنید)

  // ==========================================

  if (process.env.BOT_TOKEN) {
    const bot = setupBot(process.env.BOT_TOKEN);
    bot.launch().catch((err) => console.error('Bot Error:', err));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Backend (Bot, Admin, API) is running on port ${PORT}`);
  });
};

startServer();