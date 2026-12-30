import type { ModuleConflict, RootBackendId, RootModule } from '../types/arkan';

/**
 * Deterministic module conflict detection engine.
 * Scans enabled modules for overlapping VFS paths, conflicting system properties,
 * root backend incompatibilities, and duplicate Zygisk/hook injections.
 */
export function detectModuleConflicts(
  modules: RootModule[],
  activeBackend: RootBackendId
): ModuleConflict[] {
  const conflicts: ModuleConflict[] = [];
  const enabled = modules.filter((m) => m.enabled);

  // 1. Overlapping filesystem paths
  const pathOwners = new Map<string, RootModule[]>();
  for (const mod of enabled) {
    for (const p of mod.modifiedPaths) {
      const normalized = p.trim();
      const list = pathOwners.get(normalized) ?? [];
      list.push(mod);
      pathOwners.set(normalized, list);
    }
  }
  for (const [targetPath, owners] of pathOwners.entries()) {
    if (owners.length > 1) {
      const names = owners.map((o) => o.name).join(' + ');
      conflicts.push({
        id: `path:${targetPath}`,
        severity: 'high',
        type: 'path',
        target: targetPath,
        moduleIds: owners.map((o) => o.id),
        messageAr: `تعارض مسار نظام: الوحدات (${names}) تعدّل نفس المسار ${targetPath}.`,
        messageEn: `Path collision: modules (${names}) both overlay ${targetPath}.`,
      });
    }
  }

  // 2. Conflicting system properties with different values
  const propOwners = new Map<string, Array<{ mod: RootModule; value: string }>>();
  for (const mod of enabled) {
    for (const [key, value] of Object.entries(mod.systemProps)) {
      const list = propOwners.get(key) ?? [];
      list.push({ mod, value });
      propOwners.set(key, list);
    }
  }
  for (const [propKey, entries] of propOwners.entries()) {
    if (entries.length > 1) {
      const uniqueValues = new Set(entries.map((e) => e.value));
      if (uniqueValues.size > 1) {
        const detail = entries.map((e) => `${e.mod.name}=${e.value}`).join(' | ');
        conflicts.push({
          id: `prop:${propKey}`,
          severity: 'medium',
          type: 'prop',
          target: propKey,
          moduleIds: entries.map((e) => e.mod.id),
          messageAr: `تضارب خاصية نظام ${propKey}: قيم مختلفة (${detail}).`,
          messageEn: `Property conflict on ${propKey}: diverging values (${detail}).`,
        });
      }
    }
  }

  // 3. Backend compatibility check
  if (activeBackend !== 'none') {
    for (const mod of enabled) {
      if (!mod.supportedBackends.includes(activeBackend)) {
        conflicts.push({
          id: `backend:${mod.id}:${activeBackend}`,
          severity: 'high',
          type: 'backend',
          target: activeBackend,
          moduleIds: [mod.id],
          messageAr: `الوحدة ${mod.name} غير متوافقة مع محرك الروت النشط (${activeBackend}).`,
          messageEn: `Module ${mod.name} is not declared compatible with active backend (${activeBackend}).`,
        });
      }
    }
  }

  // 4. Multiple Zygisk-dependent modules on KernelSU without native Zygisk check
  const zygiskMods = enabled.filter((m) => m.usesZygisk);
  if (activeBackend === 'kernelsu' && zygiskMods.length > 0) {
    const hasZygiskProvider = enabled.some(
      (m) => m.id === 'zygisk_next' || m.id === 'rezygisk'
    );
    if (!hasZygiskProvider) {
      conflicts.push({
        id: 'zygisk:missing-provider',
        severity: 'medium',
        type: 'zygisk',
        target: 'Zygisk Runtime',
        moduleIds: zygiskMods.map((m) => m.id),
        messageAr: `تعتمد ${zygiskMods.length} وحدات على Zygisk لكن لا توجد وحدة Zygisk Next مفعّلة مع KernelSU.`,
        messageEn: `${zygiskMods.length} enabled module(s) require Zygisk, but no Zygisk Next provider is active on KernelSU.`,
      });
    }
  }

  return conflicts;
}

export function formatOctalToRwx(octal: string): string {
  const clean = octal.replace(/^0+/, '').padStart(3, '0').slice(-3);
  const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
  return clean
    .split('')
    .map((d) => map[Number(d)] ?? '---')
    .join('');
}

export function computeSimpleChecksum(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0').toUpperCase();
}
