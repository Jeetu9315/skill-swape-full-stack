import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, GraduationCap, BookOpen, ArrowRight, X, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { ProfileWithSkills, Skill } from '@/types/database';

type FilterType = 'all' | 'teach' | 'learn';

export default function ExplorePage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [profiles, setProfiles] = useState<ProfileWithSkills[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [swapTarget, setSwapTarget] = useState<ProfileWithSkills | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*, skills(*)')
      .neq('id', user?.id ?? '')
      .order('created_at', { ascending: false });

    if (error) {
      notify('error', 'Could not load community members.');
      setLoading(false);
      return;
    }

    setProfiles(data as ProfileWithSkills[]);
    setLoading(false);
  }, [user, notify]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) => {
      if (filter !== 'all' && !p.skills.some((s) => s.type === filter)) return false;
      if (!q) return true;
      const inName = p.display_name.toLowerCase().includes(q);
      const inSkill = p.skills.some((s) => s.name.toLowerCase().includes(q));
      return inName || inSkill;
    });
  }, [profiles, search, filter]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Explore the community</h1>
        <p className="mt-1 text-sm text-ink-500">
          Browse skills other members offer and want. Found a match? Send a swap request.
        </p>
      </div>

      {/* Controls */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            className="input pl-9"
            placeholder="Search by name or skill…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-400 hover:bg-ink-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex gap-1 rounded-lg border border-ink-200 bg-white p-1">
          {(['all', 'teach', 'learn'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition capitalize ${
                filter === f ? 'bg-ink-900 text-white' : 'text-ink-500 hover:text-ink-800'
              }`}
            >
              {f === 'all' ? 'All' : f === 'teach' ? 'Teaching' : 'Learning'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card h-48 animate-pulse bg-ink-100/50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center animate-fade-in">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-400">
            <Search className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold">No matches found</h3>
          <p className="mt-1 max-w-xs text-sm text-ink-500">
            {search
              ? 'Try a different search term or filter.'
              : 'No other members have added skills yet.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <ProfileCard key={p.id} profile={p} onRequest={() => setSwapTarget(p)} />
          ))}
        </div>
      )}

      {swapTarget && (
        <SwapRequestModal
          target={swapTarget}
          onClose={() => setSwapTarget(null)}
          onSent={() => {
            setSwapTarget(null);
            notify('success', 'Swap request sent!');
          }}
        />
      )}
    </div>
  );
}

function ProfileCard({
  profile,
  onRequest,
}: {
  profile: ProfileWithSkills;
  onRequest: () => void;
}) {
  const teach = profile.skills.filter((s) => s.type === 'teach');
  const learn = profile.skills.filter((s) => s.type === 'learn');

  return (
    <div className="card group p-5 transition-all duration-200 hover:shadow-lift animate-fade-in">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 font-display text-lg font-semibold text-brand-700">
          {profile.display_name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-ink-900">{profile.display_name}</h3>
          {profile.bio && <p className="truncate text-xs text-ink-500">{profile.bio}</p>}
        </div>
      </div>

      <SkillList
        label="Teaches"
        icon={<GraduationCap className="h-3.5 w-3.5" />}
        skills={teach}
        tone="brand"
      />
      <SkillList
        label="Wants to learn"
        icon={<BookOpen className="h-3.5 w-3.5" />}
        skills={learn}
        tone="accent"
      />

      <button onClick={onRequest} className="btn-secondary mt-4 w-full group-hover:bg-brand-50 group-hover:text-brand-700">
        Propose a swap
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </button>
    </div>
  );
}

function SkillList({
  label,
  icon,
  skills,
  tone,
}: {
  label: string;
  icon: React.ReactNode;
  skills: Skill[];
  tone: 'brand' | 'accent';
}) {
  if (skills.length === 0) return null;
  const chipClass =
    tone === 'brand' ? 'bg-brand-50 text-brand-700' : 'bg-accent-50 text-accent-700';
  return (
    <div className="mb-3">
      <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-ink-400">
        {icon}
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {skills.slice(0, 4).map((s) => (
          <span key={s.id} className={`chip ${chipClass}`}>
            {s.name}
          </span>
        ))}
        {skills.length > 4 && <span className="chip bg-ink-100 text-ink-500">+{skills.length - 4}</span>}
      </div>
    </div>
  );
}

function SwapRequestModal({
  target,
  onClose,
  onSent,
}: {
  target: ProfileWithSkills;
  onClose: () => void;
  onSent: () => void;
}) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [mySkills, setMySkills] = useState<Skill[]>([]);
  const [theirSkills, setTheirSkills] = useState<Skill[]>([]);
  const [myPick, setMyPick] = useState<string>('');
  const [theirPick, setTheirPick] = useState<string>('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [mine, theirs] = await Promise.all([
        supabase.from('skills').select('*').eq('user_id', user!.id).eq('type', 'teach'),
        supabase.from('skills').select('*').eq('user_id', target.id).eq('type', 'teach'),
      ]);
      setMySkills((mine.data as Skill[]) ?? []);
      setTheirSkills((theirs.data as Skill[]) ?? []);
      setMyPick(((mine.data as Skill[]) ?? [])[0]?.id ?? '');
      setTheirPick(((theirs.data as Skill[]) ?? [])[0]?.id ?? '');
    })();
  }, [user, target.id]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!myPick || !theirPick) {
      notify('error', 'Pick which skills to swap.');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('swap_requests').insert({
      requester_id: user.id,
      receiver_id: target.id,
      requester_skill_id: myPick,
      receiver_skill_id: theirPick,
      message: message.trim() || null,
    });
    setBusy(false);
    if (error) {
      notify('error', 'Could not send request. You may already have a pending swap with this person.');
      return;
    }
    onSent();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink-950/40 backdrop-blur-sm sm:items-center sm:p-6 animate-fade-in">
      <div className="card w-full max-w-lg p-6 animate-scale-in">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold">Propose a swap</h3>
            <p className="text-sm text-ink-500">with {target.display_name}</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5">
            <X className="h-4 w-4" />
          </button>
        </div>

        {mySkills.length === 0 ? (
          <div className="rounded-lg border border-accent-200 bg-accent-50 px-4 py-6 text-center">
            <p className="text-sm text-accent-800">
              You need to add at least one skill you can <strong>teach</strong> before you can propose
              a swap.
            </p>
          </div>
        ) : theirSkills.length === 0 ? (
          <div className="rounded-lg border border-ink-200 bg-ink-50 px-4 py-6 text-center">
            <p className="text-sm text-ink-600">
              {target.display_name} hasn't listed any teachable skills yet.
            </p>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-4">
            <SwapPicker
              label="You offer to teach"
              skills={mySkills}
              value={myPick}
              onChange={setMyPick}
            />
            <SwapPicker
              label={`In exchange, ${target.display_name} teaches you`}
              skills={theirSkills}
              value={theirPick}
              onChange={setTheirPick}
            />
            <div>
              <label className="label">
                Message <span className="text-ink-400">(optional)</span>
              </label>
              <textarea
                className="input min-h-20 resize-y"
                placeholder="Hi! I'd love to swap…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={300}
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Sending…' : 'Send request'}
                {!busy && <Send className="h-4 w-4" />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function SwapPicker({
  label,
  skills,
  value,
  onChange,
}: {
  label: string;
  skills: Skill[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {skills.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.proficiency})
          </option>
        ))}
      </select>
    </div>
  );
}
