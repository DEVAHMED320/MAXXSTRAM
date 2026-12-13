/**
 * Analytics Auto-Cleanup Service
 * يحذف جميع بيانات Analytics تلقائياً كل 24 ساعة
 */

import { connectDB } from './mongodb';
import type { Model } from 'mongoose';

// ─── Clean All Analytics Data ─────────────────────────────────────────────

export async function cleanupAnalyticsData(): Promise<void> {
  try {
    console.log('🧹 Starting analytics cleanup...');
    
    await connectDB();
    const { 
      AnalyticsSession, 
      AnalyticsPageView, 
      AnalyticsEvent, 
      AnalyticsDailySummary 
    } = await import('./models');

    // حذف جميع البيانات
    const [sessionsDeleted, pageViewsDeleted, eventsDeleted, summariesDeleted] = await Promise.all([
      AnalyticsSession.deleteMany({}),
      AnalyticsPageView.deleteMany({}),
      AnalyticsEvent.deleteMany({}),
      AnalyticsDailySummary.deleteMany({}),
    ]);

    console.log('✅ Analytics cleanup completed:');
    console.log(`   - Sessions deleted: ${sessionsDeleted.deletedCount}`);
    console.log(`   - Page views deleted: ${pageViewsDeleted.deletedCount}`);
    console.log(`   - Events deleted: ${eventsDeleted.deletedCount}`);
    console.log(`   - Summaries deleted: ${summariesDeleted.deletedCount}`);
    console.log(`   - Next cleanup: ${getNextCleanupTime()}`);
  } catch (error) {
    console.error('❌ Analytics cleanup failed:', error);
    throw error;
  }
}

// ─── Clean Old Data (Alternative: Keep Last N Days) ──────────────────────

export async function cleanupOldAnalyticsData(daysToKeep: number = 1): Promise<void> {
  try {
    console.log(`🧹 Cleaning analytics data older than ${daysToKeep} day(s)...`);
    
    await connectDB();
    const { 
      AnalyticsSession, 
      AnalyticsPageView, 
      AnalyticsEvent, 
      AnalyticsDailySummary 
    } = await import('./models');

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    const cutoffISO = cutoffDate.toISOString();

    const [sessionsDeleted, pageViewsDeleted, eventsDeleted, summariesDeleted] = await Promise.all([
      AnalyticsSession.deleteMany({ startedAt: { $lt: cutoffISO } }),
      AnalyticsPageView.deleteMany({ timestamp: { $lt: cutoffISO } }),
      AnalyticsEvent.deleteMany({ timestamp: { $lt: cutoffISO } }),
      AnalyticsDailySummary.deleteMany({ 
        date: { $lt: cutoffDate.toISOString().split('T')[0] } 
      }),
    ]);

    console.log('✅ Old analytics data cleaned:');
    console.log(`   - Sessions deleted: ${sessionsDeleted.deletedCount}`);
    console.log(`   - Page views deleted: ${pageViewsDeleted.deletedCount}`);
    console.log(`   - Events deleted: ${eventsDeleted.deletedCount}`);
    console.log(`   - Summaries deleted: ${summariesDeleted.deletedCount}`);
  } catch (error) {
    console.error('❌ Old analytics cleanup failed:', error);
    throw error;
  }
}

// ─── Schedule Cleanup ─────────────────────────────────────────────────────

export function scheduleAnalyticsCleanup(mode: 'full' | 'old' = 'full', daysToKeep: number = 1): void {
  // حساب الوقت حتى منتصف الليل القادم
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0); // منتصف الليل
  
  const msUntilMidnight = tomorrow.getTime() - now.getTime();

  console.log(`⏰ Analytics cleanup scheduled:`);
  console.log(`   - Mode: ${mode === 'full' ? 'Full cleanup (delete all)' : `Keep last ${daysToKeep} day(s)`}`);
  console.log(`   - Next run: ${tomorrow.toLocaleString('en-US', { 
    dateStyle: 'full', 
    timeStyle: 'short' 
  })}`);
  console.log(`   - Time until cleanup: ${Math.round(msUntilMidnight / 1000 / 60)} minutes`);

  // جدولة أول تنظيف عند منتصف الليل
  setTimeout(() => {
    // تنفيذ التنظيف
    if (mode === 'full') {
      cleanupAnalyticsData().catch(console.error);
    } else {
      cleanupOldAnalyticsData(daysToKeep).catch(console.error);
    }

    // جدولة تنظيف يومي (كل 24 ساعة)
    setInterval(() => {
      if (mode === 'full') {
        cleanupAnalyticsData().catch(console.error);
      } else {
        cleanupOldAnalyticsData(daysToKeep).catch(console.error);
      }
    }, 24 * 60 * 60 * 1000); // 24 ساعة
  }, msUntilMidnight);
}

// ─── Get Next Cleanup Time ────────────────────────────────────────────────

function getNextCleanupTime(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  
  return tomorrow.toLocaleString('en-US', { 
    dateStyle: 'full', 
    timeStyle: 'short',
    timeZone: 'Africa/Tunis' // Tunisia timezone
  });
}

// ─── Manual Cleanup Trigger ───────────────────────────────────────────────

export async function triggerManualCleanup(): Promise<{
  success: boolean;
  message: string;
  stats: {
    sessionsDeleted: number;
    pageViewsDeleted: number;
    eventsDeleted: number;
    summariesDeleted: number;
  };
}> {
  try {
    await connectDB();
    const { 
      AnalyticsSession, 
      AnalyticsPageView, 
      AnalyticsEvent, 
      AnalyticsDailySummary 
    } = await import('./models');

    const [sessions, pageViews, events, summaries] = await Promise.all([
      AnalyticsSession.deleteMany({}),
      AnalyticsPageView.deleteMany({}),
      AnalyticsEvent.deleteMany({}),
      AnalyticsDailySummary.deleteMany({}),
    ]);

    return {
      success: true,
      message: 'Analytics data cleaned successfully',
      stats: {
        sessionsDeleted: sessions.deletedCount ?? 0,
        pageViewsDeleted: pageViews.deletedCount ?? 0,
        eventsDeleted: events.deletedCount ?? 0,
        summariesDeleted: summaries.deletedCount ?? 0,
      },
    };
  } catch (error) {
    console.error('Manual cleanup failed:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
      stats: {
        sessionsDeleted: 0,
        pageViewsDeleted: 0,
        eventsDeleted: 0,
        summariesDeleted: 0,
      },
    };
  }
}

// ─── Get Cleanup Status ───────────────────────────────────────────────────

export async function getCleanupStatus(): Promise<{
  totalSessions: number;
  totalPageViews: number;
  totalEvents: number;
  totalSummaries: number;
  oldestSession?: string;
  newestSession?: string;
  databaseSize: string;
}> {
  try {
    await connectDB();
    const { 
      AnalyticsSession, 
      AnalyticsPageView, 
      AnalyticsEvent, 
      AnalyticsDailySummary 
    } = await import('./models');

    const [
      totalSessions,
      totalPageViews,
      totalEvents,
      totalSummaries,
      oldestSession,
      newestSession,
    ] = await Promise.all([
      AnalyticsSession.countDocuments(),
      AnalyticsPageView.countDocuments(),
      AnalyticsEvent.countDocuments(),
      AnalyticsDailySummary.countDocuments(),
      AnalyticsSession.findOne().sort({ startedAt: 1 }).select('startedAt'),
      AnalyticsSession.findOne().sort({ startedAt: -1 }).select('startedAt'),
    ]);

    // حساب الحجم التقريبي
    const avgSessionSize = 1024; // ~1KB per session
    const avgEventSize = 512; // ~0.5KB per event
    const totalSizeBytes = 
      (totalSessions * avgSessionSize) + 
      (totalPageViews * 300) + 
      (totalEvents * avgEventSize) + 
      (totalSummaries * 2048);
    
    const totalSizeMB = (totalSizeBytes / (1024 * 1024)).toFixed(2);

    return {
      totalSessions,
      totalPageViews,
      totalEvents,
      totalSummaries,
      oldestSession: oldestSession?.startedAt,
      newestSession: newestSession?.startedAt,
      databaseSize: `${totalSizeMB} MB (estimated)`,
    };
  } catch (error) {
    console.error('Failed to get cleanup status:', error);
    throw error;
  }
}
