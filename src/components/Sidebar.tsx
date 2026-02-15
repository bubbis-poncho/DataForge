// DataForge - Sidebar Component
import React from 'react';
import {
  LayoutDashboard,
  Database,
  FileText,
  FileCode,
  Network,
  BarChart3,
  Settings,
  ChevronLeft,
  Menu,
  Sparkles,
  Upload,
  Sun,
  Moon,
} from 'lucide-react';
import { useStore } from '../stores/useStore';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'schemas', label: 'Schemas', icon: Database },
  { id: 'entities', label: 'Data Browser', icon: FileText },
  { id: 'relationships', label: 'Relationships', icon: Network },
  { id: 'visualize', label: 'Visualize', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

export const Sidebar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    sidebarCollapsed,
    toggleSidebar,
    schemas,
    setActiveSchema,
    activeSchema,
    setImportModalOpen,
    devMode,
  } = useStore();

  return (
    <aside
      className={`
        fixed left-0 top-0 h-screen bg-neutral-L2-01 border-r border-neutral-L3-02/20
        transition-all duration-300 z-40 flex flex-col shadow-seb-s
        ${sidebarCollapsed ? 'w-20' : 'w-72'}
      `}
    >
      {/* Logo */}
      <div className="h-20 flex items-center justify-between px-6 border-b border-neutral-L3-02/20 flex-shrink-0">
        <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'justify-center w-full' : ''}`}>
          <div className="w-10 h-10 rounded-seb bg-brand-primary flex items-center justify-center shadow-seb-xs">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          {!sidebarCollapsed && (
            <span className="font-semibold text-brand-primary text-xl tracking-tight">DataForge</span>
          )}
        </div>
        <button
          onClick={toggleSidebar}
          className="p-2 text-neutral-L3-02 hover:text-brand-primary hover:bg-neutral-L1-02 rounded-seb transition-all border border-transparent"
        >
          {sidebarCollapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-2 flex-shrink-0">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-lg
                transition-all duration-200 group
                ${isActive
                  ? 'bg-neutral-L1-01 text-brand-primary shadow-seb-s border border-neutral-L3-02/10'
                  : 'text-neutral-L3-03 hover:text-brand-primary hover:bg-neutral-L1-02/60'
                }
                ${sidebarCollapsed ? 'justify-center px-2' : ''}
              `}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-105 ${isActive ? 'text-brand-primary' : 'text-neutral-L3-03 group-hover:text-brand-primary'}`} />
              {!sidebarCollapsed && <span className="text-detail font-medium">{item.label}</span>}
            </button>
          );
        })}

        {/* Dev Mode - File Manager */}
        {devMode && (
          <button
            onClick={() => setActiveView('dev-data')}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-lg
              transition-all duration-200 group text-amber-500 hover:text-amber-600 hover:bg-amber-500/10
              ${activeView === 'dev-data' ? 'bg-amber-500/10 border border-amber-500/20' : ''}
              ${sidebarCollapsed ? 'justify-center px-2' : ''}
            `}
            title={sidebarCollapsed ? 'Dev Files' : undefined}
          >
            <FileCode className="w-5 h-5 flex-shrink-0" />
            {!sidebarCollapsed && <span className="text-sm font-medium">Dev Files</span>}
          </button>
        )}

        <div className="pt-4 mt-2 border-t border-neutral-L3-02/20 space-y-1">
          {/* Import Button */}
          <button
            onClick={() => setImportModalOpen(true)}
            className={`
              w-full flex items-center gap-3 px-4 py-2.5 rounded-seb
              transition-all duration-200 text-neutral-L3-03 hover:text-brand-primary hover:bg-neutral-L1-01/60
              ${sidebarCollapsed ? 'justify-center px-2' : ''}
            `}
            title={sidebarCollapsed ? 'Import JSON' : undefined}
          >
            <Upload className="w-5 h-5 flex-shrink-0 text-neutral-L3-03" />
            {!sidebarCollapsed && <span className="text-sm font-medium">Import JSON</span>}
          </button>

          {/* Export Button */}
          <button
            onClick={() => {
              import('../lib/exportUtils').then(({ exportAllDataAsZip }) => {
                const { schemas, entities, relationships } = useStore.getState();
                exportAllDataAsZip({ schemas, entities, relationships });
              });
            }}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-seb
              transition-all duration-200 text-neutral-L3-03 hover:text-brand-primary hover:bg-neutral-L1-01/60
              ${sidebarCollapsed ? 'justify-center px-2' : ''}
            `}
            title={sidebarCollapsed ? 'Export All' : undefined}
          >
            <Upload className="w-5 h-5 flex-shrink-0 rotate-180 text-brand-secondary" />
            {!sidebarCollapsed && <span className="text-sm font-medium">Export All</span>}
          </button>
        </div>
      </nav>

      {/* Schema List - Scrollable area */}
      {!sidebarCollapsed && (
        <div className="flex-1 overflow-hidden flex flex-col min-h-0 px-4 pb-4">
          <div className="flex-shrink-0 mb-3 px-3">
            <p className="text-[11px] font-bold text-neutral-L3-03 uppercase tracking-[0.1em]">Schemas</p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
            {schemas.map((schema) => {
              const isActive = activeSchema === schema.id;

              return (
                <button
                  key={schema.id}
                  onClick={() => {
                    setActiveSchema(schema.id);
                    setActiveView('entities');
                  }}
                  className={`
                      w-full flex items-center gap-3 px-3 py-2 rounded-md
                      transition-all duration-200 text-left
                      ${isActive
                      ? 'bg-neutral-L1-01 text-brand-primary font-medium shadow-seb-xs border border-neutral-L3-02/10'
                      : 'text-neutral-L3-03 hover:text-brand-primary hover:bg-neutral-L1-01/40'
                    }
                    `}
                >
                  <Database className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-brand-secondary' : 'text-neutral-L3-03'}`} />
                  <span className="text-detail truncate">{schema.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Collapsed Schema List */}
      {sidebarCollapsed && (
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {schemas.map((schema) => (
            <button
              key={schema.id}
              onClick={() => {
                setActiveSchema(schema.id);
                setActiveView('entities');
              }}
              className={`
                w-full p-2 rounded-lg flex justify-center
                transition-all duration-200
                ${activeSchema === schema.id
                  ? 'bg-neutral-L1-01 text-brand-primary shadow-seb-xs border border-neutral-L3-02/10'
                  : 'text-neutral-L3-03 hover:text-brand-primary hover:bg-neutral-L1-01/40'
                }
              `}
              title={schema.name}
            >
              <Database className="w-4 h-4" />
            </button>
          ))}
        </div>
      )}

      {/* Theme Toggle */}
      <div className="p-4 border-t border-neutral-L3-02/20 mt-auto bg-neutral-L2-01">
        <button
          onClick={() => useStore.getState().setTheme(useStore.getState().theme === 'dark' ? 'light' : 'dark')}
          className={`
            w-full flex items-center gap-3 px-4 py-3 rounded-lg
            transition-all duration-200 border border-neutral-L3-02/40
            bg-neutral-L1-01 text-neutral-L3-03 hover:text-brand-primary hover:border-brand-primary/30
            shadow-seb-xs
            ${sidebarCollapsed ? 'justify-center px-2' : ''}
          `}
          title={sidebarCollapsed ? 'Toggle Theme' : undefined}
        >
          {useStore.getState().theme === 'dark' ? (
            <Sun className="w-5 h-5 flex-shrink-0 text-amber-500" />
          ) : (
            <Moon className="w-5 h-5 flex-shrink-0 text-indigo-500" />
          )}
          {!sidebarCollapsed && (
            <span className="text-sm font-medium">
              {useStore.getState().theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};
