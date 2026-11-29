import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Activity, Cpu, HardDrive, MemoryStick, Network, RefreshCw, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { MetricDataPoint } from '../../types/index';
import { api } from '../../lib/api';
import { formatBytes } from '../../lib/utils';

type MonitorRange = '1h' | '6h' | '24h' | '7d';

interface HostMonitorModalProps {
  connectionId: string;
  name: string;
  host: string;
  provider: string;
  status: string;
  specs: Array<{ label: string; value: string }>;
  onClose: () => void;
}

export const HostMonitorModal: React.FC<HostMonitorModalProps> = ({
  connectionId,
  name,
  host,
  provider,
  status,
  specs,
  onClose
}) => {
  const [range, setRange] = useState<MonitorRange>('24h');
  const [metrics, setMetrics] = useState<MetricDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const result = await api.getConnectionMetrics(connectionId, range);
      setMetrics(result.data || []);
      setError('');
    } catch (err: any) {
      setError(err?.message || 'Could not load monitoring history.');
      setMetrics([]);
    } finally {
      setIsLoading(false);
    }
  }, [connectionId, range]);

  useEffect(() => {
    setIsLoading(true);
    fetchHistory(true);
    const timer = window.setInterval(() => fetchHistory(), 30_000);
    return () => window.clearInterval(timer);
  }, [fetchHistory]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const chartData = useMemo(() => metrics.map(point => ({
    ...point,
    time: new Date(point.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    rxMbps: point.networkRxKbps == null ? null : Math.round(point.networkRxKbps / 1000 * 100) / 100,
    txMbps: point.networkTxKbps == null ? null : Math.round(point.networkTxKbps / 1000 * 100) / 100
  })), [metrics]);
  const latest = metrics[metrics.length - 1];

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${name} monitor mode`}
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section className="w-full max-w-6xl max-h-[calc(100vh-1.5rem)] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-950/95 px-5 py-4 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-2.5 text-cyan-300">
              <Activity className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-white">{name} Monitor Mode</h2>
              <p className="truncate text-xs text-slate-400">{provider} · {host}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" title="Close monitor mode">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'CPU', value: latest ? `${latest.cpu.toFixed(1)}%` : '—', detail: latest?.cpuCoresTotal ? `${latest.cpuCoresTotal} cores` : 'Processor', icon: Cpu, color: 'text-cyan-300' },
              { label: 'RAM', value: latest ? `${latest.memory.toFixed(1)}%` : '—', detail: latest?.memoryBytesTotal ? `${formatBytes(latest.memoryBytesUsed || 0)} / ${formatBytes(latest.memoryBytesTotal)}` : 'System memory', icon: MemoryStick, color: 'text-emerald-300' },
              { label: 'Storage', value: latest?.storage == null ? '—' : `${latest.storage.toFixed(1)}%`, detail: latest?.storageBytesTotal ? `${formatBytes(latest.storageBytesUsed || 0)} / ${formatBytes(latest.storageBytesTotal)}` : 'Physical storage', icon: HardDrive, color: 'text-purple-300' },
              { label: 'Network', value: latest ? `${((latest.networkRxKbps || 0) / 1000).toFixed(2)} Mbps` : '—', detail: 'Inbound throughput', icon: Network, color: 'text-blue-300' }
            ].map(metric => (
              <div key={metric.label} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">{metric.label}</p>
                  <metric.icon className={`h-3.5 w-3.5 ${metric.color}`} />
                </div>
                <p className={`mt-1 text-lg font-bold ${metric.color}`}>{metric.value}</p>
                <p className="truncate text-[10px] text-slate-500">{metric.detail}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">Host specifications</h3>
              <p className="text-[11px] text-slate-500">Current inventory and latest collected telemetry</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-md border px-2 py-1 text-[10px] font-bold ${status === 'ONLINE' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : status === 'DEGRADED' ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>{status}</span>
              <button onClick={() => fetchHistory(true)} className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-cyan-500/40 hover:text-white">
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {[{ label: 'Host', value: host }, { label: 'Provider', value: provider }, ...specs].map((spec, index) => (
              <div key={`${spec.label}-${index}`} className="min-w-0 rounded-lg border border-slate-800/80 bg-slate-900/50 px-3 py-2">
                <p className="text-[9px] font-semibold uppercase text-slate-500">{spec.label}</p>
                <p className="mt-1 truncate text-xs font-semibold text-slate-200" title={spec.value}>{spec.value || '—'}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
            <div>
              <h3 className="text-sm font-bold text-white">Performance history</h3>
              <p className="text-[11px] text-slate-500">Charts are scoped to this host and refresh every 30 seconds</p>
            </div>
            <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-1">
              {(['1h', '6h', '24h', '7d'] as MonitorRange[]).map(option => (
                <button key={option} onClick={() => setRange(option)} className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${range === option ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'}`}>{option}</button>
              ))}
            </div>
          </div>

          {error && <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</div>}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div><h4 className="text-xs font-bold text-white">CPU & Memory</h4><p className="text-[10px] text-slate-500">Utilization over time</p></div>
                <div className="flex gap-3 text-[10px]"><span className="text-cyan-300">● CPU</span><span className="text-emerald-300">● RAM</span></div>
              </div>
              {chartData.length > 1 ? <div className="h-56"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} /><XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} /><YAxis domain={[0, 100]} unit="%" stroke="#64748b" fontSize={10} tickLine={false} /><Tooltip contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: 10, fontSize: 11 }} /><Line type="monotone" dataKey="cpu" name="CPU %" stroke="#06b6d4" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="memory" name="RAM %" stroke="#10b981" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div> : <ChartEmpty loading={isLoading} points={chartData.length} />}
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div><h4 className="text-xs font-bold text-white">Network Bandwidth</h4><p className="text-[10px] text-slate-500">Inbound and outbound · Mbps</p></div>
                <div className="flex gap-3 text-[10px]"><span className="text-blue-300">● Rx</span><span className="text-purple-300">● Tx</span></div>
              </div>
              {chartData.length > 1 ? <div className="h-56"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="hostMonitorRx" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} /><stop offset="95%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient><linearGradient id="hostMonitorTx" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} /><stop offset="95%" stopColor="#a855f7" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} /><XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} /><YAxis stroke="#64748b" fontSize={10} tickLine={false} /><Tooltip contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: 10, fontSize: 11 }} /><Area type="monotone" dataKey="rxMbps" name="Rx Mbps" stroke="#3b82f6" fill="url(#hostMonitorRx)" connectNulls={false} /><Area type="monotone" dataKey="txMbps" name="Tx Mbps" stroke="#a855f7" fill="url(#hostMonitorTx)" connectNulls={false} /></AreaChart></ResponsiveContainer></div> : <ChartEmpty loading={isLoading} points={chartData.length} />}
            </div>
          </div>
          {chartData.length === 1 && <p className="text-center text-[11px] text-slate-500">One sample is available. Trend lines will appear after the next telemetry poll.</p>}
        </div>
      </section>
    </div>
  );

  return createPortal(modal, document.body);
};

const ChartEmpty: React.FC<{ loading: boolean; points: number }> = ({ loading, points }) => (
  <div className="flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-950/40 text-center">
    {loading ? <RefreshCw className="mb-2 h-5 w-5 animate-spin text-cyan-400" /> : <Activity className="mb-2 h-6 w-6 text-slate-600" />}
    <p className="text-xs text-slate-300">{loading ? 'Loading telemetry…' : points === 0 ? 'No telemetry samples for this host yet' : 'Collecting enough samples for a chart'}</p>
    {points === 0 && !loading && <p className="mt-1 text-[10px] text-slate-500">History will appear after the monitoring poller records data.</p>}
  </div>
);
