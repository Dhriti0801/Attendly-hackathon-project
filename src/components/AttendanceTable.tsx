import React from 'react';
import type { AttendanceRecord } from '../types/attendance';
import { StatusBadge } from './StatusBadge';

interface AttendanceTableProps {
  records: AttendanceRecord[];
  emptyMessage?: string;
}

export const AttendanceTable: React.FC<AttendanceTableProps> = ({
  records,
  emptyMessage = 'No attendance records match the current filters.',
}) => {
  if (records.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-700">{emptyMessage}</p>
        <p className="mt-1 text-xs text-slate-500">
          Records appear here as soon as students verify QR + OTP attendance or sync offline queues.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <th className="px-4 py-3 whitespace-nowrap">Student</th>
              <th className="px-4 py-3 whitespace-nowrap">Roll No.</th>
              <th className="px-4 py-3 whitespace-nowrap">Class & Subject</th>
              <th className="px-4 py-3 whitespace-nowrap">Date & Time</th>
              <th className="px-4 py-3 whitespace-nowrap">Attendance</th>
              <th className="px-4 py-3 whitespace-nowrap">QR Check</th>
              <th className="px-4 py-3 whitespace-nowrap">OTP Check</th>
              <th className="px-4 py-3 whitespace-nowrap">Sync Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.map((rec) => {
              const timeStr = new Date(rec.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });
              return (
                <tr key={rec.eventId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {rec.studentName}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {rec.rollNumber}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="text-slate-900 font-medium">{rec.className}</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="text-slate-500 text-xs">{rec.subject}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {rec.date} · {timeStr}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge type={rec.status} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge
                      type={rec.qrVerified ? 'verified' : 'absent'}
                      label={rec.qrVerified ? 'Signed QR' : 'Not Scanned'}
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge
                      type={rec.otpVerified ? 'verified' : 'absent'}
                      label={rec.otpVerified ? 'OTP Matched' : 'Unverified'}
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge type={rec.syncStatus} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
