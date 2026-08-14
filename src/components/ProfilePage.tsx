import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X, GraduationCap, BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Skill, SkillType, Proficiency } from '@/types/database';

const PROFICIENCY_OPTIONS: { value: Proficiency; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const { notify } = useToast();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [showSkillForm, setShowSkillForm] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);

  const loadSkills = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('skills')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) {
      notify('error', 'Could not load your skills.');
      return;
    }
    setSkills(data as Skill[]);
  }, [user, notify]);

  useEffect(() => {
    setBio(profile?.bio ?? '');
    setDisplayName(profile?.display_name ?? '');
  }, [profile]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadSkills();
      setLoading(false);
    })();
  }, [loadSkills]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim(), bio: bio.trim() || null })
      .eq('id', user.id);
    setSavingProfile(false);
    if (error) {
      notify('error', 'Could not save your profile.');
    } else {
      await refreshProfile();
      notify('success', 'Profile updated.');
    }
  }

  async function deleteSkill(id: string) {
    const { error } = await supabase.from('skills').delete().eq('id', id);
    if (error) {
      notify('error', 'Could not delete skill.');
    } else {
      setSkills((prev) => prev.filter((s) => s.id !== id));
      notify('success', 'Skill removed.');
    }
  }

  const teachSkills = skills.filter((s) => s.type === 'teach');
  const learnSkills = skills.filter((s) => s.type === 'learn');

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display text-3xl font-semibold tracking-tight">My Profile</h1>
        <p className="mt-1 text-sm text-ink-500">
          This is how other members see you. Keep your skills up to date so people can find you.
        </p>
      </div>

      {/* Profile card */}
      <form onSubmit={saveProfile} className="card mb-8 p-6 animate-fade-in">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="displayName">
              Display name
            </label>
            <input
              id="displayName"
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              minLength={2}
            />
          </div>
          <div>
            <label className="label" htmlFor="bio">
              Bio <span className="text-ink-400">(optional)</span>
            </label>
            <input
              id="bio"
              className="input"
              placeholder="A line about you"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="submit" className="btn-primary" disabled={savingProfile}>
            {savingProfile ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>

      {/* Skills */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold tracking-tight">My Skills</h2>
        <button
          onClick={() => {
            setEditingSkill(null);
            setShowSkillForm(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Add skill
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : skills.length === 0 ? (
        <EmptySkills onAdd={() => setShowSkillForm(true)} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <SkillColumn
            title="I can teach"
            icon={<GraduationCap className="h-5 w-5" />}
            skills={teachSkills}
            accent="brand"
            onEdit={(s) => {
              setEditingSkill(s);
              setShowSkillForm(true);
            }}
            onDelete={deleteSkill}
          />
          <SkillColumn
            title="I want to learn"
            icon={<BookOpen className="h-5 w-5" />}
            skills={learnSkills}
            accent="accent"
            onEdit={(s) => {
              setEditingSkill(s);
              setShowSkillForm(true);
            }}
            onDelete={deleteSkill}
          />
        </div>
      )}

      {showSkillForm && (
        <SkillForm
          skill={editingSkill}
          onClose={() => setShowSkillForm(false)}
          onSaved={() => {
            setShowSkillForm(false);
            loadSkills();
          }}
        />
      )}
    </div>
  );
}

function SkeletonRow() {
  return <div className="card h-20 animate-pulse bg-ink-100/50" />;
}

function EmptySkills({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-16 text-center animate-fade-in">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <GraduationCap className="h-7 w-7" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold">No skills yet</h3>
      <p className="mt-1 max-w-xs text-sm text-ink-500">
        Add a skill you can teach or one you want to learn to get started.
      </p>
      <button onClick={onAdd} className="btn-primary mt-5">
        <Plus className="h-4 w-4" />
        Add your first skill
      </button>
    </div>
  );
}

function SkillColumn({
  title,
  icon,
  skills,
  accent,
  onEdit,
  onDelete,
}: {
  title: string;
  icon: React.ReactNode;
  skills: Skill[];
  accent: 'brand' | 'accent';
  onEdit: (s: Skill) => void;
  onDelete: (id: string) => void;
}) {
  const accentClasses =
    accent === 'brand'
      ? 'bg-brand-50 text-brand-700'
      : 'bg-accent-50 text-accent-700';
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center gap-2">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${accentClasses}`}>
          {icon}
        </div>
        <h3 className="font-semibold text-ink-800">{title}</h3>
        <span className="ml-auto text-sm text-ink-400">{skills.length}</span>
      </div>

      {skills.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-400">Nothing here yet.</p>
      ) : (
        <ul className="space-y-2">
          {skills.map((skill) => (
            <li
              key={skill.id}
              className="group flex items-center gap-3 rounded-lg border border-ink-100 px-3 py-2.5 transition hover:border-ink-200 hover:bg-ink-50"
            >
              <div className="flex-1">
                <p className="font-medium text-ink-900">{skill.name}</p>
                <p className="text-xs text-ink-400 capitalize">{skill.proficiency}</p>
              </div>
              <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                <button
                  onClick={() => onEdit(skill)}
                  className="rounded-md p-1.5 text-ink-400 hover:bg-ink-200 hover:text-ink-700"
                  aria-label="Edit skill"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDelete(skill.id)}
                  className="rounded-md p-1.5 text-ink-400 hover:bg-rose-100 hover:text-rose-600"
                  aria-label="Delete skill"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SkillForm({
  skill,
  onClose,
  onSaved,
}: {
  skill: Skill | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [name, setName] = useState(skill?.name ?? '');
  const [type, setType] = useState<SkillType>(skill?.type ?? 'teach');
  const [proficiency, setProficiency] = useState<Proficiency>(skill?.proficiency ?? 'beginner');
  const [busy, setBusy] = useState(false);

  const isLearn = type === 'learn';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (name.trim().length < 2) {
      notify('error', 'Skill name is too short.');
      return;
    }
    setBusy(true);

    const payload = {
      name: name.trim(),
      type,
      proficiency: isLearn ? 'want' : proficiency,
    };

    let result;
    if (skill) {
      result = await supabase.from('skills').update(payload).eq('id', skill.id);
    } else {
      result = await supabase.from('skills').insert({ ...payload, user_id: user.id });
    }

    setBusy(false);
    if (result.error) {
      notify('error', 'Could not save skill.');
    } else {
      notify('success', skill ? 'Skill updated.' : 'Skill added.');
      onSaved();
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-6 animate-fade-in">
      <div className="card w-full max-w-md p-6 animate-scale-in">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">
            {skill ? 'Edit skill' : 'Add a skill'}
          </h3>
          <button onClick={onClose} className="btn-ghost p-1.5">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Skill name</label>
            <input
              className="input"
              placeholder="e.g. Guitar, Spanish, React…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={60}
              autoFocus
            />
          </div>

          <div>
            <label className="label">Type</label>
            <div className="grid grid-cols-2 gap-2">
              <TypeButton
                active={type === 'teach'}
                onClick={() => setType('teach')}
                icon={<GraduationCap className="h-4 w-4" />}
                label="I can teach"
              />
              <TypeButton
                active={type === 'learn'}
                onClick={() => setType('learn')}
                icon={<BookOpen className="h-4 w-4" />}
                label="I want to learn"
              />
            </div>
          </div>

          {!isLearn && (
            <div>
              <label className="label">Proficiency</label>
              <div className="grid grid-cols-3 gap-2">
                {PROFICIENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setProficiency(opt.value)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      proficiency === opt.value
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-ink-200 text-ink-600 hover:bg-ink-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? 'Saving…' : skill ? 'Save changes' : 'Add skill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TypeButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
        active
          ? 'border-brand-500 bg-brand-50 text-brand-700'
          : 'border-ink-200 text-ink-600 hover:bg-ink-50'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
