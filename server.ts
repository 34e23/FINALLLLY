import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

interface Config {
  siteName: string;
  headerTitle: string;
  headerSubtitle: string;
  timerSeconds: number;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  waitingMessage: string;
  readyMessage: string;
  buttonText: string;
  footerText: string;
  autoRedirect: boolean;
  playSound: boolean;
  openNewTab: boolean;
  enableAdBlockDetector: boolean;
  adBlockMessage: string;
  username: string;
  password: string;
  masterPin: string;
}

interface AdSlot {
  id: string;
  name: string;
  enabled: boolean;
  position: string;
  code: string;
}

interface LinkItem {
  id: string;
  title: string;
  targetUrl: string;
  visits: number;
  completions: number;
  createdAt: string;
}

interface Stats {
  totalVisits: number;
  totalWaitCompletions: number;
  totalAdImpressions: number;
  totalLinkClicks: number;
  slotViews: Record<string, number>;
  dailyStats: Array<{ date: string; visits: number; completions: number; adViews: number }>;
}

interface StoreData {
  config: Config;
  ads: AdSlot[];
  links: LinkItem[];
  stats: Stats;
}

const IS_VERCEL = process.env.VERCEL === "1" || !!process.env.VERCEL;
const DATA_DIR = IS_VERCEL ? "/tmp/data" : path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

const defaultData: StoreData = {
  config: {
    siteName: "منصتي التعليمية المجانية",
    headerTitle: "بوابة التحميل المباشر للكتب والامتحانات والملفات التعليمية",
    headerSubtitle: "يرجى الانتظار ثوانٍ معدودة بينما يتم تشفير وتجهيز رابط التحميل الخاص بك بكل أمان",
    timerSeconds: 10,
    primaryColor: "#2563eb",
    accentColor: "#7c3aed",
    backgroundColor: "light",
    waitingMessage: "جاري فحص وتجهيز الملف التعليمي المطلوب للتحميل...",
    readyMessage: "🎉 تم إعداد وتأكيد الرابط بنجاح! يمكنك الآن الضغط للتحميل مباشرة.",
    buttonText: "تنزيل الملف / الانتقال للرابط الآن 📥",
    footerText: "جميع الحقوق محفوظة © منصتي التعليمية المجانية 2026",
    autoRedirect: false,
    playSound: true,
    openNewTab: true,
    enableAdBlockDetector: true,
    adBlockMessage: "عفواً! يبدو أنك تستخدم برنامج أو إضافة مانع الإعلانات (AdBlocker).\n\nمنصتنا مجانية بالكامل ونسعى لتقديم الخدمات التعليمية للجميع. يرجى إيقاف مانع الإعلانات ثم الضغط على زر 'إعادة الفحص' لإكمال العملية والوصول للرابط.",
    username: "wika2002@",
    password: "maro2004@",
    masterPin: "01022105224"
  },
  ads: [
    {
      id: "slot1",
      name: "المربع 1: بنار علوي رئيسي (Top Header)",
      enabled: true,
      position: "top-header",
      code: `<div style="background: linear-gradient(135deg, #1e293b, #0f172a); border: 2px dashed #3b82f6; border-radius: 12px; padding: 18px; text-align: center; color: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
  <div style="font-weight: bold; font-size: 16px; margin-bottom: 6px; color: #60a5fa;">🎓 إعلان مميز: احصل على دورات التفوق للثانوية العامة مجاناً!</div>
  <div style="font-size: 13px; color: #94a3b8;">اضغط هنا للتسجيل في أقوى مراجعات النهائية وكورسات الشرح المباشرة</div>
</div>`
    },
    {
      id: "slot2",
      name: "المربع 2: إعلان فوق العداد (Above Timer)",
      enabled: true,
      position: "above-timer",
      code: `<div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; text-align: center; color: #334155;">
  <p style="font-weight: bold; font-size: 14px; color: #0284c7; margin:0 0 4px 0;">📚 منصة الاختبارات التفاعلية والأسئلة الشاملة</p>
  <p style="font-size: 12px; margin:0; color: #64748b;">قُم بحل أكثر من 10,000 سؤال مجاناً واختبر مستواك قبل الامتحانات</p>
</div>`
    },
    {
      id: "slot3",
      name: "المربع 3: العمود الجانبي الأيسر (Left Sidebar)",
      enabled: true,
      position: "left-sidebar",
      code: `<div style="background: linear-gradient(180deg, #faf5ff, #f3e8ff); border: 1px solid #d8b4fe; border-radius: 12px; padding: 16px; text-align: center;">
  <div style="font-size: 28px; margin-bottom: 8px;">🚀</div>
  <div style="font-weight: bold; color: #7e22ce; font-size: 14px; margin-bottom: 6px;">حمل كافة الملخصات المترجمة</div>
  <p style="font-size: 12px; color: #6b21a8; line-height: 1.4;">جميع نماذج الإجابة الرسمية للسنوات السابقة متاحة بصيغة PDF مجاناً</p>
</div>`
    },
    {
      id: "slot4",
      name: "المربع 4: العمود الجانبي الأيمن (Right Sidebar)",
      enabled: true,
      position: "right-sidebar",
      code: `<div style="background: linear-gradient(180deg, #ecfdf5, #d1fae5); border: 1px solid #6ee7b7; border-radius: 12px; padding: 16px; text-align: center;">
  <div style="font-size: 28px; margin-bottom: 8px;">📖</div>
  <div style="font-weight: bold; color: #047857; font-size: 14px; margin-bottom: 6px;">قناة التليجرام التعليمية</div>
  <p style="font-size: 12px; color: #065f46; line-height: 1.4;">انضم لأكبر تجمع طلابي للحصول على الملفات والكتب اليومية أولاً بأول</p>
</div>`
    },
    {
      id: "slot5",
      name: "المربع 5: أسفل زر التحميل (Below Button)",
      enabled: true,
      position: "below-button",
      code: `<div style="background: #fffbebfb; border: 1px solid #fde68a; border-radius: 10px; padding: 12px; text-align: center; color: #92400e; font-size: 13px;">
  ⚡ <strong>تنبيه هام:</strong> جميع المذكرات والكتب مرفوعة على سيرفرات سريعة ومجانية 100% لجميع الطلاب.
</div>`
    },
    {
      id: "slot6",
      name: "المربع 6: بنار أسفل الصفحة (Bottom Footer)",
      enabled: true,
      position: "bottom-footer",
      code: `<div style="background: #0f172a; border-top: 3px solid #3b82f6; color: #cbd5e1; padding: 16px; text-align: center; font-size: 13px; border-radius: 8px;">
  ✨ تطبيق منصتنا الهاتفية أصبح متوفراً للاندرويد والايفون - حمل التطبيق الآن وحفظ دروسك أوفلاين.
</div>`
    }
  ],
  links: [
    {
      id: "physics-2026",
      title: "كتاب الفيزياء المنهج الجديد - للصف الثالث الثانوي 2026",
      targetUrl: "https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I/view?usp=sharing",
      visits: 340,
      completions: 295,
      createdAt: new Date().toISOString()
    },
    {
      id: "arabic-exam",
      title: "امتحان اللغة العربية الاسترشادي مع نموذج الإجابة الرسمي",
      targetUrl: "https://www.mediafire.com/file/arabic-exam-2026.pdf/file",
      visits: 210,
      completions: 185,
      createdAt: new Date().toISOString()
    },
    {
      id: "chemistry-summary",
      title: "ملخص الكيمياء العضوية والغير عضوية - جداول الربط",
      targetUrl: "https://example.com/books/chemistry-summary.pdf",
      visits: 125,
      completions: 110,
      createdAt: new Date().toISOString()
    }
  ],
  stats: {
    totalVisits: 675,
    totalWaitCompletions: 590,
    totalAdImpressions: 3540,
    totalLinkClicks: 512,
    slotViews: { slot1: 675, slot2: 675, slot3: 520, slot4: 520, slot5: 590, slot6: 560 },
    dailyStats: [
      { date: "05 أوت", visits: 80, completions: 72, adViews: 432 },
      { date: "06 أوت", visits: 95, completions: 85, adViews: 510 },
      { date: "07 أوت", visits: 110, completions: 98, adViews: 588 },
      { date: "08 أوت", visits: 120, completions: 105, adViews: 630 },
      { date: "09 أوت", visits: 130, completions: 112, adViews: 672 },
      { date: "10 أوت", visits: 140, completions: 118, adViews: 708 },
      { date: "11 أوت", visits: 675, completions: 590, adViews: 3540 }
    ]
  }
};

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      const content = fs.readFileSync(STORE_FILE, "utf-8");
      const parsed = JSON.parse(content);
      // Ensure merged structure in case of new fields
      return {
        config: { ...defaultData.config, ...parsed.config },
        ads: parsed.ads || defaultData.ads,
        links: parsed.links || defaultData.links,
        stats: { ...defaultData.stats, ...parsed.stats }
      };
    } else {
      fs.writeFileSync(STORE_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
      return defaultData;
    }
  } catch (err) {
    console.error("Error reading store.json:", err);
    return defaultData;
  }
}

function saveStore(data: StoreData) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving store.json:", err);
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Store instance
let store = loadStore();

// Middleware for checking admin auth
const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.includes("admin-session-secret-key-2026")) {
    next();
  } else {
    res.status(401).json({ error: "غير مصرح بالدخول (Unauthorized)" });
  }
};

  // --- PUBLIC API ROUTES ---

  // Get public data for visitors
  app.get("/api/public-data", (req, res) => {
    const code = (req.query.code || req.query.link || "") as string;
    
    // Find matching link or default
    let activeLink = store.links.find(l => l.id.toLowerCase() === code.toLowerCase());
    if (!activeLink && store.links.length > 0) {
      activeLink = store.links[0];
    }

    // Filter public config (omit sensitive passwords)
    const { username, password, masterPin, ...publicConfig } = store.config;

    // Filter ads (only return enabled ads code for public view)
    const activeAds = store.ads.map(ad => ({
      id: ad.id,
      name: ad.name,
      enabled: ad.enabled,
      position: ad.position,
      code: ad.enabled ? ad.code : ""
    }));

    res.json({
      config: publicConfig,
      ads: activeAds,
      link: activeLink || {
        id: "default",
        title: "الملف التعليمي العام - المنهج الدراسي",
        targetUrl: "https://drive.google.com",
        visits: 0,
        completions: 0
      }
    });
  });

  // Track visit event
  app.post("/api/track/visit", (req, res) => {
    const { code } = req.body;
    store.stats.totalVisits += 1;

    // Active ads impression count
    const activeAdsCount = store.ads.filter(a => a.enabled).length;
    store.stats.totalAdImpressions += activeAdsCount;

    // Increment slot views
    store.ads.forEach(ad => {
      if (ad.enabled) {
        store.stats.slotViews[ad.id] = (store.stats.slotViews[ad.id] || 0) + 1;
      }
    });

    if (code) {
      const link = store.links.find(l => l.id.toLowerCase() === code.toLowerCase());
      if (link) {
        link.visits += 1;
      }
    }

    saveStore(store);
    res.json({ success: true, totalVisits: store.stats.totalVisits });
  });

  // Track timer completion event
  app.post("/api/track/complete", (req, res) => {
    const { code } = req.body;
    store.stats.totalWaitCompletions += 1;

    if (code) {
      const link = store.links.find(l => l.id.toLowerCase() === code.toLowerCase());
      if (link) {
        link.completions += 1;
      }
    }

    saveStore(store);
    res.json({ success: true, totalCompletions: store.stats.totalWaitCompletions });
  });

  // Track click event
  app.post("/api/track/click", (req, res) => {
    store.stats.totalLinkClicks += 1;
    saveStore(store);
    res.json({ success: true, totalClicks: store.stats.totalLinkClicks });
  });

  // Admin login authentication
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;

    const trimmedUser = (username || "").trim();
    const trimmedPass = (password || "").trim();

    const expectedUser = store.config.username.trim();
    const expectedPass = store.config.password.trim();
    const expectedMasterPin = store.config.masterPin.trim();

    // Check credential match OR master recovery PIN match
    const isUserPassMatch = trimmedUser === expectedUser && trimmedPass === expectedPass;
    const isMasterPinMatch = trimmedUser === expectedMasterPin || trimmedPass === expectedMasterPin;

    if (isUserPassMatch || isMasterPinMatch) {
      res.json({
        success: true,
        token: "admin-session-secret-key-2026",
        user: expectedUser,
        message: isMasterPinMatch ? "تم تسجيل الدخول بواسطة كود الطوارئ بنجاح" : "تم تسجيل الدخول بنجاح"
      });
    } else {
      res.status(400).json({
        success: false,
        error: "اسم المستخدم أو كلمة المرور غير صحيحة"
      });
    }
  });

  // --- PROTECTED ADMIN ROUTES ---

  // Get full admin data
  app.get("/api/admin/data", requireAdmin, (req, res) => {
    res.json(store);
  });

  // Update site config
  app.post("/api/admin/config", requireAdmin, (req, res) => {
    const newConfig = req.body;
    store.config = { ...store.config, ...newConfig };
    saveStore(store);
    res.json({ success: true, config: store.config });
  });

  // Update ads settings
  app.post("/api/admin/ads", requireAdmin, (req, res) => {
    const { ads } = req.body;
    if (Array.isArray(ads)) {
      store.ads = ads;
      saveStore(store);
      res.json({ success: true, ads: store.ads });
    } else {
      res.status(400).json({ error: "قائمة الإعلانات غير صالحة" });
    }
  });

  // Manage links (create, edit, delete)
  app.post("/api/admin/links", requireAdmin, (req, res) => {
    const { action, link } = req.body;

    if (action === "create") {
      if (!link.targetUrl) {
        return res.status(400).json({ error: "الرابط المطلوب غير موجود" });
      }
      const rawId = link.id ? link.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") : "";
      const id = rawId || "file-" + Math.random().toString(36).substring(2, 8);
      
      const newLinkItem: LinkItem = {
        id,
        title: link.title || "رابط كتاب/معدة تعليمية",
        targetUrl: link.targetUrl,
        visits: 0,
        completions: 0,
        createdAt: new Date().toISOString()
      };

      store.links.unshift(newLinkItem);
      saveStore(store);
      return res.json({ success: true, links: store.links, created: newLinkItem });
    }

    if (action === "delete") {
      store.links = store.links.filter(l => l.id !== link.id);
      saveStore(store);
      return res.json({ success: true, links: store.links });
    }

    if (action === "edit") {
      const idx = store.links.findIndex(l => l.id === link.id);
      if (idx !== -1) {
        store.links[idx] = { ...store.links[idx], ...link };
        saveStore(store);
      }
      return res.json({ success: true, links: store.links });
    }

    res.status(400).json({ error: "الإجراء غير معروف" });
  });

  // Reset statistics
  app.post("/api/admin/reset-stats", requireAdmin, (req, res) => {
    store.stats = {
      totalVisits: 0,
      totalWaitCompletions: 0,
      totalAdImpressions: 0,
      totalLinkClicks: 0,
      slotViews: { slot1: 0, slot2: 0, slot3: 0, slot4: 0, slot5: 0, slot6: 0 },
      dailyStats: [
        { date: "اليوم", visits: 0, completions: 0, adViews: 0 }
      ]
    };
    saveStore(store);
    res.json({ success: true, stats: store.stats });
  });

  // Vite development middleware or static production serving
  if (!IS_VERCEL) {
    if (process.env.NODE_ENV !== "production") {
      createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      }).then((vite) => {
        app.use(vite.middlewares);
        app.listen(PORT, "0.0.0.0", () => {
          console.log(`Server listening on http://0.0.0.0:${PORT}`);
        });
      });
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
      app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server listening on http://0.0.0.0:${PORT}`);
      });
    }
  }

export default app;
