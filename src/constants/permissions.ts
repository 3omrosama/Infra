type PermissionItem = [string, string];
type PermissionGroup = { label: string; items: PermissionItem[] };

export const permissionGroups: PermissionGroup[] = [
  { label: 'Dashboard & Monitoring', items: [['dashboard.view', 'Dashboard'], ['monitoring.view', 'Live telemetry']] },
  { label: 'Infrastructure', items: [['infrastructure.view', 'Infrastructure connections'], ['infrastructure.manage', 'Add and edit connections'], ['esxi.view', 'ESXi hosts'], ['vms.view', 'Virtual machines'], ['vms.manage', 'Control VM power'], ['casaos.view', 'CasaOS'], ['casaos.manage', 'Manage CasaOS apps'], ['docker.view', 'Docker'], ['docker.manage', 'Manage containers'], ['servers.view', 'Physical servers'], ['storage.view', 'Storage'], ['network.view', 'Networks & VLANs']] },
  { label: 'Operations', items: [['alerts.view', 'Alerts'], ['alerts.manage', 'Acknowledge and resolve alerts'], ['alerts.configure', 'Manage alert rules'], ['logs.view', 'System logs'], ['tasks.view', 'Audit trail']] },
  { label: 'Administration', items: [['users.view', 'View users'], ['users.manage', 'Create and edit users'], ['settings.view', 'View settings'], ['settings.manage', 'Change settings']] }
] ;

export const allPermissions: string[] = permissionGroups.flatMap(group => group.items.map(item => item[0]));
export const defaultPermissionsByRole: Record<string, string[]> = {
  SUPERADMIN: [...allPermissions],
  ADMIN: [...allPermissions],
  EDITOR: ['dashboard.view', 'monitoring.view', 'infrastructure.view', 'infrastructure.manage', 'esxi.view', 'vms.view', 'vms.manage', 'casaos.view', 'casaos.manage', 'docker.view', 'docker.manage', 'servers.view', 'storage.view', 'network.view', 'alerts.view', 'alerts.manage', 'logs.view', 'tasks.view'],
  OPERATOR: ['dashboard.view', 'monitoring.view', 'infrastructure.view', 'esxi.view', 'vms.view', 'vms.manage', 'casaos.view', 'casaos.manage', 'docker.view', 'docker.manage', 'servers.view', 'storage.view', 'network.view', 'alerts.view', 'alerts.manage', 'logs.view'],
  VIEWER: allPermissions.filter(key => key.endsWith('.view'))
};
