import { useCallback, useEffect, useState } from 'react';
import { Inbox, Send, Check, X, Clock, ArrowLeftRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { SwapRequestWithDetails, SwapStatus } from '@/types/database';

type Tab = 'incoming' | 'outgoing';

export default function InboxPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [tab, setTab] = useState<Tab>('incoming');
  const [requests, setRequests] = useState<SwapRequestWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const column = tab === 'incoming' ? 'receiver_id' : 'requester_id';
    const { data, error } = await supabase
      .from('swap_requests')
      .select(
        '*, requester:profiles!requester_id(*), receiver:profiles!receiver_id(*), requester_skill:skills!requester_skill_id(*), receiver_skill:skills!receiver_skill_id(*)'
      )
      .eq(column, user.id)
      .order('created_at', { ascending: false });

    if (error) {
      notify('error', 'Could not load your swap requests.');
      setLoading(false);
      return;
    }

    setRequests(data as SwapRequestWithDetails[]);
    setLoading(false);
  }, [user, tab, notify]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function updateStatus(id: string, status: SwapStatus) {
    setActionId(id);
    const { error } = await supabase.from('swap_requests').update({ status }).eq('id', id);
    setActionId(null);
    if (error) {
      notify('error', 'Could not update request.');
    } else {
      notify('success', `Request ${status}.`);
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  }

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Swap Inbox</h1>
        <p className="mt-1 text-sm text-ink-500">
          Manage requests you've received and sent. Accept to arrange a swap, or decline to pass.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-lg border border-ink-200 bg-white p-1 w-fit">
        <TabButton
          active={tab === 'incoming'}
          onClick={() => setTab('incoming')}
          icon={<Inbox className="h-4 w-4" />}
          label="Incoming"
          count={tab === 'incoming' ? pendingCount : undefined}
        />
        <TabButton
          active={tab === 'outgoing'}
          onClick={() => setTab('outgoing')}
          icon={<Send className="h-4 w-4" />}
          label="Outgoing"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-ink-100/50" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center animate-fade-in">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-400">
            {tab === 'incoming' ? <Inbox className="h-7 w-7" /> : <Send className="h-7 w-7" />}
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold">
            {tab === 'incoming' ? 'No incoming requests' : 'No outgoing requests'}
          </h3>
          <p className="mt-1 max-w-xs text-sm text-ink-500">
            {tab === 'incoming'
              ? 'When someone sends you a swap request, it will appear here.'
              : 'Head to Explore and propose a swap to get started.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <RequestCard
              key={req.id}
              req={req}
              isIncoming={tab === 'incoming'}
              actionId={actionId}
              onAccept={() => updateStatus(req.id, 'accepted')}
              onDecline={() => updateStatus(req.id, 'declined')}
              onCancel={() => updateStatus(req.id, 'cancelled')}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${
        active ? 'bg-ink-900 text-white' : 'text-ink-500 hover:text-ink-800'
      }`}
    >
      {icon}
      {label}
      {count !== undefined && count > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1.5 text-xs font-semibold text-white">
          {count}
        </span>
      )}
    </button>
  );
}

function StatusBadge({ status }: { status: SwapStatus }) {
  const styles: Record<SwapStatus, string> = {
    pending: 'bg-amber-50 text-amber-700',
    accepted: 'bg-emerald-50 text-emerald-700',
    declined: 'bg-rose-50 text-rose-700',
    cancelled: 'bg-ink-100 text-ink-500',
  };
  const Icon =
    status === 'pending' ? Clock : status === 'accepted' ? Check : status === 'declined' ? X : ArrowLeftRight;
  return (
    <span className={`chip ${styles[status]} capitalize`}>
      <Icon className="h-3 w-3" />
      {status}
    </span>
  );
}

function RequestCard({
  req,
  isIncoming,
  actionId,
  onAccept,
  onDecline,
  onCancel,
}: {
  req: SwapRequestWithDetails;
  isIncoming: boolean;
  actionId: string | null;
  onAccept: () => void;
  onDecline: () => void;
  onCancel: () => void;
}) {
  const other = isIncoming ? req.requester : req.receiver;
  const mySkill = isIncoming ? req.receiver_skill : req.requester_skill;
  const theirSkill = isIncoming ? req.requester_skill : req.receiver_skill;
  const isPending = req.status === 'pending';
  const isBusy = actionId === req.id;

  return (
    <div className="card p-5 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 font-display font-semibold text-brand-700">
            {other?.display_name?.charAt(0).toUpperCase() ?? '?'}
          </div>
          <div>
            <p className="font-semibold text-ink-900">{other?.display_name ?? 'Unknown'}</p>
            <p className="text-xs text-ink-400">
              {isIncoming ? 'wants to swap with you' : 'you proposed to'}
            </p>
          </div>
        </div>
        <StatusBadge status={req.status} />
      </div>

      {/* Swap visualization */}
      <div className="mt-4 flex items-center gap-3 rounded-lg bg-ink-50 px-4 py-3">
        <div className="flex-1">
          <p className="text-xs text-ink-400">{isIncoming ? 'They teach you' : 'You teach'}</p>
          <p className="font-medium text-ink-800">{theirSkill?.name ?? '—'}</p>
        </div>
        <ArrowLeftRight className="h-4 w-4 shrink-0 text-ink-300" />
        <div className="flex-1 text-right">
          <p className="text-xs text-ink-400">{isIncoming ? 'You teach them' : 'They teach you'}</p>
          <p className="font-medium text-ink-800">{mySkill?.name ?? '—'}</p>
        </div>
      </div>

      {req.message && (
        <p className="mt-3 rounded-lg border border-ink-100 bg-white px-3 py-2 text-sm text-ink-600">
          "{req.message}"
        </p>
      )}

      {/* Actions */}
      {isPending && (
        <div className="mt-4 flex justify-end gap-2">
          {isIncoming ? (
            <>
              <button
                onClick={onDecline}
                className="btn-secondary"
                disabled={isBusy}
              >
                <X className="h-4 w-4" />
                Decline
              </button>
              <button onClick={onAccept} className="btn-primary" disabled={isBusy}>
                {isBusy ? '…' : <Check className="h-4 w-4" />}
                Accept
              </button>
            </>
          ) : (
            <button onClick={onCancel} className="btn-secondary" disabled={isBusy}>
              <X className="h-4 w-4" />
              Cancel request
            </button>
          )}
        </div>
      )}
    </div>
  );
}
