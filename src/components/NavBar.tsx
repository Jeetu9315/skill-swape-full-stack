import { LogOut, Sparkles, Compass, Inbox, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export type Page = 'explore' | 'inbox' | 'profile';

interface NavBarProps {
  page: Page;
  onNavigate: (p: Page) => void;
  inboxCount: number;
}

export default function NavBar({ page, onNavigate, inboxCount }: NavBarProps) {
  const { profile, signOut } = useAuth();

  const items: { id: Page; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'explore', label: 'Explore', icon: <Compass className="h-4 w-4" /> },
    { id: 'inbox', label: 'Inbox', icon: <Inbox className="h-4 w-4" />, badge: inboxCount },
    { id: 'profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <button onClick={() => onNavigate('explore')} className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">SkillSwap</span>
        </button>

        <nav className="flex items-center gap-1">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                page === item.id
                  ? 'bg-ink-100 text-ink-900'
                  : 'text-ink-500 hover:bg-ink-50 hover:text-ink-800'
              }`}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1.5 text-xs font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          ))}

          <div className="mx-2 hidden h-6 w-px bg-ink-200 sm:block" />

          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-sm text-ink-600">{profile?.display_name}</span>
          </div>

          <button
            onClick={signOut}
            className="btn-ghost ml-1 px-2.5"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </header>
  );
}
