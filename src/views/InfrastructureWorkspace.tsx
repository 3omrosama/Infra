import React from 'react';
import { Boxes, Cable, Server } from 'lucide-react';
import { InfrastructureConnection, ESXiHost, CasaOSServer, CasaOSApp } from '../types/index';
import { useAuth } from '../context/AuthContext';
import { InfrastructureView } from './InfrastructureView';
import { ESXiView } from './ESXiView';
import { CasaOSView } from './CasaOSView';

export type InfrastructureSection = 'connections' | 'esxi' | 'casaos';

interface InfrastructureWorkspaceProps {
  connections: InfrastructureConnection[];
  hosts: ESXiHost[];
  casaosServers: CasaOSServer[];
  casaosApps: CasaOSApp[];
  section: InfrastructureSection;
  onSectionChange: (section: InfrastructureSection) => void;
  onRefresh: () => void;
  onOpenAddModal: () => void;
  onNavigateToVMs: () => void;
  canManage: boolean;
}

export const InfrastructureWorkspace: React.FC<InfrastructureWorkspaceProps> = ({
  connections,
  hosts,
  casaosServers,
  casaosApps,
  section,
  onSectionChange,
  onRefresh,
  onOpenAddModal,
  onNavigateToVMs,
  canManage
}) => {
  const { hasPermission } = useAuth();
  const tabs = [
    { id: 'connections' as const, label: 'Connections', icon: Cable, visible: true },
    { id: 'esxi' as const, label: 'ESXi Hosts', icon: Server, visible: hasPermission('esxi.view') },
    { id: 'casaos' as const, label: 'CasaOS / ZimaOS', icon: Boxes, visible: hasPermission('casaos.view') }
  ].filter(tab => tab.visible);
  const activeSection = tabs.some(tab => tab.id === section) ? section : 'connections';

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Infrastructure</h1>
        <p className="mt-1 text-sm text-slate-400">Manage infrastructure connections, ESXi hosts, and CasaOS / ZimaOS systems.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-slate-800" role="tablist" aria-label="Infrastructure sections">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              id={`infra-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSectionChange(tab.id)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                isActive
                  ? 'border-cyan-400 text-cyan-300'
                  : 'border-transparent text-slate-400 hover:border-slate-600 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-labelledby={`infra-tab-${activeSection}`}>
        {activeSection === 'connections' && (
          <InfrastructureView
            connections={connections}
            onRefresh={onRefresh}
            onOpenAddModal={onOpenAddModal}
            canManage={canManage}
          />
        )}
        {activeSection === 'esxi' && (
          <ESXiView hosts={hosts} onRefresh={onRefresh} onNavigateToVMs={onNavigateToVMs} canManage={canManage} />
        )}
        {activeSection === 'casaos' && (
          <CasaOSView
            servers={casaosServers}
            connections={connections}
            apps={casaosApps}
            onRefresh={onRefresh}
            canManage={hasPermission('casaos.manage')}
          />
        )}
      </div>
    </div>
  );
};
