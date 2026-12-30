import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AccentTheme,
  BackupSnapshot,
  BootServiceItem,
  ChatMessage,
  DeviceInfo,
  FSNode,
  Language,
  LogEntry,
  ManagedApp,
  PermissionPolicy,
  RootAppPermission,
  RootBackendId,
  RootModule,
  SELinuxMode,
  SystemTweak,
  TelemetryPoint,
} from '../types/arkan';
import {
  createInitialBackups,
  INITIAL_APPS,
  INITIAL_BOOT_SERVICES,
  INITIAL_DEVICE_INFO,
  INITIAL_FS_NODES,
  INITIAL_LOGS,
  INITIAL_MODULES,
  INITIAL_PERMISSIONS,
  INITIAL_TWEAKS,
  ROOT_BACKENDS,
} from '../data/seedData';
import { computeSimpleChecksum, detectModuleConflicts } from '../utils/conflictEngine';

const STORAGE_KEY = 'arkan_root_state_v1';

interface PersistedState {
  language: Language;
  accent: AccentTheme;
  activeBackend: RootBackendId;
  selinux: SELinuxMode;
  permissions: RootAppPermission[];
  modules: RootModule[];
  fsNodes: FSNode[];
  apps: ManagedApp[];
  bootServices: BootServiceItem[];
  tweaks: SystemTweak[];
  logs: LogEntry[];
  backups: BackupSnapshot[];
  chatMessages: ChatMessage[];
}

function nowFormatted(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function shortTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.permissions && parsed.modules && parsed.tweaks && parsed.fsNodes) {
        return {
          language: parsed.language === 'en' ? 'en' : 'ar',
          accent: parsed.accent ?? 'crimson',
          activeBackend: parsed.activeBackend ?? 'magisk',
          selinux: parsed.selinux ?? 'Enforcing',
          permissions: parsed.permissions,
          modules: parsed.modules,
          fsNodes: parsed.fsNodes,
          apps: parsed.apps ?? INITIAL_APPS,
          bootServices: parsed.bootServices ?? INITIAL_BOOT_SERVICES,
          tweaks: parsed.tweaks,
          logs: parsed.logs ?? INITIAL_LOGS,
          backups: parsed.backups ?? createInitialBackups(),
          chatMessages: parsed.chatMessages ?? [],
        };
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or corrupted
  }
  return {
    language: 'ar',
    accent: 'crimson',
    activeBackend: 'magisk',
    selinux: 'Enforcing',
    permissions: INITIAL_PERMISSIONS,
    modules: INITIAL_MODULES,
    fsNodes: INITIAL_FS_NODES,
    apps: INITIAL_APPS,
    bootServices: INITIAL_BOOT_SERVICES,
    tweaks: INITIAL_TWEAKS,
    logs: INITIAL_LOGS,
    backups: createInitialBackups(),
    chatMessages: [],
  };
}

function generateInitialTelemetry(): TelemetryPoint[] {
  const points: TelemetryPoint[] = [];
  const now = Date.now();
  for (let i = 19; i >= 0; i--) {
    const d = new Date(now - i * 2500);
    const pad = (n: number) => String(n).padStart(2, '0');
    points.push({
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
      cpu: Math.round(18 + Math.sin(i * 0.6) * 10 + (i % 3) * 4),
      ram: Math.round(44 + Math.cos(i * 0.35) * 4),
      temp: Number((35.8 + Math.sin(i * 0.4) * 1.4).toFixed(1)),
    });
  }
  return points;
}

export function useArkanStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>(generateInitialTelemetry);
  const [coreLoads, setCoreLoads] = useState<number[]>([32, 24, 18, 16, 41, 29, 22, 14]);
  const [toast, setToast] = useState<{ id: number; message: string; tone: 'ok' | 'warn' | 'err' } | null>(null);

  const showToast = useCallback((message: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Sync HTML dir/lang/accent attributes
  useEffect(() => {
    document.documentElement.lang = state.language;
    document.documentElement.dir = state.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('data-accent', state.accent);
  }, [state.language, state.accent]);

  // Persist to localStorage (local database)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Live hardware telemetry simulation ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      const perfBoost =
        state.tweaks.find((t) => t.id === 'cpu_governor')?.currentValue === 'performance' ? 14 : 0;
      const nextCpu = Math.min(94, Math.max(8, Math.round(16 + perfBoost + Math.random() * 24)));
      const nextRam = Math.min(88, Math.max(36, Math.round(45 + Math.random() * 8)));
      const nextTemp = Number((35.2 + (perfBoost > 0 ? 4.8 : 0) + Math.random() * 2.8).toFixed(1));
      setTelemetry((prev) => [
        ...prev.slice(-23),
        { time: shortTime(), cpu: nextCpu, ram: nextRam, temp: nextTemp },
      ]);
      setCoreLoads((prev) =>
        prev.map((load, idx) => {
          const base = idx < 2 ? nextCpu + 12 : idx < 5 ? nextCpu : nextCpu - 8;
          return Math.min(98, Math.max(4, Math.round(base * 0.7 + load * 0.3 + (Math.random() - 0.5) * 14)));
        })
      );
    }, 2500);
    return () => window.clearInterval(timer);
  }, [state.tweaks]);

  const appendLog = useCallback(
    (level: LogEntry['level'], source: LogEntry['source'], message: string, detail?: string) => {
      const entry: LogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowFormatted(),
        level,
        source,
        message,
        detail,
      };
      setState((prev) => ({
        ...prev,
        logs: [entry, ...prev.logs].slice(0, 250),
      }));
    },
    []
  );

  const createSnapshotInternal = (prev: PersistedState, name: string, note: string, autoCreated: boolean): BackupSnapshot => {
    const data = {
      activeBackend: prev.activeBackend,
      selinux: prev.selinux,
      permissions: prev.permissions,
      modules: prev.modules,
      tweaks: prev.tweaks,
      bootServices: prev.bootServices,
    };
    const serialized = JSON.stringify(data);
    return {
      id: `snap-${Date.now()}`,
      name,
      note,
      createdAt: new Date().toISOString(),
      autoCreated,
      sizeKb: Math.max(12, Math.round(serialized.length / 1024)),
      checksum: computeSimpleChecksum(serialized),
      data,
    };
  };

  const deviceInfo: DeviceInfo = useMemo(
    () => ({
      ...INITIAL_DEVICE_INFO,
      selinux: state.selinux,
    }),
    [state.selinux]
  );

  const activeProfile = ROOT_BACKENDS[state.activeBackend];

  const conflicts = useMemo(
    () => detectModuleConflicts(state.modules, state.activeBackend),
    [state.modules, state.activeBackend]
  );

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setAccent = useCallback((accent: AccentTheme) => {
    setState((prev) => ({ ...prev, accent }));
  }, []);

  const switchBackend = useCallback(
    (backendId: RootBackendId, autoBackup = true) => {
      setState((prev) => {
        const backups = autoBackup
          ? [createSnapshotInternal(prev, `Pre-Switch (${backendId})`, `Auto backup before switching from ${prev.activeBackend}`, true), ...prev.backups].slice(0, 20)
          : prev.backups;
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: 'AUDIT',
          source: 'daemon',
          message: `Switched active root engine adapter to ${ROOT_BACKENDS[backendId].name} (${ROOT_BACKENDS[backendId].version})`,
          detail: autoBackup ? 'Auto backup created prior to switch' : undefined,
        };
        return { ...prev, activeBackend: backendId, backups, logs: [entry, ...prev.logs].slice(0, 250) };
      });
      showToast(
        state.language === 'ar'
          ? `تم التحويل إلى محرك ${ROOT_BACKENDS[backendId].name}`
          : `Switched engine to ${ROOT_BACKENDS[backendId].name}`
      );
    },
    [showToast, state.language]
  );

  const setSELinuxMode = useCallback(
    (mode: SELinuxMode, autoBackup = true) => {
      setState((prev) => {
        const backups = autoBackup
          ? [createSnapshotInternal(prev, `Pre-SELinux (${mode})`, 'Auto backup before SELinux change', true), ...prev.backups].slice(0, 20)
          : prev.backups;
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: mode === 'Permissive' ? 'WARN' : 'AUDIT',
          source: 'kernel',
          message: `SELinux policy mode changed to ${mode}`,
          detail: mode === 'Permissive' ? 'Reduced enforcement posture' : 'Full mandatory access control restored',
        };
        return { ...prev, selinux: mode, backups, logs: [entry, ...prev.logs].slice(0, 250) };
      });
      showToast(
        state.language === 'ar' ? `تم ضبط SELinux على ${mode}` : `SELinux mode set to ${mode}`,
        mode === 'Permissive' ? 'warn' : 'ok'
      );
    },
    [showToast, state.language]
  );

  const updatePermissionPolicy = useCallback(
    (packageName: string, policy: PermissionPolicy) => {
      setState((prev) => {
        const target = prev.permissions.find((p) => p.packageName === packageName);
        const permissions = prev.permissions.map((p) =>
          p.packageName === packageName
            ? {
                ...p,
                policy,
                lastGrantedAt: policy === 'grant' ? new Date().toISOString() : p.lastGrantedAt,
                grantCount: policy === 'grant' ? p.grantCount + 1 : p.grantCount,
              }
            : p
        );
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: policy === 'deny' ? 'WARN' : 'AUDIT',
          source: 'su',
          message: `Root policy for ${target?.appName ?? packageName} set to ${policy.toUpperCase()}`,
          detail: `Package: ${packageName}`,
        };
        return { ...prev, permissions, logs: [entry, ...prev.logs].slice(0, 250) };
      });
    },
    []
  );

  const updatePermissionMeta = useCallback(
    (packageName: string, patch: Partial<Pick<RootAppPermission, 'mountNamespace' | 'loggingEnabled' | 'notifyOnAccess'>>) => {
      setState((prev) => ({
        ...prev,
        permissions: prev.permissions.map((p) =>
          p.packageName === packageName ? { ...p, ...patch } : p
        ),
      }));
    },
    []
  );

  const toggleModule = useCallback(
    (moduleId: string) => {
      setState((prev) => {
        const target = prev.modules.find((m) => m.id === moduleId);
        if (!target) return prev;
        const nextEnabled = !target.enabled;
        const modules = prev.modules.map((m) =>
          m.id === moduleId ? { ...m, enabled: nextEnabled } : m
        );
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: 'AUDIT',
          source: 'modules',
          message: `Module ${target.name} ${nextEnabled ? 'enabled' : 'disabled'}`,
          detail: `Version ${target.version}`,
        };
        return { ...prev, modules, logs: [entry, ...prev.logs].slice(0, 250) };
      });
    },
    []
  );

  const updateModuleVersion = useCallback(
    (moduleId: string) => {
      setState((prev) => {
        const target = prev.modules.find((m) => m.id === moduleId);
        if (!target) return prev;
        const modules = prev.modules.map((m) =>
          m.id === moduleId ? { ...m, version: m.latestVersion } : m
        );
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: 'INFO',
          source: 'modules',
          message: `Updated module ${target.name} to v${target.latestVersion}`,
        };
        return { ...prev, modules, logs: [entry, ...prev.logs].slice(0, 250) };
      });
      showToast(state.language === 'ar' ? 'تم تحديث الوحدة بنجاح' : 'Module updated successfully');
    },
    [showToast, state.language]
  );

  const installModule = useCallback(
    (mod: Omit<RootModule, 'installedAt' | 'latestVersion'>) => {
      const full: RootModule = {
        ...mod,
        latestVersion: mod.version,
        installedAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        modules: [full, ...prev.modules],
        logs: [
          {
            id: `log-${Date.now()}`,
            timestamp: nowFormatted(),
            level: 'AUDIT' as const,
            source: 'modules' as const,
            message: `Installed module ${mod.name} v${mod.version}`,
            detail: `Paths: ${mod.modifiedPaths.join(', ') || 'none'}`,
          },
          ...prev.logs,
        ].slice(0, 250),
      }));
      showToast(state.language === 'ar' ? `تم تثبيت الوحدة ${mod.name}` : `Installed ${mod.name}`);
    },
    [showToast, state.language]
  );

  const removeModule = useCallback(
    (moduleId: string, autoBackup = true) => {
      setState((prev) => {
        const target = prev.modules.find((m) => m.id === moduleId);
        const backups = autoBackup
          ? [createSnapshotInternal(prev, `Pre-Remove ${target?.name ?? moduleId}`, 'Auto backup before removing module', true), ...prev.backups].slice(0, 20)
          : prev.backups;
        return {
          ...prev,
          backups,
          modules: prev.modules.filter((m) => m.id !== moduleId),
          logs: [
            {
              id: `log-${Date.now()}`,
              timestamp: nowFormatted(),
              level: 'WARN' as const,
              source: 'modules' as const,
              message: `Removed module ${target?.name ?? moduleId}`,
            },
            ...prev.logs,
          ].slice(0, 250),
        };
      });
      showToast(state.language === 'ar' ? 'تمت إزالة الوحدة' : 'Module removed', 'warn');
    },
    [showToast, state.language]
  );

  const updateFSNode = useCallback(
    (path: string, patch: Partial<Pick<FSNode, 'permissions' | 'owner' | 'group' | 'content'>>) => {
      setState((prev) => {
        const fsNodes = prev.fsNodes.map((n) =>
          n.path === path
            ? {
                ...n,
                ...patch,
                sizeBytes: patch.content !== undefined ? patch.content.length : n.sizeBytes,
                modifiedAt: nowFormatted().slice(0, 16),
              }
            : n
        );
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: 'AUDIT',
          source: 'system',
          message: `Modified FS node ${path}`,
          detail: Object.keys(patch).join(', '),
        };
        return { ...prev, fsNodes, logs: [entry, ...prev.logs].slice(0, 250) };
      });
      showToast(state.language === 'ar' ? `تم حفظ التغييرات في ${path}` : `Saved changes to ${path}`);
    },
    [showToast, state.language]
  );

  const updateAppState = useCallback(
    (packageName: string, action: 'stop' | 'freeze' | 'unfreeze' | 'clear_cache' | 'toggle_enable') => {
      setState((prev) => {
        const target = prev.apps.find((a) => a.packageName === packageName);
        if (!target) return prev;
        const apps = prev.apps.map((a) => {
          if (a.packageName !== packageName) return a;
          if (action === 'stop') return { ...a, running: false, cpuPercent: 0, memoryMb: 0 };
          if (action === 'freeze') return { ...a, frozen: true, running: false, cpuPercent: 0, memoryMb: 0 };
          if (action === 'unfreeze') return { ...a, frozen: false };
          if (action === 'clear_cache') return { ...a, cacheMb: 0 };
          return { ...a, enabled: !a.enabled, running: !a.enabled ? a.running : false };
        });
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: 'AUDIT',
          source: 'system',
          message: `App action [${action}] on ${target.packageName}`,
        };
        return { ...prev, apps, logs: [entry, ...prev.logs].slice(0, 250) };
      });
    },
    []
  );

  const toggleBootService = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.bootServices.find((b) => b.id === id);
      if (!target) return prev;
      const bootServices = prev.bootServices.map((b) =>
        b.id === id
          ? { ...b, enabled: !b.enabled, lastStatus: !b.enabled ? 'ok' as const : 'skipped' as const }
          : b
      );
      return {
        ...prev,
        bootServices,
        logs: [
          {
            id: `log-${Date.now()}`,
            timestamp: nowFormatted(),
            level: 'AUDIT' as const,
            source: 'daemon' as const,
            message: `Boot script ${target.name} ${!target.enabled ? 'enabled' : 'disabled'}`,
          },
          ...prev.logs,
        ].slice(0, 250),
      };
    });
  }, []);

  const addBootService = useCallback((service: Omit<BootServiceItem, 'id' | 'lastStatus' | 'lastDurationMs'>) => {
    setState((prev) => ({
      ...prev,
      bootServices: [
        ...prev.bootServices,
        {
          ...service,
          id: `boot-${Date.now()}`,
          lastStatus: service.enabled ? 'ok' : 'skipped',
          lastDurationMs: 0,
        },
      ],
    }));
    showToast(state.language === 'ar' ? 'تمت إضافة مهمة بدء التشغيل' : 'Boot script added');
  }, [showToast, state.language]);

  const applyTweak = useCallback(
    (tweakId: string, newValue: string, autoBackup = true) => {
      setState((prev) => {
        const target = prev.tweaks.find((t) => t.id === tweakId);
        if (!target) return prev;
        const backups = autoBackup
          ? [createSnapshotInternal(prev, `Pre-Tweak: ${target.id}`, `${target.currentValue} -> ${newValue}`, true), ...prev.backups].slice(0, 20)
          : prev.backups;
        const tweaks = prev.tweaks.map((t) =>
          t.id === tweakId
            ? { ...t, currentValue: newValue, applied: newValue !== t.defaultValue }
            : t
        );
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: target.risk === 'high' ? 'WARN' : 'AUDIT',
          source: 'kernel',
          message: `Tweak ${target.target}: ${target.currentValue} -> ${newValue}`,
          detail: autoBackup ? 'Auto backup saved for rollback' : undefined,
        };
        return { ...prev, backups, tweaks, logs: [entry, ...prev.logs].slice(0, 250) };
      });
      showToast(state.language === 'ar' ? 'تم تطبيق التعديل وحفظ نقطة تراجع' : 'Tweak applied with rollback point');
    },
    [showToast, state.language]
  );

  const resetTweak = useCallback(
    (tweakId: string) => {
      setState((prev) => {
        const target = prev.tweaks.find((t) => t.id === tweakId);
        if (!target) return prev;
        const tweaks = prev.tweaks.map((t) =>
          t.id === tweakId ? { ...t, currentValue: t.defaultValue, applied: false } : t
        );
        return {
          ...prev,
          tweaks,
          logs: [
            {
              id: `log-${Date.now()}`,
              timestamp: nowFormatted(),
              level: 'INFO' as const,
              source: 'kernel' as const,
              message: `Reverted tweak ${target.target} back to default (${target.defaultValue})`,
            },
            ...prev.logs,
          ].slice(0, 250),
        };
      });
      showToast(state.language === 'ar' ? 'تم التراجع إلى القيمة الأصلية' : 'Reverted to default value');
    },
    [showToast, state.language]
  );

  const createBackup = useCallback(
    (name: string, note: string) => {
      setState((prev) => {
        const snap = createSnapshotInternal(prev, name, note, false);
        return {
          ...prev,
          backups: [snap, ...prev.backups].slice(0, 25),
          logs: [
            {
              id: `log-${Date.now()}`,
              timestamp: nowFormatted(),
              level: 'INFO' as const,
              source: 'arkan' as const,
              message: `Created backup snapshot "${name}" (${snap.checksum})`,
            },
            ...prev.logs,
          ].slice(0, 250),
        };
      });
      showToast(state.language === 'ar' ? 'تم إنشاء النسخة الاحتياطية' : 'Backup snapshot created');
    },
    [showToast, state.language]
  );

  const restoreBackup = useCallback(
    (snapshotId: string) => {
      setState((prev) => {
        const snap = prev.backups.find((b) => b.id === snapshotId);
        if (!snap) return prev;
        return {
          ...prev,
          activeBackend: snap.data.activeBackend,
          selinux: snap.data.selinux,
          permissions: snap.data.permissions,
          modules: snap.data.modules,
          tweaks: snap.data.tweaks,
          bootServices: snap.data.bootServices,
          logs: [
            {
              id: `log-${Date.now()}`,
              timestamp: nowFormatted(),
              level: 'AUDIT' as const,
              source: 'arkan' as const,
              message: `Restored backup snapshot "${snap.name}" (${snap.checksum})`,
            },
            ...prev.logs,
          ].slice(0, 250),
        };
      });
      showToast(state.language === 'ar' ? 'تمت استعادة النسخة الاحتياطية بنجاح' : 'Snapshot restored successfully');
    },
    [showToast, state.language]
  );

  const deleteBackup = useCallback((snapshotId: string) => {
    setState((prev) => ({
      ...prev,
      backups: prev.backups.filter((b) => b.id !== snapshotId),
    }));
  }, []);

  const importBackupSnapshot = useCallback(
    (snap: BackupSnapshot) => {
      setState((prev) => ({
        ...prev,
        backups: [snap, ...prev.backups.filter((b) => b.id !== snap.id)].slice(0, 25),
      }));
      showToast(state.language === 'ar' ? 'تم استيراد ملف النسخة الاحتياطية' : 'Backup file imported');
    },
    [showToast, state.language]
  );

  const enterSafeMode = useCallback(() => {
    setState((prev) => {
      const backups = [
        createSnapshotInternal(prev, 'Pre-Safe Mode Auto Backup', 'Captured before disabling all modules and tweaks', true),
        ...prev.backups,
      ].slice(0, 20);
      return {
        ...prev,
        backups,
        selinux: 'Enforcing',
        modules: prev.modules.map((m) => ({ ...m, enabled: false })),
        tweaks: prev.tweaks.map((t) => ({ ...t, currentValue: t.defaultValue, applied: false })),
        logs: [
          {
            id: `log-${Date.now()}`,
            timestamp: nowFormatted(),
            level: 'WARN' as const,
            source: 'arkan' as const,
            message: 'Safe Mode activated: all modules disabled, tweaks reverted, SELinux set to Enforcing',
          },
          ...prev.logs,
        ].slice(0, 250),
      };
    });
    showToast(
      state.language === 'ar'
        ? 'تم تفعيل الوضع الآمن وإيقاف الوحدات واستعادة الإعدادات الافتراضية'
        : 'Safe Mode activated — modules disabled & tweaks reverted',
      'warn'
    );
  }, [showToast, state.language]);

  const clearLogs = useCallback(() => {
    setState((prev) => ({
      ...prev,
      logs: [
        {
          id: `log-${Date.now()}`,
          timestamp: nowFormatted(),
          level: 'INFO' as const,
          source: 'arkan' as const,
          message: 'Audit log cleared by administrator',
        },
      ],
    }));
  }, []);

  const setChatMessages = useCallback((updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => {
    setState((prev) => ({
      ...prev,
      chatMessages: typeof updater === 'function' ? updater(prev.chatMessages) : updater,
    }));
  }, []);

  const buildAiDeviceContext = useCallback(() => {
    const latest = telemetry[telemetry.length - 1];
    return {
      environment: 'Interactive ARKAN ROOT Web Console (simulated ARM64 Android state + real local DB)',
      device: deviceInfo,
      activeRootBackend: {
        id: state.activeBackend,
        name: activeProfile.name,
        version: activeProfile.version,
        daemon: activeProfile.daemonName,
      },
      latestTelemetry: latest,
      enabledModules: state.modules
        .filter((m) => m.enabled)
        .map((m) => ({ id: m.id, name: m.name, version: m.version, paths: m.modifiedPaths, props: m.systemProps })),
      detectedConflicts: conflicts.map((c) => ({
        severity: c.severity,
        type: c.type,
        target: c.target,
        message: c.messageEn,
      })),
      appliedTweaks: state.tweaks
        .filter((t) => t.applied)
        .map((t) => ({ id: t.id, target: t.target, value: t.currentValue, default: t.defaultValue, risk: t.risk })),
      deniedApps: state.permissions.filter((p) => p.policy === 'deny').map((p) => p.packageName),
      recentWarningsAndErrors: state.logs
        .filter((l) => l.level === 'WARN' || l.level === 'ERROR')
        .slice(0, 8)
        .map((l) => `${l.timestamp} [${l.level}] ${l.source}: ${l.message}`),
      backupsCount: state.backups.length,
    };
  }, [activeProfile, conflicts, deviceInfo, state, telemetry]);

  return {
    state,
    deviceInfo,
    activeProfile,
    conflicts,
    telemetry,
    coreLoads,
    toast,
    setLanguage,
    setAccent,
    appendLog,
    switchBackend,
    setSELinuxMode,
    updatePermissionPolicy,
    updatePermissionMeta,
    toggleModule,
    updateModuleVersion,
    installModule,
    removeModule,
    updateFSNode,
    updateAppState,
    toggleBootService,
    addBootService,
    applyTweak,
    resetTweak,
    createBackup,
    restoreBackup,
    deleteBackup,
    importBackupSnapshot,
    enterSafeMode,
    clearLogs,
    setChatMessages,
    buildAiDeviceContext,
    showToast,
  };
}
