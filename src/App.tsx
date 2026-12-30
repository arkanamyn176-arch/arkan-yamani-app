import { useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { AiAssistantView } from './components/views/AiAssistantView';
import { AppsView } from './components/views/AppsView';
import { ArchitectureView } from './components/views/ArchitectureView';
import { BackupView } from './components/views/BackupView';
import { BootView } from './components/views/BootView';
import { DashboardView } from './components/views/DashboardView';
import { ExplorerView } from './components/views/ExplorerView';
import { LogsView } from './components/views/LogsView';
import { ModulesView } from './components/views/ModulesView';
import { MonitorView } from './components/views/MonitorView';
import { PermissionsView } from './components/views/PermissionsView';
import { RecoveryView } from './components/views/RecoveryView';
import { RootEngineView } from './components/views/RootEngineView';
import { TerminalView } from './components/views/TerminalView';
import { TweaksView } from './components/views/TweaksView';
import { useArkanStore } from './store/useArkanStore';
import type { ConfirmDialogState, ViewId } from './types/arkan';

export default function App() {
  const store = useArkanStore();
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const { state, deviceInfo, activeProfile, conflicts, telemetry, coreLoads, toast } = store;

  return (
    <div className="min-h-screen ambient-backdrop flex text-[var(--text-primary)]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        language={state.language}
        activeProfile={activeProfile}
        conflictsCount={conflicts.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          language={state.language}
          accent={state.accent}
          conflictsCount={conflicts.length}
          onChangeLanguage={store.setLanguage}
          onChangeAccent={store.setAccent}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActiveView}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardView
              language={state.language}
              deviceInfo={deviceInfo}
              activeProfile={activeProfile}
              modules={state.modules}
              permissions={state.permissions}
              conflicts={conflicts}
              logs={state.logs}
              telemetry={telemetry}
              backupsCount={state.backups.length}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'engine' && (
            <RootEngineView
              language={state.language}
              activeBackend={state.activeBackend}
              deviceInfo={deviceInfo}
              onSwitchBackend={store.switchBackend}
              onSetSELinux={store.setSELinuxMode}
              onConfirm={setConfirmDialog}
            />
          )}

          {activeView === 'permissions' && (
            <PermissionsView
              language={state.language}
              permissions={state.permissions}
              onChangePolicy={store.updatePermissionPolicy}
              onUpdateMeta={store.updatePermissionMeta}
            />
          )}

          {activeView === 'modules' && (
            <ModulesView
              language={state.language}
              modules={state.modules}
              conflicts={conflicts}
              activeBackend={state.activeBackend}
              onToggle={store.toggleModule}
              onUpdate={store.updateModuleVersion}
              onInstall={store.installModule}
              onRemove={store.removeModule}
              onConfirm={setConfirmDialog}
            />
          )}

          {activeView === 'explorer' && (
            <ExplorerView
              language={state.language}
              nodes={state.fsNodes}
              onUpdateNode={store.updateFSNode}
              onConfirm={setConfirmDialog}
            />
          )}

          {activeView === 'apps' && (
            <AppsView
              language={state.language}
              apps={state.apps}
              onAction={store.updateAppState}
            />
          )}

          {activeView === 'monitor' && (
            <MonitorView
              language={state.language}
              deviceInfo={deviceInfo}
              telemetry={telemetry}
              coreLoads={coreLoads}
              apps={state.apps}
              onKillProcess={(pkg) => store.updateAppState(pkg, 'stop')}
            />
          )}

          {activeView === 'boot' && (
            <BootView
              language={state.language}
              services={state.bootServices}
              onToggle={store.toggleBootService}
              onAdd={store.addBootService}
            />
          )}

          {activeView === 'tweaks' && (
            <TweaksView
              language={state.language}
              tweaks={state.tweaks}
              onApply={store.applyTweak}
              onReset={store.resetTweak}
              onConfirm={setConfirmDialog}
            />
          )}

          {activeView === 'backup' && (
            <BackupView
              language={state.language}
              backups={state.backups}
              onCreate={store.createBackup}
              onRestore={store.restoreBackup}
              onDelete={store.deleteBackup}
              onImport={store.importBackupSnapshot}
              onConfirm={setConfirmDialog}
              onNotify={store.showToast}
            />
          )}

          {activeView === 'terminal' && (
            <TerminalView
              language={state.language}
              deviceInfo={deviceInfo}
              activeProfile={activeProfile}
              fsNodes={state.fsNodes}
              modules={state.modules}
              apps={state.apps}
              tweaks={state.tweaks}
              logs={state.logs}
              onUpdateFSNode={store.updateFSNode}
              onApplyTweak={store.applyTweak}
              onAppendLog={store.appendLog}
            />
          )}

          {activeView === 'logs' && (
            <LogsView
              language={state.language}
              logs={state.logs}
              onClear={store.clearLogs}
              onAnalyzeWithAI={() => setActiveView('ai')}
              onConfirm={setConfirmDialog}
            />
          )}

          {activeView === 'recovery' && (
            <RecoveryView
              language={state.language}
              deviceInfo={deviceInfo}
              activeBackend={state.activeBackend}
              conflicts={conflicts}
              tweaks={state.tweaks}
              backups={state.backups}
              onFixSELinux={() => store.setSELinuxMode('Enforcing', true)}
              onResetTweak={store.resetTweak}
              onDisableModule={store.toggleModule}
              onEnterSafeMode={store.enterSafeMode}
              onRestoreLatest={store.restoreBackup}
              onNavigate={setActiveView}
              onConfirm={setConfirmDialog}
            />
          )}

          {activeView === 'ai' && (
            <AiAssistantView
              language={state.language}
              messages={state.chatMessages}
              setMessages={store.setChatMessages}
              buildDeviceContext={store.buildAiDeviceContext}
            />
          )}

          {activeView === 'architecture' && (
            <ArchitectureView language={state.language} />
          )}
        </main>
      </div>

      {/* Explicit Confirmation Modal */}
      <ConfirmModal
        dialog={confirmDialog}
        language={state.language}
        onClose={() => setConfirmDialog(null)}
      />

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 end-5 z-50 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-2xl backdrop-blur-xl animate-view-in ${
            toast.tone === 'err'
              ? 'border-red-500/35 bg-red-950/85 text-red-200'
              : toast.tone === 'warn'
                ? 'border-amber-500/35 bg-amber-950/85 text-amber-200'
                : 'border-white/[0.12] bg-[#121218]/90 text-zinc-100'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
