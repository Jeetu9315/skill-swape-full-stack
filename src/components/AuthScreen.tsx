import { useState, type FormEvent } from 'react';
import { ArrowRight, Sparkles, Users, Zap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

type Mode = 'signin' | 'signup';

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setBusy(false);
      return;
    }

    const result =
      mode === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password, displayName.trim());

    if (result.error) setError(result.error);
    setBusy(false);
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left — form */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm animate-fade-in">
          <div className="mb-10">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="font-display text-xl font-semibold tracking-tight">SkillSwap</span>
            </div>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink-900">
            {mode === 'signup' ? 'Join the skill exchange' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm text-ink-500">
            {mode === 'signup'
              ? 'Teach what you know. Learn what you want. No money — just swaps.'
              : 'Sign in to manage your skills and swap requests.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="label" htmlFor="displayName">
                  Display name
                </label>
                <input
                  id="displayName"
                  className="input"
                  placeholder="Alex Rivera"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </div>
            )}

            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="input"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-500">
            {mode === 'signup' ? 'Already have an account?' : "Don't have one yet?"}{' '}
            <button
              onClick={() => {
                setMode(mode === 'signup' ? 'signin' : 'signup');
                setError(null);
              }}
              className="font-semibold text-brand-700 underline-offset-2 hover:underline"
            >
              {mode === 'signup' ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </div>
      </div>

      {/* Right — hero panel */}
      <div className="relative hidden overflow-hidden bg-ink-950 lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-ink-950 to-ink-900" />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 30%, rgba(59,216,152,0.25), transparent 40%), radial-gradient(circle at 80% 70%, rgba(249,115,22,0.18), transparent 45%)',
          }}
        />
        <div className="relative flex h-full flex-col justify-center px-16">
          <h2 className="font-display text-4xl font-medium leading-tight text-white">
            Trade skills,
            <br />
            not money.
          </h2>
          <p className="mt-4 max-w-md text-ink-300">
            SkillSwap connects people who want to teach with people who want to learn. Offer an hour
            of guitar lessons, get an hour of Spanish conversation back.
          </p>

          <div className="mt-12 space-y-5">
            <Feature icon={<Zap className="h-5 w-5" />} title="List your skills">
              Add what you can teach and what you want to learn in minutes.
            </Feature>
            <Feature icon={<Users className="h-5 w-5" />} title="Browse the community">
              Find people whose skills complement yours and send a swap request.
            </Feature>
            <Feature icon={<Sparkles className="h-5 w-5" />} title="Arrange a swap">
              Accept, decline, or cancel requests — all in one inbox.
            </Feature>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-300 ring-1 ring-white/10">
        {icon}
      </div>
      <div>
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="text-sm text-ink-300">{children}</p>
      </div>
    </div>
  );
}
