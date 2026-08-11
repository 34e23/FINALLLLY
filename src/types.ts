export interface Config {
  siteName: string;
  headerTitle: string;
  headerSubtitle: string;
  timerSeconds: number;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string; // 'light' | 'dark' | 'cream' | 'gradient'
  waitingMessage: string;
  readyMessage: string;
  buttonText: string;
  footerText: string;
  autoRedirect: boolean;
  playSound: boolean;
  openNewTab: boolean;
  enableAdBlockDetector?: boolean;
  adBlockMessage?: string;
  username?: string;
  password?: string;
  masterPin?: string;
}

export interface AdSlot {
  id: string;
  name: string;
  enabled: boolean;
  position: string; // 'top-header' | 'above-timer' | 'left-sidebar' | 'right-sidebar' | 'below-button' | 'bottom-footer'
  code: string;
}

export interface LinkItem {
  id: string;
  title: string;
  targetUrl: string;
  visits: number;
  completions: number;
  createdAt: string;
}

export interface Stats {
  totalVisits: number;
  totalWaitCompletions: number;
  totalAdImpressions: number;
  totalLinkClicks: number;
  slotViews: Record<string, number>;
  dailyStats: Array<{
    date: string;
    visits: number;
    completions: number;
    adViews: number;
  }>;
}

export interface AdminData {
  config: Config;
  ads: AdSlot[];
  links: LinkItem[];
  stats: Stats;
}
