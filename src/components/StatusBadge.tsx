import React from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';

interface StatusBadgeProps {
  type: 'present' | 'absent' | 'verified' | 'synced' | 'pending' | 'failed' | 'active' | 'ended';
  label?: string;
}

const CONFIG = {
  present: { text: 'Present', cls: 'text-emerald-700', Icon: CheckCircle2 },
  absent: { text: 'Absent', cls: 'text-rose-700', Icon: AlertCircle },
  verified: { text: 'Verified', cls: 'text-emerald-700', Icon: CheckCircle2 },
  synced: { text: 'Synced', cls: 'text-emerald-700', Icon: CheckCircle2 },
  pending: { text: 'Pending Sync', cls: 'text-amber-700', Icon: Clock },
  failed: { text: 'Retry Queued', cls: 'text-rose-700', Icon: AlertCircle },
  active: { text: 'Active', cls: 'text-emerald-700', Icon: CheckCircle2 },
  ended: { text: 'Ended', cls: 'text-slate-500', Icon: Clock },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ type, label }) => {
  const { text, cls, Icon } = CONFIG[type];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${cls}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label || text}</span>
    </span>
  );
};
