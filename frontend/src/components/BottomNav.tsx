'use client';

import type { ScreenId } from '@/types/skillvaani';
import { Icon } from './Icon';

const NAV_ITEMS: Array<{ key: ScreenId; label: string; icon: string }> = [
  { key: 'dashboard', label: 'Learn', icon: 'headphones' },
  { key: 'create', label: 'Create', icon: 'auto_awesome' },
  { key: 'ask', label: 'Ask', icon: 'mic' },
  { key: 'community', label: 'Experts', icon: 'groups' },
];

export function BottomNav({
  active,
  onNavigate,
}: {
  active: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}) {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 bg-light-surface-container-lowest border-t border-light-outline-variant px-2 py-2 z-20"
    >
      <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[54px] rounded-2xl transition-colors ${
                isActive
                  ? 'bg-primary-soft text-light-primary'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <Icon name={item.icon} className="text-[22px]" fill={isActive} />
              <span className="font-label text-[12px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
