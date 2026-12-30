import { Copy, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  DeviceInfo,
  FSNode,
  Language,
  LogEntry,
  ManagedApp,
  RootBackendProfile,
  RootModule,
  SystemTweak,
} from '../../types/arkan';
import { formatOctalToRwx } from '../../utils/conflictEngine';
import { t } from '../../utils/i18n';

interface TerminalViewProps {
  language: Language;
  deviceInfo: DeviceInfo;
  activeProfile: RootBackendProfile;
  fsNodes: FSNode[];
  modules: RootModule[];
  apps: ManagedApp[];
  tweaks: SystemTweak[];
  logs: LogEntry[];
  onUpdateFSNode: (path: string, patch: Partial<Pick<FSNode, 'permissions' | 'owner' | 'group' | 'content'>>) => void;
  onApplyTweak: (id: string, value: string, autoBackup: boolean) => void;
  onAppendLog: (level: LogEntry['level'], source: LogEntry['source'], message: string) => void;
}

interface TermLine {
  id: string;
  kind: 'cmd' | 'out' | 'err';
  text: string;
}

const QUICK_CMDS = [
  'id',
  'uname -a',
  'getenforce',
  'magisk -v',
  'ls -la /data/adb',
  'cat /data/adb/arkan.conf',
  'df -h',
  'free -h',
  'pm list packages',
  'help',
];

export function TerminalView({
  language,
  deviceInfo,
  activeProfile,
  fsNodes,
  modules,
  apps,
  tweaks,
  logs,
  onUpdateFSNode,
  onApplyTweak,
  onAppendLog,
}: TerminalViewProps) {
  const [cwd, setCwd] = useState('/data/adb');
  const [isRoot, setIsRoot] = useState(activeProfile.id !== 'none');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [lines, setLines] = useState<TermLine[]>([
    {
      id: 'welcome-1',
      kind: 'out',
      text: `ARKAN ROOT Shell — Interactive Sandbox (${deviceInfo.model} / ${deviceInfo.arch})`,
    },
    {
      id: 'welcome-2',
      kind: 'out',
      text: `Backend: ${activeProfile.name} ${activeProfile.version} · Type "help" for available commands.`,
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const resolvePath = (raw: string): string => {
    if (!raw || raw === '.') return cwd;
    if (raw === '/') return '/';
    if (raw === '..') {
      const idx = cwd.lastIndexOf('/');
      return idx <= 0 ? '/' : cwd.slice(0, idx);
    }
    if (raw.startsWith('/')) return raw.replace(/\/+$/, '') || '/';
    const base = cwd === '/' ? '' : cwd;
    return `${base}/${raw}`.replace(/\/+/g, '/');
  };

  const runCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    const promptPrefix = `${isRoot ? 'caiman:/' : 'shell:/'}${cwd === '/' ? '' : cwd.slice(1)} ${isRoot ? '#' : '$'} `;
    const nextLines: TermLine[] = [
      { id: `c-${Date.now()}`, kind: 'cmd', text: `${promptPrefix}${trimmed}` },
    ];

    setHistory((h) => [trimmed, ...h.slice(0, 40)]);
    setHistIdx(-1);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0];
    const args = parts.slice(1);

    const out = (text: string) =>
      nextLines.push({ id: `o-${Date.now()}-${Math.random()}`, kind: 'out', text });
    const err = (text: string) =>
      nextLines.push({ id: `e-${Date.now()}-${Math.random()}`, kind: 'err', text });

    if (cmd === 'clear') {
      setLines([]);
      setInput('');
      return;
    }

    switch (cmd) {
      case 'help':
        out(
          [
            'Supported commands (connected to live ARKAN state):',
            '  id | whoami | pwd | uname -a | getenforce',
            '  su | exit',
            '  ls [-la] [path] | cd <path> | cat <file>',
            '  chmod <octal> <file>        (updates System Explorer live)',
            '  getprop [key] | setprop vm.swappiness|cpu_governor <val>',
            '  magisk -v | magisk --modules | ksud -V',
            '  pm list packages | ps | df -h | free -h | logcat -t',
            '  clear | help',
          ].join('\n')
        );
        break;

      case 'su':
        if (activeProfile.id === 'none') {
          err('su: root binary not found (active backend is Unrooted)');
        } else {
          setIsRoot(true);
          onAppendLog('AUDIT', 'su', `Interactive terminal elevated to root via ${activeProfile.name}`);
          out(`Switched to uid=0(root) via ${activeProfile.name} (${activeProfile.daemonName})`);
        }
        break;

      case 'exit':
        setIsRoot(false);
        out('Returned to unprivileged shell (uid=2000).');
        break;

      case 'id':
        out(
          isRoot
            ? 'uid=0(root) gid=0(root) groups=0(root) context=u:r:su:s0'
            : 'uid=2000(shell) gid=2000(shell) context=u:r:shell:s0'
        );
        break;

      case 'whoami':
        out(isRoot ? 'root' : 'shell');
        break;

      case 'pwd':
        out(cwd);
        break;

      case 'uname':
        out(`Linux localhost ${deviceInfo.kernel} #1 SMP PREEMPT aarch64 Android`);
        break;

      case 'getenforce':
        out(deviceInfo.selinux);
        break;

      case 'ls': {
        const targetArg = args.find((a) => !a.startsWith('-'));
        const dirPath = resolvePath(targetArg ?? cwd);
        const dirExists = fsNodes.some((n) => n.path === dirPath && n.type === 'dir');
        if (!dirExists) {
          err(`ls: ${dirPath}: No such directory`);
        } else {
          const items = fsNodes.filter((n) => {
            if (n.path === '/') return false;
            const idx = n.path.lastIndexOf('/');
            const parent = idx <= 0 ? '/' : n.path.slice(0, idx);
            return parent === dirPath;
          });
          if (args.some((a) => a.includes('l'))) {
            out(
              items
                .map(
                  (i) =>
                    `${i.type === 'dir' ? 'd' : i.type === 'symlink' ? 'l' : '-'}${formatOctalToRwx(
                      i.permissions
                    )} ${i.owner.padEnd(6)} ${i.group.padEnd(6)} ${String(i.sizeBytes).padStart(
                      6
                    )} ${i.modifiedAt} ${i.name}`
                )
                .join('\n') || '(empty)'
            );
          } else {
            out(items.map((i) => i.name).join('  ') || '(empty)');
          }
        }
        break;
      }

      case 'cd': {
        const target = resolvePath(args[0] ?? '/');
        if (fsNodes.some((n) => n.path === target && n.type === 'dir')) {
          setCwd(target);
        } else {
          err(`cd: ${target}: No such directory`);
        }
        break;
      }

      case 'cat': {
        if (!args[0]) {
          err('cat: missing file operand');
          break;
        }
        const path = resolvePath(args[0]);
        const node = fsNodes.find((n) => n.path === path);
        if (!node) err(`cat: ${path}: No such file`);
        else if (node.type === 'dir') err(`cat: ${path}: Is a directory`);
        else out(node.content ?? '');
        break;
      }

      case 'chmod': {
        if (!isRoot) {
          err('chmod: Operation not permitted (run "su" first)');
          break;
        }
        if (args.length < 2 || !/^0?[0-7]{3}$/.test(args[0])) {
          err('Usage: chmod <octal e.g. 0644> <path>');
          break;
        }
        const path = resolvePath(args[1]);
        const node = fsNodes.find((n) => n.path === path);
        if (!node) err(`chmod: ${path}: No such file or directory`);
        else if (node.readOnly) err(`chmod: ${path}: Read-only filesystem`);
        else {
          const normalized = args[0].padStart(4, '0');
          onUpdateFSNode(path, { permissions: normalized });
          out(`Updated mode of ${path} to ${normalized} (${formatOctalToRwx(normalized)})`);
        }
        break;
      }

      case 'magisk':
        if (activeProfile.id !== 'magisk') {
          err(`magisk: inactive (current backend is ${activeProfile.name})`);
        } else if (args[0] === '-v') {
          out(`${activeProfile.version}:MAGISK:R`);
        } else {
          out(
            modules
              .map((m) => `${m.enabled ? '[ON] ' : '[OFF]'} ${m.id} (${m.version})`)
              .join('\n')
          );
        }
        break;

      case 'ksud':
        if (activeProfile.id === 'kernelsu' || activeProfile.id === 'kernelsu_next') {
          out(`${activeProfile.name} ${activeProfile.version} (ksud)`);
        } else {
          err(`ksud: not active (current backend is ${activeProfile.name})`);
        }
        break;

      case 'getprop': {
        const key = args[0];
        const props: Record<string, string> = {
          'ro.product.model': deviceInfo.model,
          'ro.build.version.release': deviceInfo.androidVersion,
          'ro.product.cpu.abi': deviceInfo.arch,
          'ro.boot.selinux': deviceInfo.selinux.toLowerCase(),
          'arkan.root.backend': activeProfile.id,
        };
        for (const tw of tweaks) {
          props[tw.id] = tw.currentValue;
        }
        if (key) out(props[key] ?? '');
        else out(Object.entries(props).map(([k, v]) => `[${k}]: [${v}]`).join('\n'));
        break;
      }

      case 'setprop': {
        if (!isRoot) {
          err('setprop: Permission denied (run "su" first)');
          break;
        }
        const [key, val] = args;
        const tweak = tweaks.find((tw) => tw.id === key);
        if (!tweak || !val) {
          err('Usage: setprop <vm_swappiness|cpu_governor|anim_scale|tcp_congestion> <value>');
        } else if (!tweak.options.includes(val)) {
          err(`Invalid value "${val}". Allowed: ${tweak.options.join(', ')}`);
        } else {
          onApplyTweak(tweak.id, val, true);
          out(`Applied ${tweak.target} = ${val} (backup created)`);
        }
        break;
      }

      case 'pm':
        out(apps.map((a) => `package:${a.packageName}`).join('\n'));
        break;

      case 'ps':
        out(
          [
            'UID     NAME                       MEM',
            ...apps
              .filter((a) => a.running)
              .map((a) => `${String(a.uid).padEnd(7)} ${a.packageName.slice(0, 26).padEnd(26)} ${a.memoryMb}M`),
          ].join('\n')
        );
        break;

      case 'df':
        out(
          [
            'Filesystem      Size  Used Avail Use% Mounted on',
            '/dev/block/sys  4.5G  4.1G  0.4G  91% /system',
            '/dev/block/ven  1.8G  1.4G  0.4G  78% /vendor',
            '/dev/block/dm0  249G  113G  136G  45% /data',
          ].join('\n')
        );
        break;

      case 'free':
        out(
          [
            '              total        used        free      available',
            'Mem:          16.0G        7.5G        4.8G         8.5G',
            'Swap:          4.0G        0.6G        3.4G',
          ].join('\n')
        );
        break;

      case 'logcat':
        out(
          logs
            .slice(0, 8)
            .map((l) => `${l.timestamp.slice(11)} ${l.level[0]}/${l.source}: ${l.message}`)
            .join('\n')
        );
        break;

      case 'dmesg':
        out(
          `[    0.000] Linux version ${deviceInfo.kernel}\n[    2.418] selinux: ${deviceInfo.selinux}\n[    4.812] arkan: backend=${activeProfile.name} ready`
        );
        break;

      default:
        err(`${cmd}: command not found. Type "help" to list supported commands.`);
    }

    setLines((prev) => [...prev, ...nextLines]);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(history.length - 1, histIdx + 1);
      setHistIdx(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = histIdx - 1;
      setHistIdx(next);
      setInput(next < 0 ? '' : history[next]);
    }
  };

  const copyTranscript = () => {
    navigator.clipboard?.writeText(lines.map((l) => l.text).join('\n'));
  };

  return (
    <div className="space-y-5 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'طرفية أوامر الروت', 'Root Command Terminal')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'بيئة طرفية تفاعلية متصلة مباشرة بملفات النظام والوحدات والسجلات داخل الجلسة الحالية.',
              'Interactive shell connected live to the workspace filesystem, tweaks, backend, and audit log.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={copyTranscript}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{t(language, 'نسخ', 'Copy')}</span>
          </button>
          <button
            onClick={() => setLines([])}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t(language, 'مسح', 'Clear')}</span>
          </button>
        </div>
      </div>

      {/* Quick Safe Commands */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_CMDS.map((q) => (
          <button
            key={q}
            onClick={() => runCommand(q)}
            dir="ltr"
            className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 font-mono-tabular text-[11px] text-zinc-300 hover:bg-white/[0.07] hover:text-white transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Terminal Screen */}
      <div
        dir="ltr"
        className="rounded-2xl border border-white/[0.09] bg-[#050507] overflow-hidden flex flex-col min-h-[440px] max-h-[62vh]"
      >
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.02] text-[11px] font-mono-tabular text-zinc-500">
          <span>{isRoot ? 'root@caiman' : 'shell@caiman'} · {cwd}</span>
          <span>{isRoot ? 'uid=0 (SU)' : 'uid=2000 (SHELL)'}</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 font-mono-tabular text-xs leading-relaxed space-y-1.5">
          {lines.map((line) => (
            <pre
              key={line.id}
              className={`whitespace-pre-wrap break-words ${
                line.kind === 'cmd'
                  ? 'text-[var(--accent-hover)] font-semibold'
                  : line.kind === 'err'
                    ? 'text-red-400'
                    : 'text-zinc-200'
              }`}
            >
              {line.text}
            </pre>
          ))}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
          }}
          className="flex items-center gap-2 border-t border-white/[0.07] bg-black/60 px-4 py-3"
        >
          <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-hover)] shrink-0">
            {isRoot ? '#' : '$'}
          </span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            spellCheck={false}
            placeholder="Enter command (e.g. id, ls -la /data/adb, getprop)..."
            className="flex-1 bg-transparent font-mono-tabular text-xs text-white placeholder:text-zinc-600 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] shrink-0"
          >
            Run
          </button>
        </form>
      </div>
    </div>
  );
}
