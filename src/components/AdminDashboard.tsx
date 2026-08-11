import React, { useState } from 'react';
import { AdminData, Config, AdSlot, LinkItem } from '../types';
import { AdSquare } from './AdSquare';
import { 
  BarChart3, LayoutGrid, Link2, Settings, Power, Eye, EyeOff, Save, Plus, 
  Trash2, Copy, Check, ExternalLink, RefreshCw, LogOut, ArrowLeft, Shield, 
  MousePointer, Clock, TrendingUp, Sparkles, CheckCircle2, Code2, Sliders, Palette, Key, Lock, AlertCircle, ShieldAlert
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';

interface AdminDashboardProps {
  adminData: AdminData;
  token: string;
  onLogout: () => void;
  onRefreshData: () => void;
  onGoToVisitorSite: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminData,
  token,
  onLogout,
  onRefreshData,
  onGoToVisitorSite
}) => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'ads' | 'links' | 'settings'>('analytics');
  const [saving, setSaving] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>('');

  // Local state copies for edits
  const [config, setConfig] = useState<Config>(adminData.config);
  const [ads, setAds] = useState<AdSlot[]>(adminData.ads);
  const [links, setLinks] = useState<LinkItem[]>(adminData.links);

  // Link generator state
  const [newTargetUrl, setNewTargetUrl] = useState<string>('');
  const [newTitle, setNewTitle] = useState<string>('');
  const [newCustomCode, setNewCustomCode] = useState<string>('');
  const [createdLinkResult, setCreatedLinkResult] = useState<{ url: string; code: string; embedCode: string } | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  // API Call helper with auth header
  const authFetch = async (url: string, options: RequestInit = {}) => {
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
  };

  // Section 2: Save Ads state
  const handleSaveAds = async () => {
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/ads', {
        method: 'POST',
        body: JSON.stringify({ ads })
      });
      const data = await res.json();
      if (data.success) {
        showToast('✅ تم حفظ وتحديث الإعلانات بنجاح وتطبيقها لجميع المستخدمين!');
        onRefreshData();
      }
    } catch (err) {
      showToast('❌ حدث خطأ أثناء حفظ الإعلانات');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Ad Slot enabled state
  const handleToggleAd = (id: string) => {
    setAds(prev => prev.map(ad => ad.id === id ? { ...ad, enabled: !ad.enabled } : ad));
  };

  // Update Ad Code
  const handleAdCodeChange = (id: string, code: string) => {
    setAds(prev => prev.map(ad => ad.id === id ? { ...ad, code } : ad));
  };

  // Insert sample preset ad into code
  const handleInsertPreset = (id: string, presetType: 'banner' | 'adsense' | 'square' | 'text') => {
    let presetCode = '';
    if (presetType === 'banner') {
      presetCode = `<div style="background: linear-gradient(135deg, #10b981, #059669); color: white; border-radius: 10px; padding: 16px; text-align: center; font-weight: bold;">
  🎯 احصل على التلخيص النهائي والشامل مجاناً قبل ليلة الامتحان!
</div>`;
    } else if (presetType === 'square') {
      presetCode = `<div style="background: #1e293b; color: #38bdf8; border: 1px solid #0284c7; border-radius: 12px; padding: 20px; text-align: center;">
  <p style="font-size: 16px; font-weight: bold; margin-bottom: 6px;">📢 إعلان تعليمي مخصص</p>
  <p style="font-size: 12px; color: #94a3b8; margin: 0;">انضم لقناتنا الرسمية لمتابعة كافة الشروحات والأخبار الفورية</p>
</div>`;
    } else if (presetType === 'adsense') {
      presetCode = `<!-- كود إعلانات أدسينس أو شركات الإعلانات -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>
<ins class="adsbygoogle"
     style="display:block"
     data-ad-client="ca-pub-0000000000000000"
     data-ad-slot="1234567890"
     data-ad-format="auto"
     data-full-width-responsive="true"></ins>
<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>`;
    } else if (presetType === 'text') {
      presetCode = `<div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; text-align: center; color: #92400e; font-size: 13px;">
  💡 تنبيه: المذكرات المتاحة هي النسخة الرسمية والأحدث لعام 2026.
</div>`;
    }

    handleAdCodeChange(id, presetCode);
  };

  // Section 3: Create Link
  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTargetUrl) return;

    setSaving(true);
    try {
      const res = await authFetch('/api/admin/links', {
        method: 'POST',
        body: JSON.stringify({
          action: 'create',
          link: {
            id: newCustomCode,
            title: newTitle,
            targetUrl: newTargetUrl
          }
        })
      });

      const data = await res.json();
      if (data.success && data.created) {
        const fullUrl = `${window.location.origin}/?code=${data.created.id}`;
        const embed = `<a href="${fullUrl}" target="_blank" style="display:inline-block; padding:12px 24px; background:#2563eb; color:#fff; font-weight:bold; border-radius:8px; text-decoration:none;">تنزيل الملف المباشر 📥</a>`;
        
        setCreatedLinkResult({
          url: fullUrl,
          code: data.created.id,
          embedCode: embed
        });

        setLinks(data.links);
        setNewTargetUrl('');
        setNewTitle('');
        setNewCustomCode('');
        showToast('🎉 تم إنشاء رابط الانتظار وكود الإدراج بنجاح!');
      }
    } catch (err) {
      showToast('❌ حدث خطأ أثناء إنشاء الرابط');
    } finally {
      setSaving(false);
    }
  };

  // Section 3: Delete Link
  const handleDeleteLink = async (id: string) => {
    if (!confirm('هل أنت تأكد من حذف هذا الرابط؟')) return;
    try {
      const res = await authFetch('/api/admin/links', {
        method: 'POST',
        body: JSON.stringify({ action: 'delete', link: { id } })
      });
      const data = await res.json();
      if (data.success) {
        setLinks(data.links);
        showToast('تم حذف الرابط بنجاح');
      }
    } catch (err) {
      showToast('خطأ أثناء الحذف');
    }
  };

  // Section 4: Save Config & Settings
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/config', {
        method: 'POST',
        body: JSON.stringify(config)
      });
      const data = await res.json();
      if (data.success) {
        showToast('⚙️ تم حفظ جميع إعدادات وتفاصيل الموقع بنجاح!');
        onRefreshData();
      }
    } catch (err) {
      showToast('❌ خطأ أثناء حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  // Reset Stats
  const handleResetStats = async () => {
    if (!confirm('هل تريد فعلاً إعادة ضبط الإحصائيات إلى الصفر؟')) return;
    try {
      const res = await authFetch('/api/admin/reset-stats', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast('تمت إعادة ضبط جميع الإحصائيات');
        onRefreshData();
      }
    } catch (err) {}
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(key);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans dir-rtl pb-12">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-5 py-3 rounded-2xl shadow-2xl font-bold text-xs flex items-center gap-2 animate-bounce">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Admin Top Navigation */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold flex items-center gap-2">
                <span>لوحة التحكم عالية المستوى</span>
                <span className="text-[10px] bg-blue-500/30 text-blue-300 px-2 py-0.5 rounded-full border border-blue-400/30">
                  الإصدار 2026 الاحترافي
                </span>
              </h1>
              <p className="text-xs text-slate-400">إدارة الإعلانات، الروابط، الإحصائيات والتخصيص الفوري</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onGoToVisitorSite}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
            >
              <Eye className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">معاينة موقع الزائر</span>
            </button>

            <button
              onClick={onLogout}
              className="px-3 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-red-500/30"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sub Navigation Tabs */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-2 sm:space-x-8 space-x-reverse overflow-x-auto py-3">
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>القسم الأول: الإحصائيات والمراجعة</span>
            </button>

            <button
              onClick={() => setActiveTab('ads')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'ads'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>القسم الثاني: إدارة الإعلانات الـ 6</span>
            </button>

            <button
              onClick={() => setActiveTab('links')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'links'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Link2 className="w-4 h-4" />
              <span>القسم الثالث: منشئ ومختصر الروابط</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>القسم الرابع: التخصيص والإعدادات</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Tab Views */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* =========================================
            SECTION 1: ANALYTICS & MONITORING 
           ========================================= */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            
            {/* Top KPI Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-500">إجمالي الزيارات</span>
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
                    <MousePointer className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  {adminData.stats.totalVisits.toLocaleString('ar-EG')}
                </div>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                  ↑ معدل تدفق الزوار نشط
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-500">الانتظارات المكتملة</span>
                  <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  {adminData.stats.totalWaitCompletions.toLocaleString('ar-EG')}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  نسبة الإكمال: {adminData.stats.totalVisits ? Math.round((adminData.stats.totalWaitCompletions / adminData.stats.totalVisits) * 100) : 0}%
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-500">مشاهدات الإعلانات الـ 6</span>
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600">
                    <Eye className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  {adminData.stats.totalAdImpressions.toLocaleString('ar-EG')}
                </div>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                  6 مربعات إعلانية نشطة
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-500">نقرات وتنزيلات الملفات</span>
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  {adminData.stats.totalLinkClicks.toLocaleString('ar-EG')}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">إجمالي التوجه للروابط</p>
              </div>
            </div>

            {/* Interactive Analytics Chart */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    مراجعة الأداء والزيارات اليومية
                  </h3>
                  <p className="text-xs text-slate-400">مقارنة بين عدد الزيارات، الانتظارات، ومشاهدات الإعلانات</p>
                </div>
                <button
                  onClick={handleResetStats}
                  className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 text-xs font-bold hover:bg-red-100 transition-all cursor-pointer"
                >
                  تصفير الإحصائيات
                </button>
              </div>

              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={adminData.stats.dailyStats}>
                    <defs>
                      <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorAds" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip />
                    <Area type="monotone" dataKey="visits" name="الزيارات" stroke="#2563eb" fillOpacity={1} fill="url(#colorVisits)" />
                    <Area type="monotone" dataKey="adViews" name="مشاهدات الإعلانات" stroke="#f59e0b" fillOpacity={1} fill="url(#colorAds)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Ad Slots Performance Breakdown Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                تقرير أداء المربعات الإعلانية الـ 6
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-400">
                      <th className="py-3 px-4 font-bold">اسم المربع الإعلاني</th>
                      <th className="py-3 px-4 font-bold">الموقع في الصفحة</th>
                      <th className="py-3 px-4 font-bold">حالة التفعيل</th>
                      <th className="py-3 px-4 font-bold">إجمالي المشاهدات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {ads.map((ad) => (
                      <tr key={ad.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">
                          {ad.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 dir-ltr text-right">
                          {ad.position}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                            ad.enabled 
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' 
                              : 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${ad.enabled ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                            {ad.enabled ? 'نشط ومفعّل' : 'متوقف'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                          {(adminData.stats.slotViews[ad.id] || 0).toLocaleString('ar-EG')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================
            SECTION 2: 6 AD SLOTS MANAGEMENT 
           ========================================= */}
        {activeTab === 'ads' && (
          <div className="space-y-6">
            
            {/* Header info & Save Button */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-blue-600" />
                  <span>إدارة وتحكم المربعات الإعلانية الـ 6</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  ضع كود الإعلان في أي مربع وتريده وقم بتفعيله؛ سيظهر فوراً وبشكل تلقائي لجميع المستخدمين.
                </p>
              </div>

              <button
                onClick={handleSaveAds}
                disabled={saving}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
              >
                <Save className="w-4 h-4" />
                <span>حفظ وتطبيق كافة الإعلانات فوراً</span>
              </button>
            </div>

            {/* 6 Ad Block Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {ads.map((ad, idx) => (
                <div 
                  key={ad.id} 
                  className={`bg-white dark:bg-slate-900 rounded-2xl border transition-all shadow-xs overflow-hidden ${
                    ad.enabled ? 'border-slate-200 dark:border-slate-800' : 'border-red-200 dark:border-red-950/60 opacity-85'
                  }`}
                >
                  {/* Card Header with Toggle Switch */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {ad.name}
                      </h3>
                    </div>

                    {/* Toggle Switch Button */}
                    <button
                      onClick={() => handleToggleAd(ad.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        ad.enabled 
                          ? 'bg-emerald-500 text-white shadow-xs' 
                          : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{ad.enabled ? 'مفعّل (نشط)' : 'متوقف (معطل)'}</span>
                    </button>
                  </div>

                  {/* Card Body Code Editor */}
                  <div className="p-5 space-y-4">
                    
                    {/* Presets Helpers */}
                    <div className="flex items-center gap-1.5 flex-wrap text-xs">
                      <span className="text-slate-400 font-medium">قوالب سريعة:</span>
                      <button
                        type="button"
                        onClick={() => handleInsertPreset(ad.id, 'banner')}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] cursor-pointer"
                      >
                        + بنار تصميم ملون
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsertPreset(ad.id, 'adsense')}
                        className="px-2 py-1 rounded bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-600 dark:text-blue-300 text-[11px] cursor-pointer"
                      >
                        + كود أدسينس AdSense
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsertPreset(ad.id, 'square')}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] cursor-pointer"
                      >
                        + إعلان داكن
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <Code2 className="w-3.5 h-3.5 text-blue-500" />
                        <span>كود الإعلان (HTML / JavaScript / AdSense Script / Iframe):</span>
                      </label>
                      <textarea
                        rows={4}
                        value={ad.code}
                        onChange={(e) => handleAdCodeChange(ad.id, e.target.value)}
                        placeholder="ضع كود الإعلان هنا..."
                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 text-emerald-400 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden dir-ltr text-left"
                      />
                    </div>

                    {/* Live Preview Box */}
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-400 block">
                        معاينة المظهر المباشر للزوار:
                      </span>
                      <AdSquare ad={ad} adminPreview={true} label={ad.name} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================
            SECTION 3: LINK SHORTENER & EMBED GENERATOR
           ========================================= */}
        {activeTab === 'links' && (
          <div className="space-y-6">
            
            {/* Link Creation Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Link2 className="w-5 h-5 text-blue-600" />
                  <span>منشئ ومختصر روابط الكتب والملفات التعليمية</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  ضع رابط تنزيل الكتاب المباشر (مثل Google Drive أو Mediafire) واحصل على رابط الانتظار وكود الإدراج للموقع التعليمي.
                </p>
              </div>

              <form onSubmit={handleCreateLink} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5 md:col-span-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    عنوان الكتاب / الملف التعليمي:
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="مثال: كتاب الفيزياء للصف الثالث الثانوي"
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    رابط التحميل المباشر الأصلي:
                  </label>
                  <input
                    type="url"
                    required
                    value={newTargetUrl}
                    onChange={(e) => setNewTargetUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden dir-ltr text-left"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    كود مخصص (اختياري):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCustomCode}
                      onChange={(e) => setNewCustomCode(e.target.value)}
                      placeholder="مثال: physics2026"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden dir-ltr text-left"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shrink-0 cursor-pointer shadow-md shadow-blue-500/20"
                    >
                      إنشاء الرابط 🔗
                    </button>
                  </div>
                </div>
              </form>

              {/* Generated Result Box */}
              {createdLinkResult && (
                <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3 animate-fade-in">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>تم إنشاء رابط الانتظار بنجاح!</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <span className="font-bold text-slate-700 dark:text-slate-300 block">
                        رابط صفحة الانتظار (ضع هذا في المنصة التعليمية):
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          readOnly
                          value={createdLinkResult.url}
                          className="w-full p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-slate-800 dark:text-slate-200 font-mono text-xs dir-ltr"
                        />
                        <button
                          onClick={() => copyToClipboard(createdLinkResult.url, 'new-url')}
                          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedIndex === 'new-url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>نسخ</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="font-bold text-slate-700 dark:text-slate-300 block">
                        كود HTML لإدراجه بزر تنزيل مباشر:
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          readOnly
                          value={createdLinkResult.embedCode}
                          className="w-full p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-slate-800 dark:text-slate-200 font-mono text-xs dir-ltr"
                        />
                        <button
                          onClick={() => copyToClipboard(createdLinkResult.embedCode, 'new-embed')}
                          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedIndex === 'new-embed' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>نسخ الكود</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Generated Links List Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                جميع الروابط المجهزة والمسجلة ({links.length})
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-400">
                      <th className="py-3 px-4 font-bold">اسم الملف / الكتاب</th>
                      <th className="py-3 px-4 font-bold">الكود والمختصر</th>
                      <th className="py-3 px-4 font-bold">الرابط الأصلي</th>
                      <th className="py-3 px-4 font-bold">الزيارات</th>
                      <th className="py-3 px-4 font-bold">التحميلات</th>
                      <th className="py-3 px-4 font-bold text-center">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {links.map((item) => {
                      const waitUrl = `${window.location.origin}/?code=${item.id}`;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 font-mono text-xs font-bold">
                              {item.id}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-400 max-w-[200px] truncate dir-ltr text-right">
                            {item.targetUrl}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                            {item.visits}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {item.completions}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => copyToClipboard(waitUrl, `tbl-${item.id}`)}
                                title="نسخ رابط الانتظار"
                                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-all cursor-pointer"
                              >
                                {copiedIndex === `tbl-${item.id}` ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                              </button>
                              <a
                                href={waitUrl}
                                target="_blank"
                                rel="noreferrer"
                                title="تجربة الرابط"
                                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                              <button
                                onClick={() => handleDeleteLink(item.id)}
                                title="حذف الرابط"
                                className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 transition-all cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================
            SECTION 4: FULL CUSTOMIZATION & SETTINGS
           ========================================= */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveConfig} className="space-y-6">
            
            {/* Header Save Button */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-blue-600" />
                  <span>تعديل وتخصيص كل تفاصيل الموقع</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  عدل عدد الثواني، الألوان، النواصي، رسائل الإعداد، وكلمات المرور الخاصة بالإدارة.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
              >
                <Save className="w-4 h-4" />
                <span>حفظ التعديلات الشاملة</span>
              </button>
            </div>

            {/* Timer & Core Configuration */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" />
                <span>إعدادات الوقت والعداد</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    مدة الانتظار بالثواني (Timer Seconds):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={config.timerSeconds}
                    onChange={(e) => setConfig({ ...config, timerSeconds: Number(e.target.value) })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                  <span className="text-[11px] text-slate-400">مثال: 10 ثوانٍ</span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    اسم المنصة التعليمية الرئيسية:
                  </label>
                  <input
                    type="text"
                    value={config.siteName}
                    onChange={(e) => setConfig({ ...config, siteName: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Visual Customization & Colors */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
                <Palette className="w-4 h-4 text-purple-500" />
                <span>تخصيص الألوان والسمة Visual Colors</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    اللون الرئيسي (Primary Theme Color):
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={config.primaryColor}
                      onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                      className="w-12 h-10 rounded-lg cursor-pointer border-0 p-0"
                    />
                    <input
                      type="text"
                      value={config.primaryColor}
                      onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono dir-ltr"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    اللون الإضافي للتدرج (Accent Color):
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={config.accentColor}
                      onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                      className="w-12 h-10 rounded-lg cursor-pointer border-0 p-0"
                    />
                    <input
                      type="text"
                      value={config.accentColor}
                      onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono dir-ltr"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Messages & Custom Texts */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-500" />
                <span>تعديل نصوص الصفحة والرسائل التفاعلية</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    الرسالة أثناء العد التنازلي:
                  </label>
                  <input
                    type="text"
                    value={config.waitingMessage}
                    onChange={(e) => setConfig({ ...config, waitingMessage: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    الرسالة فور تجهيز الرابط:
                  </label>
                  <input
                    type="text"
                    value={config.readyMessage}
                    onChange={(e) => setConfig({ ...config, readyMessage: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    نص زر التحميل:
                  </label>
                  <input
                    type="text"
                    value={config.buttonText}
                    onChange={(e) => setConfig({ ...config, buttonText: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    حقوق الفوتر (Footer text):
                  </label>
                  <input
                    type="text"
                    value={config.footerText}
                    onChange={(e) => setConfig({ ...config, footerText: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Ad-Blocker Protection Controls */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-500" />
                  <span>حماية وحظر مانع الإعلانات (AdBlock Detector)</span>
                </h3>

                <button
                  type="button"
                  onClick={() => setConfig({ ...config, enableAdBlockDetector: !config.enableAdBlockDetector })}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    config.enableAdBlockDetector !== false
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Power className="w-4 h-4" />
                  <span>{config.enableAdBlockDetector !== false ? 'حظر AdBlock مفعّل ✅' : 'حظر AdBlock معطّل ❌'}</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  نص التنبيه والتعليمات عند اكتشاف مانع الإعلانات:
                </label>
                <textarea
                  rows={3}
                  value={config.adBlockMessage || ''}
                  onChange={(e) => setConfig({ ...config, adBlockMessage: e.target.value })}
                  placeholder="عفواً! يرجى إيقاف مانع الإعلانات لاستكمال عملية التحميل..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <p className="text-[11px] text-slate-400">
                  عند تفعيل هذا الخيار، سيقوم الموقع تلقائياً بفحص المتصفح. إذا كان الطالب يستخدم إعاقة للإعلانات، سيتوقف العداد وتظهر نافذة تطلب منه إيقاف AdBlock للتحميل.
                </p>
              </div>
            </div>

            {/* Security & Credentials */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2 text-amber-600">
                <Lock className="w-4 h-4" />
                <span>إدارة بيانات تسجيل الدخول والأمان</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    اسم المستخدم الجديد:
                  </label>
                  <input
                    type="text"
                    value={config.username || ''}
                    onChange={(e) => setConfig({ ...config, username: e.target.value })}
                    placeholder="wika2002@"
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    كلمة المرور الجديدة:
                  </label>
                  <input
                    type="text"
                    value={config.password || ''}
                    onChange={(e) => setConfig({ ...config, password: e.target.value })}
                    placeholder="maro2004@"
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    كود طوارئ الاستعادة (Master PIN):
                  </label>
                  <input
                    type="text"
                    value={config.masterPin || ''}
                    onChange={(e) => setConfig({ ...config, masterPin: e.target.value })}
                    placeholder="01022105224"
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};
