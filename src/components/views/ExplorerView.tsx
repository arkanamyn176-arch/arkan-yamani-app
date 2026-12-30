import {
  ChevronLeft,
  ChevronRight,
  FileCode2,
  Folder,
  Link2,
  Lock,
  Save,
  Shield,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ConfirmDialogState, FSNode, Language } from '../../types/arkan';
import { formatOctalToRwx } from '../../utils/conflictEngine';
import { t } from '../../utils/i18n';

interface ExplorerViewProps {
  language: Language;
  nodes: FSNode[];
  onUpdateNode: (
    path: string,
    patch: Partial<Pick<FSNode, 'permissions' | 'owner' | 'group' | 'content'>>
  ) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
}

function parentDirOf(path: string): string {
  if (path === '/') return '/';
  const idx = path.lastIndexOf('/');
  return idx <= 0 ? '/' : path.slice(0, idx);
}

export function ExplorerView({
  language,
  nodes,
  onUpdateNode,
  onConfirm,
}: ExplorerViewProps) {
  const [currentDir, setCurrentDir] = useState('/data/adb');
  const [selectedPath, setSelectedPath] = useState<string | null>('/data/adb/arkan.conf');
  const [editContent, setEditContent] = useState<string>(
    nodes.find((n) => n.path === '/data/adb/arkan.conf')?.content ?? ''
  );
  const [editPerms, setEditPerms] = useState<string>('0600');
  const [editOwner, setEditOwner] = useState<string>('root');
  const [editGroup, setEditGroup] = useState<string>('root');

  const selectedNode = useMemo(
    () => nodes.find((n) => n.path === selectedPath) ?? null,
    [nodes, selectedPath]
  );

  const children = useMemo(() => {
    return nodes
      .filter((n) => n.path !== '/' && parentDirOf(n.path) === currentDir)
      .sort((a, b) => {
        if (a.type === 'dir' && b.type !== 'dir') return -1;
        if (a.type !== 'dir' && b.type === 'dir') return 1;
        return a.name.localeCompare(b.name);
      });
  }, [currentDir, nodes]);

  const selectNode = (node: FSNode) => {
    setSelectedPath(node.path);
    setEditContent(node.content ?? '');
    setEditPerms(node.permissions);
    setEditOwner(node.owner);
    setEditGroup(node.group);
    if (node.type === 'dir') {
      setCurrentDir(node.path);
    }
  };

  const breadcrumbs = useMemo(() => {
    if (currentDir === '/') return ['/'];
    const parts = currentDir.split('/').filter(Boolean);
    return ['/', ...parts.map((_, i) => '/' + parts.slice(0, i + 1).join('/'))];
  }, [currentDir]);

  const handleSave = () => {
    if (!selectedNode || selectedNode.readOnly) return;
    const apply = () => {
      onUpdateNode(selectedNode.path, {
        permissions: editPerms,
        owner: editOwner,
        group: editGroup,
        ...(selectedNode.type === 'file' ? { content: editContent } : {}),
      });
    };

    if (selectedNode.critical) {
      onConfirm({
        open: true,
        title: t(language, 'تعديل ملف نظام حساس', 'Modify Critical System File'),
        description: t(
          language,
          `المسار ${selectedNode.path} مُصنّف كمسار حساس. تغيير الصلاحيات أو المحتوى بشكل خاطئ قد يؤثر على إقلاع النظام.`,
          `${selectedNode.path} is marked critical. Incorrect permissions or edits may affect boot stability.`
        ),
        confirmLabel: t(language, 'حفظ التغييرات', 'Save Changes'),
        risk: 'high',
        requireBackupOption: false,
        onConfirm: apply,
      });
    } else {
      apply();
    }
  };

  const togglePermBit = (digitIndex: 0 | 1 | 2, bit: 4 | 2 | 1) => {
    const clean = editPerms.replace(/^0+/, '').padStart(3, '0').slice(-3);
    const digits = clean.split('').map(Number);
    digits[digitIndex] = digits[digitIndex] ^ bit;
    setEditPerms('0' + digits.join(''));
  };

  const cleanDigits = editPerms.replace(/^0+/, '').padStart(3, '0').slice(-3).split('').map(Number);
  const SepIcon = language === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-xl font-bold text-white">
          {t(language, 'مستكشف ملفات النظام', 'System File Explorer')}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {t(
            language,
            'تصفح مسارات النظام مع محرر ملفات مضمّن وإدارة الصلاحيات (chmod) والملكية (chown) مع حماية الملفات الحرجة.',
            'Inspect system partitions with inline editing, chmod permission matrix, chown controls, and critical-file guards.'
          )}
        </p>
      </div>

      {/* Path Breadcrumb Bar */}
      <div className="glass-panel rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-1.5 text-xs font-mono-tabular">
        {breadcrumbs.map((crumb, idx) => (
          <div key={crumb} className="flex items-center gap-1.5">
            {idx > 0 && <SepIcon className="h-3.5 w-3.5 text-zinc-600" />}
            <button
              onClick={() => setCurrentDir(crumb)}
              className={`px-1.5 py-0.5 rounded hover:bg-white/[0.06] transition-colors ${
                crumb === currentDir ? 'text-white font-semibold' : 'text-zinc-400'
              }`}
            >
              {crumb === '/' ? '/' : crumb.split('/').pop()}
            </button>
          </div>
        ))}
        {currentDir !== '/' && (
          <button
            onClick={() => setCurrentDir(parentDirOf(currentDir))}
            className="ms-auto text-[11px] font-sans text-zinc-400 hover:text-white transition-colors"
          >
            {t(language, 'رجوع للمجلد الأعلى', 'Up one level')}
          </button>
        )}
      </div>

      {/* Split Explorer & Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Directory List */}
        <div className="xl:col-span-6 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-[11px] text-zinc-500">
                  <th className="py-2.5 px-4 text-start font-medium">{t(language, 'الاسم', 'Name')}</th>
                  <th className="py-2.5 px-2 text-start font-medium">{t(language, 'الصلاحيات', 'Mode')}</th>
                  <th className="py-2.5 px-2 text-start font-medium">{t(language, 'المالك', 'Owner')}</th>
                  <th className="py-2.5 px-4 text-end font-medium">{t(language, 'الحجم', 'Size')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {children.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-zinc-500">
                      {t(language, 'مجلد فارغ.', 'Empty directory.')}
                    </td>
                  </tr>
                ) : (
                  children.map((node) => {
                    const selected = node.path === selectedPath;
                    return (
                      <tr
                        key={node.path}
                        onClick={() => selectNode(node)}
                        className={`cursor-pointer transition-colors ${
                          selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            {node.type === 'dir' ? (
                              <Folder className="h-4 w-4 text-amber-400 shrink-0" />
                            ) : node.type === 'symlink' ? (
                              <Link2 className="h-4 w-4 text-blue-400 shrink-0" />
                            ) : (
                              <FileCode2 className="h-4 w-4 text-zinc-400 shrink-0" />
                            )}
                            <span className="font-mono-tabular text-zinc-100 truncate">
                              {node.name}
                            </span>
                            {node.readOnly && <Lock className="h-3 w-3 text-zinc-600 shrink-0" />}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 font-mono-tabular text-zinc-400 whitespace-nowrap">
                          {formatOctalToRwx(node.permissions)}
                        </td>
                        <td className="py-2.5 px-2 font-mono-tabular text-zinc-500 whitespace-nowrap">
                          {node.owner}:{node.group}
                        </td>
                        <td className="py-2.5 px-4 font-mono-tabular text-zinc-500 text-end whitespace-nowrap">
                          {node.type === 'dir' ? '—' : `${node.sizeBytes} B`}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* File Inspector & Permission Matrix */}
        <div className="xl:col-span-6 glass-panel rounded-2xl p-5 flex flex-col gap-5">
          {!selectedNode ? (
            <div className="flex-1 flex items-center justify-center text-sm text-zinc-500 py-12">
              {t(language, 'اختر ملفاً أو مجلداً لمعاينته وتعديله.', 'Select a file or directory to inspect.')}
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono-tabular text-sm font-semibold text-white truncate">
                    {selectedNode.path}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                    <span>{selectedNode.type.toUpperCase()}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{selectedNode.modifiedAt}</span>
                    {selectedNode.readOnly && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-400">{t(language, 'للقراءة فقط', 'Read-only')}</span>
                      </>
                    )}
                    {selectedNode.critical && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-red-400">{t(language, 'مسار نظام حساس', 'Critical')}</span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  onClick={handleSave}
                  disabled={selectedNode.readOnly}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{t(language, 'حفظ', 'Save')}</span>
                </button>
              </div>

              {/* chmod / chown Editor */}
              <div className="border-y border-white/[0.06] py-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-zinc-300">
                    <Shield className="h-3.5 w-3.5 text-zinc-400" />
                    <span>{t(language, 'الصلاحيات والملكية', 'Permissions & Ownership')}</span>
                  </span>
                  <span className="font-mono-tabular text-zinc-400">
                    {editPerms} ({formatOctalToRwx(editPerms)})
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  {([
                    [t(language, 'المالك (Owner)', 'Owner'), 0],
                    [t(language, 'المجموعة (Group)', 'Group'), 1],
                    [t(language, 'الآخرون (Other)', 'Other'), 2],
                  ] as Array<[string, 0 | 1 | 2]>).map(([label, idx]) => (
                    <div key={String(label)} className="rounded-lg bg-black/30 p-2.5 border border-white/[0.05]">
                      <div className="text-zinc-500 mb-2 truncate">{label}</div>
                      <div className="flex items-center justify-between gap-1 font-mono-tabular">
                        {([
                          ['R', 4],
                          ['W', 2],
                          ['X', 1],
                        ] as const).map(([chr, bit]) => {
                          const on = Boolean(cleanDigits[idx] & bit);
                          return (
                            <button
                              key={chr}
                              type="button"
                              disabled={selectedNode.readOnly}
                              onClick={() => togglePermBit(idx, bit)}
                              className={`flex-1 py-1 rounded text-[11px] font-semibold transition-colors ${
                                on
                                  ? 'bg-[var(--accent-soft)] text-white border border-[var(--accent-border)]'
                                  : 'bg-white/[0.03] text-zinc-500 border border-transparent'
                              } disabled:opacity-40`}
                            >
                              {chr}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] text-zinc-500">Owner (chown)</span>
                    <select
                      value={editOwner}
                      disabled={selectedNode.readOnly}
                      onChange={(e) => setEditOwner(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.08] bg-[#111117] px-2.5 py-1.5 font-mono-tabular text-zinc-200 disabled:opacity-40"
                    >
                      <option value="root">root</option>
                      <option value="system">system</option>
                      <option value="shell">shell</option>
                      <option value="radio">radio</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-zinc-500">Group (chgrp)</span>
                    <select
                      value={editGroup}
                      disabled={selectedNode.readOnly}
                      onChange={(e) => setEditGroup(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.08] bg-[#111117] px-2.5 py-1.5 font-mono-tabular text-zinc-200 disabled:opacity-40"
                    >
                      <option value="root">root</option>
                      <option value="system">system</option>
                      <option value="shell">shell</option>
                      <option value="sdcard_rw">sdcard_rw</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Inline Text File Editor */}
              {selectedNode.type === 'file' ? (
                <div className="flex-1 flex flex-col gap-2">
                  <span className="text-[11px] font-medium text-zinc-500">
                    {t(language, 'محتوى الملف', 'File Contents')}
                  </span>
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    readOnly={selectedNode.readOnly}
                    dir="ltr"
                    spellCheck={false}
                    className="flex-1 min-h-[200px] w-full rounded-xl border border-white/[0.08] bg-[#060609] p-3.5 font-mono-tabular text-xs leading-relaxed text-zinc-200 focus:border-[var(--accent-border)] focus:outline-none read-only:opacity-70"
                  />
                </div>
              ) : (
                <div className="text-xs text-zinc-500 py-4">
                  {t(
                    language,
                    'هذا المسار عبارة عن مجلد أو رابط رمزي. اختر ملفاً نصياً لتعديل محتواه.',
                    'This entry is a directory or symlink. Select a text file to edit its contents.'
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
