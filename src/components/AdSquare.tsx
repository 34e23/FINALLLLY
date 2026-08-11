import React, { useEffect, useRef } from 'react';
import { AdSlot } from '../types';
import { EyeOff, Play, ShieldAlert } from 'lucide-react';

interface AdSquareProps {
  ad?: AdSlot;
  className?: string;
  adminPreview?: boolean;
  label?: string;
}

export const AdSquare: React.FC<AdSquareProps> = ({ ad, className = '', adminPreview = false, label }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  if (!ad) return null;

  const isEnabled = ad.enabled;

  if (!isEnabled && !adminPreview) {
    return null; // Don't render for visitors if disabled
  }

  if (!isEnabled && adminPreview) {
    return (
      <div className={`border-2 border-dashed border-red-300 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 rounded-xl p-4 text-center transition-all ${className}`}>
        <div className="flex items-center justify-center gap-2 text-red-600 dark:text-red-400 font-medium text-sm mb-1">
          <EyeOff className="w-4 h-4" />
          <span>مربع إعلاني متوقف (مغلق من اللوحة)</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label || ad.name}</p>
      </div>
    );
  }

  // Construct srcdoc string for iframe execution
  const htmlContent = `
    <!DOCTYPE html>
    <html dir="rtl">
    <head>
      <meta charset="utf-8">
      <style>
        body {
          margin: 0;
          padding: 0;
          font-family: system-ui, -apple-system, sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          background: transparent;
          overflow: hidden;
        }
        img { max-width: 100%; height: auto; }
        a { text-decoration: none; color: inherit; }
      </style>
    </head>
    <body>
      ${ad.code || '<div style="color:#94a3b8; font-size:12px; padding:10px;">لا يوجد كود إعلاني مضاف</div>'}
    </body>
    </html>
  `;

  return (
    <div className={`relative group transition-all duration-300 ${className}`}>
      {adminPreview && (
        <div className="flex items-center justify-between mb-1 text-xs text-slate-500 dark:text-slate-400 font-medium px-1">
          <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {label || ad.name} (نشط)
          </span>
          <span className="text-[11px] opacity-75">كود الإعلان مفعّل</span>
        </div>
      )}
      <div 
        ref={containerRef} 
        className="w-full overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 shadow-xs flex items-center justify-center min-h-[90px]"
      >
        <iframe
          srcDoc={htmlContent}
          title={ad.name}
          className="w-full min-h-[90px] border-0 overflow-hidden"
          sandbox="allow-scripts allow-popups allow-same-origin allow-forms"
          onLoad={(e) => {
            try {
              const iframe = e.currentTarget;
              if (iframe.contentWindow?.document?.body) {
                const height = iframe.contentWindow.document.body.scrollHeight;
                if (height > 50) {
                  iframe.style.height = `${Math.max(90, height + 10)}px`;
                }
              }
            } catch (err) {
              // cross-origin safety fallback
            }
          }}
        />
      </div>
    </div>
  );
};
