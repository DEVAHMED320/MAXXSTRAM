import React from 'react';
import { Send, User } from 'lucide-react';
import { useI18n } from '../lib/i18nWrapper';
import { Analytics } from '../lib/analytics-api';
import type { PlatformSettings, UserProfile } from '../types';

interface FloatingSupportBarProps {
  settings: PlatformSettings;
  user: UserProfile | null;
  onOpenAccount: () => void;
}

export const FloatingSupportBar: React.FC<FloatingSupportBarProps> = ({ 
  settings, 
  user,
  onOpenAccount 
}) => {
  const { t, isRtl } = useI18n();

  return (
    <div className={`fixed bottom-3 sm:bottom-4 ${isRtl ? 'left-3 sm:left-4' : 'right-3 sm:right-4'} z-40 max-w-[calc(54vw-1rem)] sm:max-w-[calc(100vw-1.5rem)]`}>
      {/* Telegram Support Button */}
      <a
        href={settings.telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => Analytics.chatOpen()}
        className="inline-flex h-10 sm:h-11 max-w-full items-center gap-1.5 sm:gap-2 rounded-xl bg-sky-600 px-3 sm:px-5 text-xs font-semibold text-white shadow-md hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
      >
        <Send className="h-4 w-4 shrink-0" />
        <span className="truncate">{t('support.telegram')}</span>
      </a>
    </div>
  );
};
