import React, { useEffect, useState } from 'react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { Download, ChevronRight, ChevronDown } from 'lucide-react';

export const EmergencyHistoryPage: React.FC = () => {
  const { allIncidents, fetchActiveData } = useVoiceShieldStore();
  const [filter, setFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetchActiveData();
  }, []);

  const filtered = allIncidents.filter((i) => {
    if (filter === 'all') return true;
    if (filter === 'critical') return i.priority === 'CRITICAL';
    if (filter === 'active') return i.status === 'active';
    return true;
  });

  const handleExport = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(allIncidents, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `voiceshield-history-${Date.now()}.json`);
    dlAnchor.click();
  };

  return (
    <div className="py-6 space-y-8">
      {/* 9.7: Header with filters as small text chips and an export link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">
            Incident History
          </h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Archived emergency transmissions and dispatch logs
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Small text chips */}
          <div className="flex items-center gap-1 text-xs">
            {['all', 'critical', 'active'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-md capitalize font-mono text-[11px] transition-colors ${
                  filter === f
                    ? 'bg-[var(--text)] text-[var(--bg)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            onClick={handleExport}
            className="text-xs text-[var(--muted)] hover:text-[var(--text)] flex items-center gap-1 transition-colors"
          >
            <Download className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* 9.7: A table with hairline rows */}
      <div className="border-t border-[var(--border)] overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--muted)]">
              <th className="py-2.5 pr-4 font-normal">Date & Time</th>
              <th className="py-2.5 pr-4 font-normal">Category</th>
              <th className="py-2.5 pr-4 font-normal">Priority</th>
              <th className="py-2.5 pr-4 font-normal">Location</th>
              <th className="py-2.5 pr-4 font-normal">Status</th>
              <th className="py-2.5 font-normal">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {filtered.map((inc) => {
              const isExpanded = expandedId === inc.id;
              return (
                <React.Fragment key={inc.id}>
                  <tr
                    onClick={() => setExpandedId(isExpanded ? null : inc.id)}
                    className="cursor-pointer hover:bg-[var(--surface)] transition-colors"
                  >
                    <td className="py-3 pr-4 text-[var(--muted)] whitespace-nowrap">
                      {new Date(inc.created_at).toLocaleDateString()} {new Date(inc.created_at).toLocaleTimeString()}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[var(--text)] capitalize">
                      {inc.category}
                    </td>
                    <td className="py-3 pr-4">
                      {inc.priority === 'CRITICAL' ? (
                        <span className="text-[var(--accent)] font-bold">{inc.priority}</span>
                      ) : (
                        <span className="text-[var(--muted)]">{inc.priority}</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-[var(--muted)] max-w-xs truncate">
                      {inc.address}
                    </td>
                    <td className="py-3 pr-4 capitalize text-[var(--text)]">
                      {inc.status}
                    </td>
                    <td className="py-3 text-[var(--muted)]">
                      {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[var(--surface)]">
                      <td colSpan={6} className="p-4 space-y-2 border-b border-[var(--border)]">
                        <div className="text-[11px] text-[var(--muted)]">
                          Transcript: <span className="text-[var(--text)] italic font-sans font-medium">"{inc.transcript || 'None'}"</span>
                        </div>
                        <div className="text-[11px] text-[var(--muted)] flex gap-6">
                          <span>Ambulance: {inc.ambulance_missions[0]?.unit_code || 'None'} ({inc.ambulance_missions[0]?.status || 'N/A'})</span>
                          <span>Drone: {inc.drone_missions[0]?.drone_id || 'None'} ({inc.drone_missions[0]?.payload || 'N/A'})</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[var(--muted)]">
                  No incident logs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
