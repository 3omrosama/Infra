import React, { useState } from 'react';
import { 
  Server, 
  Cpu, 
  HardDrive, 
  Network, 
  Activity, 
  Layers, 
  RefreshCw, 
  ExternalLink, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Radar,
  Lock
} from 'lucide-react';
import { ESXiHost } from '../types/index';
import { formatBytes, formatUptime } from '../lib/utils';
import { api } from '../lib/api';
import { useNotifications } from '../context/NotificationContext';

interface ESXiViewProps {
  hosts: ESXiHost[];
  onRefresh: () => void;
  onNavigateToVMs: () => void;
  canManage: boolean;
}

export const ESXiView: React.FC<ESXiViewProps> = ({
  hosts = [],
  onRefresh,
  onNavigateToVMs,
  canManage
}) => {
  const { showToast } = useNotifications();
  const safeHosts = hosts || [];
  const [selectedHostId, setSelectedHostId] = useState<string | null>(safeHosts[0]?.id || null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanPanelOpen, setScanPanelOpen] = useState(false);
  const [discoveredHosts, setDiscoveredHosts] = useState<{
    ipAddress: string;
    product: string;
    alreadyRegistered: boolean;
    connectionName?: string;
  }[]>([]);
  const [scannedNetworks, setScannedNetworks] = useState<string[]>([]);
  const [scannedHostsCount, setScannedHostsCount] = useState(0);
  const [selectedDiscoveredHosts, setSelectedDiscoveredHosts] = useState<string[]>([]);
  const [scanUsername, setScanUsername] = useState('root');
  const [scanPassword, setScanPassword] = useState('');
  const [isConnectingDiscovered, setIsConnectingDiscovered] = useState(false);

  const selectedHost = safeHosts.find(h => h.id === selectedHostId) || safeHosts[0];

  const handleRefreshClick = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await Promise.resolve(onRefresh());
    } finally {
      setTimeout(() => {
        setIsRefreshing(false);
      }, 500);
    }
  };

  const handleScanNetwork = async () => {
    setIsScanning(true);
    setScanPanelOpen(true);
    setDiscoveredHosts([]);
    setSelectedDiscoveredHosts([]);
    try {
      const result = await api.discoverESXiNetwork();
      setDiscoveredHosts(result.hosts);
      setScannedNetworks(result.scannedNetworks);
      setScannedHostsCount(result.scannedHosts);
      setSelectedDiscoveredHosts(result.hosts.filter(host => !host.alreadyRegistered).map(host => host.ipAddress));
      showToast('Network Scan Complete', `Found ${result.hosts.length} ESXi host(s) on ${result.scannedNetworks.join(', ')}`, 'INFO');
    } catch (error: any) {
      showToast('Network Scan Failed', error?.message || 'Could not scan the local network for ESXi hosts.', 'CRITICAL');
    } finally {
      setIsScanning(false);
    }
  };

  const handleConnectDiscovered = async () => {
    const hostsToAdd = discoveredHosts.filter(host => selectedDiscoveredHosts.includes(host.ipAddress) && !host.alreadyRegistered);
    if (!hostsToAdd.length || !scanUsername.trim() || !scanPassword) return;

    setIsConnectingDiscovered(true);
    let added = 0;
    const failures: string[] = [];
    try {
      for (const host of hostsToAdd) {
        const config = {
          name: `ESXi ${host.ipAddress}`,
          type: 'ESXI' as const,
          host: host.ipAddress,
          port: 443,
          useHttps: true,
          skipSslVerify: true,
          username: scanUsername.trim(),
          password: scanPassword,
          pollIntervalSec: 30
        };
        try {
          const test = await api.testConnectionConfig(config);
          if (!test.success) {
            failures.push(`${host.ipAddress}: ${test.message}`);
            continue;
          }
          await api.createConnection(config);
          added++;
        } catch (error: any) {
          failures.push(`${host.ipAddress}: ${error?.message || 'Connection failed'}`);
        }
      }

      if (added > 0) {
        showToast('ESXi Hosts Added', `Connected ${added} discovered host(s). Credentials are encrypted when saved.`, 'INFO');
        setScanPassword('');
        setScanPanelOpen(false);
        await onRefresh();
      }
      if (failures.length) {
        showToast('Some Hosts Need Attention', failures.slice(0, 3).join(' • '), 'WARNING');
      }
    } finally {
      setIsConnectingDiscovered(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">VMware ESXi Hypervisors</h2>
          <p className="text-xs text-slate-400">
            Bare-metal hypervisor cluster nodes, VMFS datastores, and virtual distributed switches
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="btn-refresh-esxi"
            disabled={isRefreshing}
            onClick={handleRefreshClick}
            className={`flex items-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition-all select-none ${
              isRefreshing
                ? 'opacity-75 cursor-not-allowed text-cyan-300 border-cyan-500/30'
                : 'hover:bg-slate-800 hover:text-white active:scale-95'
            }`}
            title="Refresh ESXi hypervisors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          {canManage && (
            <button
              id="btn-scan-esxi-network"
              type="button"
              disabled={isScanning || isConnectingDiscovered}
              onClick={handleScanNetwork}
              className="flex items-center gap-1.5 px-3 py-2 bg-cyan-600/15 border border-cyan-500/30 text-cyan-200 hover:bg-cyan-600/25 rounded-xl text-xs font-semibold transition-all disabled:opacity-60"
              title="Scan the local private network for VMware ESXi hosts"
            >
              <Radar className={`w-3.5 h-3.5 ${isScanning ? 'animate-pulse' : ''}`} />
              <span>{isScanning ? 'Scanning LAN...' : 'Scan Network'}</span>
            </button>
          )}

          <button
            id="btn-esxi-jump-vms"
            onClick={onNavigateToVMs}
            className="flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-all"
          >
            <Cpu className="w-4 h-4" />
            <span>View All Hosted VMs</span>
          </button>
        </div>
      </div>

      {scanPanelOpen && (
        <section className="rounded-2xl border border-cyan-500/25 bg-slate-900/70 p-5 space-y-4" aria-label="ESXi network scan results">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white">Discovered ESXi Hosts</h3>
              <p className="mt-1 text-xs text-slate-400">
                {isScanning
                  ? 'Checking the active private LAN for VMware management endpoints. Larger ranges such as /16 can take a minute...'
                  : scannedNetworks.length
                    ? `Scanned ${scannedHostsCount} addresses on ${scannedNetworks.join(', ')}.`
                    : 'Scan your active LAN to find VMware ESXi hosts.'}
              </p>
            </div>
            <button type="button" onClick={() => setScanPanelOpen(false)} className="text-xs text-slate-400 hover:text-white">Close</button>
          </div>

          {isScanning ? (
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
              <Radar className="h-4 w-4 animate-pulse text-cyan-400" /> Checking TCP 443 across the detected LAN, then validating VMware SOAP endpoints...
            </div>
          ) : discoveredHosts.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">
              No ESXi hosts responded on the detected LAN. Check that management access on port 443 is reachable.
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {discoveredHosts.map(host => {
                  const isSelected = selectedDiscoveredHosts.includes(host.ipAddress);
                  return (
                    <label key={host.ipAddress} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={host.alreadyRegistered || isConnectingDiscovered}
                        onChange={event => setSelectedDiscoveredHosts(current => event.target.checked
                          ? [...current, host.ipAddress]
                          : current.filter(ip => ip !== host.ipAddress))}
                        className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-cyan-500"
                      />
                      <Server className="h-4 w-4 shrink-0 text-cyan-300" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-white">{host.product}</span>
                        <span className="font-mono text-xs text-slate-400">{host.ipAddress}:443</span>
                      </span>
                      {host.alreadyRegistered ? (
                        <span className="text-[11px] text-emerald-300">Already added{host.connectionName ? ` · ${host.connectionName}` : ''}</span>
                      ) : (
                        <span className="text-[11px] text-cyan-300">Found</span>
                      )}
                    </label>
                  );
                })}
              </div>

              {discoveredHosts.some(host => !host.alreadyRegistered) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
                  <label className="block">
                    <span className="mb-1 block text-xs text-slate-400">ESXi username</span>
                    <input value={scanUsername} onChange={event => setScanUsername(event.target.value)} autoComplete="username" className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-slate-400">ESXi password</span>
                    <input type="password" value={scanPassword} onChange={event => setScanPassword(event.target.value)} autoComplete="current-password" className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500" />
                  </label>
                  <button
                    type="button"
                    disabled={isConnectingDiscovered || !scanUsername.trim() || !scanPassword || selectedDiscoveredHosts.length === 0}
                    onClick={handleConnectDiscovered}
                    className="flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isConnectingDiscovered ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                    {isConnectingDiscovered ? 'Connecting...' : `Add ${selectedDiscoveredHosts.length} Selected`}
                  </button>
                </div>
              )}
              <p className="text-[11px] text-slate-500">Credentials are sent only to test and register selected ESXi hosts, then stored encrypted. Self-signed ESXi certificates are accepted.</p>
            </>
          )}
        </section>
      )}

      {hosts.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-2xl">
          <Server className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No ESXi Hypervisors Connected</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Connect an ESXi host via the Infrastructure inventory to start monitoring hypervisor hardware and VMs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Host Nodes List Column */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Hypervisor Nodes</h3>
            {hosts.map(host => {
              const isSelected = selectedHost?.id === host.id;
              return (
                <div
                  key={host.id}
                  id={`esxi-card-${host.id}`}
                  onClick={() => setSelectedHostId(host.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-500 shadow-lg shadow-cyan-500/10'
                      : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-800 text-cyan-400 border border-slate-700/60">
                        <Server className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{host.hostname || 'ESXi Hypervisor'}</h4>
                        <p className="text-xs text-slate-400 font-mono mt-0.5">{host.ipAddress}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      {host.powerState || 'RUNNING'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800/80 text-[11px]">
                    <div>
                      <p className="text-slate-500">CPU</p>
                      <p className="font-mono font-semibold text-white mt-0.5">{(host.cpuUsagePct || 0).toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-slate-500">RAM</p>
                      <p className="font-mono font-semibold text-white mt-0.5">{(host.memoryUsagePct || 0).toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Uptime</p>
                      <p className="font-mono font-semibold text-slate-300 mt-0.5">{formatUptime(host.uptimeSeconds || 0)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Host Deep Dive Details */}
          {selectedHost && (
            <div className="lg:col-span-2 space-y-6">
              {/* Hardware Overview Card */}
              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-white">{selectedHost.hostname || 'Hypervisor'} Specifications</h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedHost.cpuModel || 'x86_64 Architecture'}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-cyan-400 font-mono text-xs font-semibold">
                      {selectedHost.version} {selectedHost.build ? `(Build ${selectedHost.build})` : ''}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">CPU Sockets / Cores</p>
                    <p className="text-base font-bold text-white mt-0.5">{selectedHost.cpuCores} Core(s)</p>
                    <p className="text-[11px] text-cyan-400 font-mono">{selectedHost.cpuMhzTotal ? `${selectedHost.cpuMhzTotal} MHz Total` : 'Standard Clock'}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Physical Memory</p>
                    <p className="text-base font-bold text-white mt-0.5">{formatBytes(selectedHost.memoryBytesTotal || 0)}</p>
                    <p className="text-[11px] text-emerald-400 font-mono">{formatBytes((selectedHost.memoryBytesTotal || 0) * ((selectedHost.memoryUsagePct || 0) / 100))} Used</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Power State</p>
                    <p className="text-base font-bold text-emerald-400 mt-0.5">{selectedHost.powerState || 'RUNNING'}</p>
                    <p className="text-[11px] text-slate-400 font-mono">ACPI Standard</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Host Uptime</p>
                    <p className="text-base font-bold text-white mt-0.5">{formatUptime(selectedHost.uptimeSeconds || 0)}</p>
                    <p className="text-[11px] text-slate-400 font-mono">Continuous</p>
                  </div>
                </div>
              </div>

              {/* Datastores Table */}
              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-cyan-400" />
                    <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Mounted Datastores</h3>
                  </div>
                  <span className="text-xs font-mono text-slate-500">{selectedHost.datastores?.length || 0} Stores</span>
                </div>

                <div className="space-y-3">
                  {selectedHost.datastores?.map(ds => {
                    const capacity = ds.capacityBytes || 1;
                    const free = ds.freeBytes || 0;
                    const used = Math.max(0, capacity - free);
                    const usedPct = ds.usagePct || Math.round((used / capacity) * 100);
                    return (
                      <div key={ds.id} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white">{ds.name}</span>
                            <span className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 text-slate-400 rounded">
                              {ds.type}
                            </span>
                          </div>
                          <span className="font-mono text-slate-300">
                            {formatBytes(free)} Free of {formatBytes(capacity)}
                          </span>
                        </div>

                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${usedPct > 85 ? 'bg-rose-500' : (usedPct > 70 ? 'bg-amber-500' : 'bg-cyan-500')}`}
                            style={{ width: `${Math.min(100, Math.max(0, usedPct))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Virtual Networks & vSwitches */}
              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
                <div className="flex items-center gap-2">
                  <Network className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Virtual Switches & Port Groups</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedHost.networks?.map(net => (
                    <div key={net.id} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-white">{net.name}</h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-800 text-cyan-400 rounded">
                          {net.status || 'ACTIVE'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-mono">Type: {net.type}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
