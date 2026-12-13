/**
 * Analytics API - Client Side
 * يوفر functions لتتبع الزوار والأحداث والتفاعلات
 */

const ANALYTICS_SESSION_KEY = 'maxxstram_analytics_session';
const ANALYTICS_VISITOR_ID_KEY = 'maxxstram_analytics_visitor_id';

// Generate or get existing session ID
export function getAnalyticsSessionId(): string {
  let sessionId = sessionStorage.getItem(ANALYTICS_SESSION_KEY);
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    sessionStorage.setItem(ANALYTICS_SESSION_KEY, sessionId);
  }
  return sessionId;
}

// Generate or get permanent visitor ID (across sessions)
export function getAnalyticsVisitorId(): string {
  let visitorId = localStorage.getItem(ANALYTICS_VISITOR_ID_KEY);
  if (!visitorId) {
    visitorId = `visitor_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    localStorage.setItem(ANALYTICS_VISITOR_ID_KEY, visitorId);
  }
  return visitorId;
}

// Detect device type
export function detectDeviceType(): 'desktop' | 'mobile' | 'tablet' {
  const userAgent = navigator.userAgent.toLowerCase();
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(userAgent)) {
    return 'tablet';
  }
  if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(userAgent)) {
    return 'mobile';
  }
  return 'desktop';
}

// Detect browser
export function detectBrowser(): string {
  const userAgent = navigator.userAgent;
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Edg')) return 'Edge';
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Safari')) return 'Safari';
  if (userAgent.includes('Opera') || userAgent.includes('OPR')) return 'Opera';
  return 'Other';
}

// Detect OS
export function detectOS(): string {
  const userAgent = navigator.userAgent;
  if (userAgent.includes('Win')) return 'Windows';
  if (userAgent.includes('Mac')) return 'MacOS';
  if (userAgent.includes('Linux')) return 'Linux';
  if (userAgent.includes('Android')) return 'Android';
  if (userAgent.includes('iOS') || userAgent.includes('iPhone') || userAgent.includes('iPad')) return 'iOS';
  return 'Other';
}

// Get UTM parameters from URL
export function getUTMParameters(): {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
} {
  const params = new URLSearchParams(window.location.search);
  return {
    utmSource: params.get('utm_source') || undefined,
    utmMedium: params.get('utm_medium') || undefined,
    utmCampaign: params.get('utm_campaign') || undefined,
  };
}

interface AnalyticsSessionData {
  sessionId: string;
  visitorId: string;
  device: string;
  browser: string;
  os: string;
  language: string;
  referrer: string;
  pageUrl: string;
  pageTitle: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

interface TrackEventData {
  sessionId: string;
  eventType: string;
  eventCategory: string;
  eventAction: string;
  eventLabel?: string;
  eventValue?: number;
  pageUrl: string;
  metadata?: any;
}

interface TrackPageViewData {
  sessionId: string;
  pageUrl: string;
  pageTitle: string;
  timeOnPage?: number;
}

// Initialize analytics session
export async function initAnalyticsSession(): Promise<void> {
  const sessionId = getAnalyticsSessionId();
  const visitorId = getAnalyticsVisitorId();
  const utm = getUTMParameters();

  const sessionData: AnalyticsSessionData = {
    sessionId,
    visitorId,
    device: detectDeviceType(),
    browser: detectBrowser(),
    os: detectOS(),
    language: navigator.language || 'unknown',
    referrer: document.referrer || 'direct',
    pageUrl: window.location.href,
    pageTitle: document.title,
    ...utm,
  };

  try {
    await fetch('/api/analytics/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sessionData),
    });
  } catch (error) {
    console.error('Analytics session init failed:', error);
  }
}

// Track page view
export async function trackPageView(timeOnPreviousPage?: number): Promise<void> {
  const sessionId = getAnalyticsSessionId();

  const pageViewData: TrackPageViewData = {
    sessionId,
    pageUrl: window.location.href,
    pageTitle: document.title,
    timeOnPage: timeOnPreviousPage,
  };

  try {
    await fetch('/api/analytics/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pageViewData),
    });
  } catch (error) {
    console.error('Analytics page view tracking failed:', error);
  }
}

// Track custom event
export async function trackEvent(
  eventType: 'click' | 'scroll' | 'form_submit' | 'plan_view' | 'plan_select' | 'purchase_start' | 'purchase_complete' | 'chat_open' | 'custom',
  eventCategory: string,
  eventAction: string,
  eventLabel?: string,
  eventValue?: number,
  metadata?: any
): Promise<void> {
  const sessionId = getAnalyticsSessionId();

  const eventData: TrackEventData = {
    sessionId,
    eventType,
    eventCategory,
    eventAction,
    eventLabel,
    eventValue,
    pageUrl: window.location.href,
    metadata,
  };

  try {
    await fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eventData),
    });
  } catch (error) {
    console.error('Analytics event tracking failed:', error);
  }
}

// Track interaction (marks session as interactive)
export async function trackInteraction(): Promise<void> {
  const sessionId = getAnalyticsSessionId();

  try {
    await fetch('/api/analytics/interaction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
  } catch (error) {
    console.error('Analytics interaction tracking failed:', error);
  }
}

// Track conversion (purchase, signup, etc.)
export async function trackConversion(conversionType: string, value?: number, metadata?: any): Promise<void> {
  const sessionId = getAnalyticsSessionId();

  try {
    await fetch('/api/analytics/conversion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        sessionId, 
        conversionType, 
        value,
        metadata 
      }),
    });
  } catch (error) {
    console.error('Analytics conversion tracking failed:', error);
  }
}

// End session (call on page unload)
export async function endAnalyticsSession(): Promise<void> {
  const sessionId = getAnalyticsSessionId();

  try {
    // Use sendBeacon for reliability on page unload
    const data = JSON.stringify({ sessionId });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics/session/end', data);
    } else {
      await fetch('/api/analytics/session/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: data,
        keepalive: true,
      });
    }
  } catch (error) {
    console.error('Analytics session end failed:', error);
  }
}

// Auto-track scroll depth
let maxScrollDepth = 0;
export function setupScrollTracking(): void {
  const trackScroll = () => {
    const scrollPercentage = Math.round(
      (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
    );
    
    if (scrollPercentage > maxScrollDepth && scrollPercentage > 0) {
      maxScrollDepth = scrollPercentage;
      
      // Track milestones: 25%, 50%, 75%, 100%
      if (scrollPercentage >= 25 && maxScrollDepth < 25) {
        trackEvent('scroll', 'engagement', 'scroll_depth', '25%', 25);
      } else if (scrollPercentage >= 50 && maxScrollDepth < 50) {
        trackEvent('scroll', 'engagement', 'scroll_depth', '50%', 50);
      } else if (scrollPercentage >= 75 && maxScrollDepth < 75) {
        trackEvent('scroll', 'engagement', 'scroll_depth', '75%', 75);
      } else if (scrollPercentage >= 100) {
        trackEvent('scroll', 'engagement', 'scroll_depth', '100%', 100);
      }
    }
  };

  window.addEventListener('scroll', trackScroll, { passive: true });
}

// Analytics helper class for easier usage
export class Analytics {
  private static pageStartTime: number = Date.now();

  static init(): void {
    initAnalyticsSession();
    setupScrollTracking();
    
    // Track page views on route changes
    this.pageStartTime = Date.now();
    
    // End session on page unload
    window.addEventListener('beforeunload', () => {
      endAnalyticsSession();
    });
  }

  static pageView(): void {
    const timeOnPage = Math.round((Date.now() - this.pageStartTime) / 1000);
    trackPageView(timeOnPage > 0 ? timeOnPage : undefined);
    this.pageStartTime = Date.now();
  }

  static click(label: string, value?: number): void {
    trackEvent('click', 'interaction', 'click', label, value);
    trackInteraction();
  }

  static planView(planId: string, planTitle: string): void {
    trackEvent('plan_view', 'product', 'view_plan', planTitle, undefined, { planId });
    trackInteraction();
  }

  static planSelect(planId: string, planTitle: string, price: number): void {
    trackEvent('plan_select', 'product', 'select_plan', planTitle, price, { planId });
    trackInteraction();
  }

  static purchaseStart(planId: string, planTitle: string, amount: number): void {
    trackEvent('purchase_start', 'conversion', 'start_checkout', planTitle, amount, { planId });
    trackInteraction();
  }

  static purchaseComplete(orderId: string, amount: number, planTitle: string): void {
    trackEvent('purchase_complete', 'conversion', 'complete_purchase', planTitle, amount, { orderId });
    trackConversion('purchase', amount, { orderId, planTitle });
  }

  static chatOpen(): void {
    trackEvent('chat_open', 'engagement', 'open_chat');
    trackInteraction();
  }

  static formSubmit(formName: string): void {
    trackEvent('form_submit', 'engagement', 'submit_form', formName);
    trackInteraction();
  }

  static custom(category: string, action: string, label?: string, value?: number, metadata?: any): void {
    trackEvent('custom', category, action, label, value, metadata);
  }
}
