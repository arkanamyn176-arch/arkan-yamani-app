export type Language = 'ar' | 'en';

export type AccentTheme = 'crimson' | 'amber' | 'emerald' | 'steel' | 'titanium';

export type ViewId =
  | 'dashboard'
  | 'engine'
  | 'permissions'
  | 'modules'
  | 'explorer'
  | 'apps'
  | 'monitor'
  | 'boot'
  | 'tweaks'
  | 'backup'
  | 'terminal'
  | 'logs'
  | 'recovery'
  | 'ai'
  | 'architecture';

export type RootBackendId = 'magisk' | 'kernelsu' | 'kernelsu_next' | 'none';

export type SELinuxMode = 'Enforcing' | 'Permissive';

export interface CapabilityItem {
  id: string;
  labelAr: string;
  labelEn: string;
  supported: boolean;
  detailAr: string;
  detailEn: string;
}

export interface RootBackendProfile {
  id: RootBackendId;
  name: string;
  version: string;
  daemonName: string;
  suPath: string;
  apiLevel: string;
  moduleDir: string;
  capabilities: CapabilityItem[];
}

export interface DeviceInfo {
  model: string;
  codename: string;
  manufacturer: string;
  androidVersion: string;
  sdkLevel: number;
  securityPatch: string;
  kernel: string;
  arch: string;
  selinux: SELinuxMode;
  bootloaderUnlocked: boolean;
  uptimeSeconds: number;
  ramTotalMb: number;
  storageTotalGb: number;
  storageUsedGb: number;
}

export type PermissionPolicy = 'grant' | 'deny' | 'prompt';

export interface RootAppPermission {
  packageName: string;
  appName: string;
  uid: number;
  policy: PermissionPolicy;
  mountNamespace: 'isolated' | 'inherited' | 'global';
  loggingEnabled: boolean;
  notifyOnAccess: boolean;
  lastGrantedAt: string | null;
  grantCount: number;
  category: 'system' | 'network' | 'developer' | 'utility' | 'automation';
}

export interface RootModule {
  id: string;
  name: string;
  version: string;
  latestVersion: string;
  author: string;
  descriptionAr: string;
  descriptionEn: string;
  enabled: boolean;
  sizeKb: number;
  supportedBackends: RootBackendId[];
  usesZygisk: boolean;
  modifiedPaths: string[];
  systemProps: Record<string, string>;
  installedAt: string;
}

export interface ModuleConflict {
  id: string;
  severity: 'high' | 'medium';
  type: 'path' | 'prop' | 'backend' | 'zygisk';
  target: string;
  moduleIds: string[];
  messageAr: string;
  messageEn: string;
}

export interface FSNode {
  path: string;
  name: string;
  type: 'dir' | 'file' | 'symlink';
  permissions: string; // e.g. '0755'
  owner: string;       // e.g. 'root'
  group: string;       // e.g. 'root'
  sizeBytes: number;
  modifiedAt: string;
  readOnly?: boolean;
  critical?: boolean;
  content?: string;
}

export interface ManagedApp {
  packageName: string;
  name: string;
  uid: number;
  version: string;
  isSystem: boolean;
  enabled: boolean;
  running: boolean;
  frozen: boolean;
  memoryMb: number;
  cacheMb: number;
  cpuPercent: number;
  services: string[];
  permissionsCount: number;
}

export interface BootServiceItem {
  id: string;
  name: string;
  stage: 'post-fs-data' | 'late_start' | 'boot-completed';
  path: string;
  priority: number;
  enabled: boolean;
  descriptionAr: string;
  descriptionEn: string;
  scriptContent: string;
  lastStatus: 'ok' | 'warning' | 'skipped';
  lastDurationMs: number;
}

export type TweakCategory = 'cpu' | 'memory' | 'graphics' | 'network' | 'battery';
export type RiskLevel = 'low' | 'medium' | 'high';

export interface SystemTweak {
  id: string;
  category: TweakCategory;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  impactAr: string;
  impactEn: string;
  target: string;
  defaultValue: string;
  recommendedValue: string;
  currentValue: string;
  options: string[];
  risk: RiskLevel;
  applied: boolean;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'AUDIT';
  source: 'kernel' | 'su' | 'daemon' | 'modules' | 'system' | 'arkan';
  message: string;
  detail?: string;
}

export interface TelemetryPoint {
  time: string;
  cpu: number;
  ram: number;
  temp: number;
}

export interface ArkanSnapshotData {
  activeBackend: RootBackendId;
  selinux: SELinuxMode;
  permissions: RootAppPermission[];
  modules: RootModule[];
  tweaks: SystemTweak[];
  bootServices: BootServiceItem[];
}

export interface BackupSnapshot {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  autoCreated: boolean;
  sizeKb: number;
  checksum: string;
  data: ArkanSnapshotData;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  error?: boolean;
}

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  risk: RiskLevel;
  requireBackupOption?: boolean;
  onConfirm: (createBackup: boolean) => void;
}
