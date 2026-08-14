import { useEffect, useState } from 'react';
import AuthScreen from '@/components/AuthScreen';
import NavBar, { type Page } from '@/components/NavBar';
import ExplorePage from '@/components/ExplorePage';
import InboxPage from '@/components/InboxPage';
import ProfilePage from '@/components/ProfilePage';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';

function AppContent() {
  const { session, loading } = useAuth();
  const [page, setPage] = useState<Page>('explore');
  const [inboxCount, setInboxCount] = useState(0);

  useEffect(() => {
    if (!session) return;

    const userId = session.user.id;

    async function loadCount() {
      const { count } = await supabase
        .from('swap_requests')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', userId)
        .eq('status', 'pending');
      setInboxCount(count ?? 0);
    }

    loadCount();
  }, [session, page]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-50">
        <div className="flex items-center gap-3 text-ink-500">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-ink-200 border-t-brand-600" />
          <span className="text-sm">Loading SkillSwap…</span>
        </div>
      </div>
    );
  }

  if (!session) return <AuthScreen />;

  return (
    <div className="min-h-screen bg-ink-50">
      <NavBar page={page} onNavigate={setPage} inboxCount={inboxCount} />
      <main key={page} className="animate-fade-in">
        {page === 'explore' && <ExplorePage />}
        {page === 'inbox' && <InboxPage />}
        {page === 'profile' && <ProfilePage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
