import React, { useState, useEffect, useRef } from 'react';
import { Config, AdSlot, LinkItem } from '../types';
import { AdSquare } from './AdSquare';
import { BookOpen, Download, ShieldCheck, Clock, CheckCircle2, Moon, Sun, Lock, Sparkles, ExternalLink, ArrowRight, Share2, Copy, Check, ShieldAlert, RefreshCw, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';

interface PublicWaitViewProps {
  config: Config;
  ads: AdSlot[];
  link: LinkItem;
  theme: 'light' | 'dark';
  onSecretThemeClick: () => void;
  onOpenAdminLogin: () => void;
  onTrackComplete: () => void;
  onTrackClick: () => void;
}

export const PublicWaitView: React.FC<PublicWaitViewProps> = ({
  config,
  ads,
  link,
  theme,
  onSecretThemeClick,
  onOpenAdminLogin,
  onTrackComplete,
  onTrackClick,
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(config.timerSeconds || 10);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isAdBlockerDetected, setIsAdBlockerDetected] = useState<boolean>(false);
  const [isCheckingAdBlock, setIsCheckingAdBlock] = useState<boolean>(false);

  const hasCompletedRef = useRef<boolean>(false);
  const baitRef = useRef<HTMLDivElement>(null);

  const getAdSlot = (id: string) => ads.find((a) => a.id === id);

  // AdBlock Detector function
  const runAdBlockCheck = async () => {
    if (config.enableAdBlockDetector === false) {
      setIsAdBlockerDetected(false);
      return;
    }

    setIsCheckingAdBlock(true);
    let detected = false;

    // Test 1: Bait element check
    if (baitRef.current) {
      const baitEl = baitRef.current;
      const styles = window.getComputedStyle(baitEl);
      if (
        baitEl.offsetHeight === 0 ||
        baitEl.offsetWidth === 0 ||
        baitEl.offsetParent === null ||
        styles.display === 'none' ||
        styles.visibility === 'hidden'
      ) {
        detected = true;
      }
    }

    // Test 2: External Google Ad script fetch check
    if (!detected) {
      try {
        const response = await fetch('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', {
          method: 'HEAD',
          mode: 'no-cors',
          cache: 'no-store'
        });
      } catch (err) {
        // Fetch failed due to network blocking by AdBlock extension/DNS
        detected = true;
      }
    }

    setTimeout(() => {
      setIsAdBlockerDetected(detected);
      setIsCheckingAdBlock(false);
    }, 400);
  };

  // Run initial check on load and when config changes
  useEffect(() => {
    runAdBlockCheck();
  }, [config.enableAdBlockDetector]);

  // Sync initial timer value if config changes
  useEffect(() => {
    setTimeLeft(config.timerSeconds || 10);
    setIsReady(false);
    hasCompletedRef.current = false;
  }, [config.timerSeconds]);

  // Timer countdown logic (Paused if AdBlocker is detected!)
  useEffect(() => {
    if (isAdBlockerDetected && config.enableAdBlockDetector !== false) {
      return; // Pause timer while AdBlocker is active
    }

    if (timeLeft <= 0) {
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        setIsReady(true);
        onTrackComplete();

        // Trigger confetti celebration
        try {
          confetti({
            particleCount: 60,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#2563eb', '#7c3aed', '#10b981', '#f59e0b']
          });
        } catch (e) {}

        // Sound alert
        if (config.playSound) {
          try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
            osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.2); // A5
            gain.gain.setValueAtTime(0.15, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
            osc.start();
            osc.stop(ctx.currentTime + 0.3);
          } catch (err) {}
        }

        // Auto redirect if enabled
        if (config.autoRedirect && link.targetUrl) {
          setTimeout(() => {
            window.open(link.targetUrl, config.openNewTab ? '_blank' : '_self');
          }, 1200);
        }
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isAdBlockerDetected, config.enableAdBlockDetector, config.playSound, config.autoRedirect, config.openNewTab, link.targetUrl, onTrackComplete]);

  const handleDownloadClick = () => {
    onTrackClick();
    if (link.targetUrl) {
      window.open(link.targetUrl, config.openNewTab ? '_blank' : '_self');
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const progressPercent = Math.min(100, Math.max(0, ((config.timerSeconds - timeLeft) / config.timerSeconds) * 100));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 font-sans dir-rtl relative">
      {/* Hidden AdBlocker Bait Element */}
      <div 
        ref={baitRef} 
        className="adsbox ad-placement banner-ad ad-unit googlesyndication adsbygoogle ad-zone" 
        style={{ position: 'absolute', top: '-9999px', left: '-9999px', width: '1px', height: '1px' }} 
      />
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20"
              style={{ backgroundColor: config.primaryColor }}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                {config.siteName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                بوابة تحميل الكتب والمذكرات المجانية
              </p>
            </div>
          </div>

          {/* Controls: Secret Theme Switcher */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              title="مشاركة الرابط الحالي"
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all flex items-center gap-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700"
            >
              {isCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{isCopied ? 'تم النسخ!' : 'مشاركة'}</span>
            </button>

            {/* Secret 4-click theme toggle */}
            <button
              onClick={onSecretThemeClick}
              title="تغيير المظهر (اضغط 4 مرات متتالية لدخول الإدارة)"
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all border border-slate-200/60 dark:border-slate-700 relative group"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Banner Ad Slot 1: Top Header */}
        <AdSquare ad={getAdSlot('slot1')} label="بنار علوي مميز" />

        {/* File Information Hero Header */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-blue-600 via-purple-600 to-emerald-500"></div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200/60 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>رابط أمن ومفحوص 100%</span>
              </div>
              <h2 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                {link.title || 'جاري إعداد الملف المطلوب للتحميل...'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {config.headerSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/60 dark:border-slate-700/60 self-start md:self-auto min-w-[200px]">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 rounded-lg">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 dark:text-slate-400 block">حالة السيرفر</span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                  متصل وجاهز للتحميل
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Column Layout: Left Sidebar Ad - Center Timer - Right Sidebar Ad */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Right Sidebar Ad (Desktop: 3 cols) */}
          <aside className="lg:col-span-3 order-2 lg:order-1 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">
                إعلانات ورعاة الصفحة
              </h3>
              <AdSquare ad={getAdSlot('slot4')} label="إعلان العمود الأيمن" />
            </div>
          </aside>

          {/* Center Column: Timer & Action Box (6 cols) */}
          <section className="lg:col-span-6 order-1 lg:order-2 space-y-6">
            
            {/* Ad Slot 2: Above Timer Banner */}
            <AdSquare ad={getAdSlot('slot2')} label="إعلان فوق العداد" />

            {/* The Main Interactive Countdown Container */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-md text-center space-y-6 relative overflow-hidden">
              
              {!isReady ? (
                /* Waiting State View */
                <div className="space-y-6 py-2">
                  {/* Circular Radial Counter */}
                  <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      {/* Background circle */}
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-slate-100 dark:text-slate-800"
                        fill="transparent"
                      />
                      {/* Progress circle */}
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="url(#gradient)"
                        strokeWidth="8"
                        strokeDasharray={264}
                        strokeDashoffset={264 - (264 * progressPercent) / 100}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-linear"
                        fill="transparent"
                      />
                      <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor={config.primaryColor || '#2563eb'} />
                          <stop offset="100%" stopColor={config.accentColor || '#7c3aed'} />
                        </linearGradient>
                      </defs>
                    </svg>

                    <div className="absolute flex flex-col items-center justify-center text-center">
                      <span className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                        {timeLeft}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">ثواني</span>
                    </div>
                  </div>

                  {/* Progress Line Bar */}
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="h-full transition-all duration-1000 ease-linear rounded-full bg-gradient-to-r from-blue-600 to-indigo-600"
                      style={{ width: `${progressPercent}%`, backgroundColor: config.primaryColor }}
                    ></div>
                  </div>

                  {/* Message while waiting */}
                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2">
                      <Clock className="w-4 h-4 text-blue-500 animate-spin" />
                      <span>{config.waitingMessage}</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      يرجى عدم إغلاق الصفحة للحصول على الرابط فور انتهاء العداد
                    </p>
                  </div>

                  {/* Disabled button preview */}
                  <button
                    disabled
                    className="w-full py-4 px-6 rounded-xl font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                  >
                    <span>انتظر {timeLeft} ثوانٍ لتنشيط زر التحميل...</span>
                  </button>
                </div>
              ) : (
                /* Ready State View */
                <div className="space-y-6 py-2 animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-8 h-8 animate-bounce" />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      {config.readyMessage}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      اضغط على الزر أدناه للانتقال المباشر لصفحة التنزيل
                    </p>
                  </div>

                  {/* High Visibility Action Button */}
                  <button
                    onClick={handleDownloadClick}
                    className="w-full py-4 px-6 rounded-xl font-bold text-white shadow-xl shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-3 text-base sm:text-lg cursor-pointer border border-blue-400/30"
                    style={{ backgroundColor: config.primaryColor || '#2563eb' }}
                  >
                    <Download className="w-5 h-5 animate-pulse" />
                    <span>{config.buttonText}</span>
                    <ExternalLink className="w-4 h-4 opacity-80" />
                  </button>
                </div>
              )}
            </div>

            {/* Ad Slot 5: Below Button */}
            <AdSquare ad={getAdSlot('slot5')} label="إعلان أسفل زر التحميل" />
          </section>

          {/* Left Sidebar Ad (Desktop: 3 cols) */}
          <aside className="lg:col-span-3 order-3 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">
                روابط تعليمية شريكة
              </h3>
              <AdSquare ad={getAdSlot('slot3')} label="إعلان العمود الأيسر" />
            </div>
          </aside>
        </div>

        {/* Ad Slot 6: Bottom Footer Banner */}
        <AdSquare ad={getAdSlot('slot6')} label="إعلان أسفل الصفحة" />
      </main>

      {/* Footer */}
      <footer className="mt-12 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {config.footerText}
          </p>

          <div className="flex items-center justify-center gap-4 text-xs text-slate-400">
            <span>منصة تعليمية مجانية 100%</span>
            <span>•</span>
            <span>تحميل سريع ومباشر</span>
            <span>•</span>
            {/* Subtle Admin Entrance Link */}
            <button
              onClick={onOpenAdminLogin}
              className="text-slate-400 hover:text-blue-500 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>لوحة الإدارة</span>
            </button>
          </div>
        </div>
      </footer>

      {/* AdBlocker Detected Blocking Overlay Modal */}
      {isAdBlockerDetected && config.enableAdBlockDetector !== false && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 dir-rtl animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-red-200 dark:border-red-900/60 shadow-2xl text-center space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-red-600 via-amber-500 to-red-600"></div>

            {/* Shield Warning Icon */}
            <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-950/80 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto shadow-xl shadow-red-500/10 border border-red-200 dark:border-red-900">
              <ShieldAlert className="w-10 h-10 animate-bounce" />
            </div>

            <div className="space-y-3">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                تم اكتشاف مانع الإعلانات! (AdBlock Detected)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {config.adBlockMessage || "عفواً عزيزي الطالب! نحن نقدم جميع المذكرات والكتب والخدمات التعليمية مجاناً بالكامل دون أي مقابل. الإعلانات هي المصدر الوحيد الذي يمكننا من الاستمرار وتغطية تكاليف الخوادم.\n\nيرجى تعطيل برنامج أو إضافة مانع الإعلانات (AdBlock) من متصفحك ثم الضغط على زر 'إعادة الفحص'."}
              </p>
            </div>

            {/* Quick Steps Guide */}
            <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 text-right space-y-2 text-xs text-amber-800 dark:text-amber-200">
              <div className="font-bold flex items-center gap-1.5 text-amber-900 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>خطوات سريعة لإيقاف مانع الإعلانات:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-[11px] opacity-90 pr-1">
                <li>اضغط على أيقونة الإضافة (AdBlock / uBlock / Brave Shield) بكتف المتصفح.</li>
                <li>اختر <strong>"إيقاف المؤقت في هذا الموقع"</strong> أو <strong>"Pause on this site"</strong>.</li>
                <li>ثم اضغط على زر <strong>"إعادة الفحص الآن"</strong> أدناه لتنشيط رابط التحميل فوراً.</li>
              </ul>
            </div>

            {/* Re-check Button */}
            <button
              onClick={runAdBlockCheck}
              disabled={isCheckingAdBlock}
              className="w-full py-4 px-6 rounded-xl font-black text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-xl shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] border border-blue-400/30 text-sm sm:text-base"
            >
              <RefreshCw className={`w-5 h-5 ${isCheckingAdBlock ? 'animate-spin' : ''}`} />
              <span>{isCheckingAdBlock ? 'جاري الفحص والتأكد...' : 'لقد قمت بإيقاف مانع الإعلانات - إعادة الفحص الآن 🔄'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
