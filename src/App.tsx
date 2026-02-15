// DataForge - Main Application
import React, { useState } from 'react';
import { useStore } from './stores/useStore';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { SchemaList, SchemaForm } from './components/schemas';
import { EntityBrowser } from './components/entities';
import { RelationshipGraph, connectionContext, resetConnectionContext } from './components/relationships/RelationshipGraph';
import { RelationshipList } from './components/relationships/RelationshipList';
import { DataVisualizer } from './components/visualization';
import { JSONImportModal } from './components/import';
import DevDataManager from './components/DevDataManager';
import { ToastContainer, Modal, Button, Input, Select, Textarea } from './components/ui';
import { Breadcrumb } from './components/ui/Breadcrumb';
import { KeyboardShortcuts } from './components/ui/KeyboardShortcuts';
import { SchemaDetails } from './components/schemas/SchemaDetails';
import { EntityDetails } from './components/entities/EntityDetails';
import { RelationshipDetails } from './components/relationships/RelationshipDetails';
import { RelationshipForm } from './components/relationships/RelationshipForm';
import { Settings as SettingsIcon, Download, Upload, Plus } from 'lucide-react';

// Settings Panel Component
const SettingsPanel: React.FC = () => {
  const { exportData, importData, schemas, relationships } = useStore();

  const schemaJson = JSON.stringify(schemas.map(s => ({ name: s.name, fields: s.fields.map(f => ({ name: f.name, type: f.type })) })), null, 2);

  const handleExport = () => {
    const data = exportData();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dataforge_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text);
        importData(data);
      } catch (error) {
        alert('Invalid JSON file');
      }
    };
    input.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <SettingsIcon className="w-7 h-7" />
          Settings
        </h1>
        <p className="text-muted-foreground mt-1">Manage your application settings</p>
      </div>

      <div className="grid gap-6">
        {/* Data Management */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Data Management</h2>
          <div className="flex gap-4">
            <Button onClick={handleExport} variant="secondary" icon={<Download className="w-4 h-4" />}>
              Export All Data
            </Button>
            <Button onClick={handleImport} variant="secondary" icon={<Upload className="w-4 h-4" />}>
              Import Data
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mt-3">
            Export your schemas, entities, and relationships to a JSON file, or import from a previous export.
          </p>
        </div>

        {/* Schema JSON View */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Schema Definitions</h2>
          <pre className="bg-background p-4 rounded-lg text-sm text-muted-foreground overflow-x-auto max-h-96">
            {schemaJson}
          </pre>
        </div>

        {/* About */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">About DataForge</h2>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p><strong className="text-foreground">Version:</strong> 1.0.0</p>
            <p><strong className="text-foreground">Description:</strong> A powerful JSON-based CRUD application with relationship management and data visualization.</p>
            <p><strong className="text-foreground">Features:</strong></p>
            <ul className="list-disc list-inside ml-2 space-y-1">
              <li>Create and manage custom schemas</li>
              <li>CRUD operations on entities</li>
              <li>Define relationships between schemas</li>
              <li>Visual relationship graph</li>
              <li>Data visualization with charts</li>
              <li>Import/Export data</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
function App() {
  const {
    activeView,
    sidebarCollapsed,
    modalOpen,
    closeModal,
    schemas,
    addRelationship,
    importModalOpen,
    setImportModalOpen,
    loadFromLocalFiles,
    devMode,
    setActiveView,
    setEditingRelationship,
  } = useStore();

  React.useEffect(() => {
    if (devMode) {
      loadFromLocalFiles();
    }
  }, [devMode, loadFromLocalFiles]);

  const theme = useStore((state) => state.theme);

  React.useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Render main content based on active view
  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard />;
      case 'schemas':
        return <SchemaList />;
      case 'entities':
        return <EntityBrowser />;
      case 'relationships':
        return (
          <div className="space-y-6">
            <RelationshipGraph />
            <RelationshipList
              onAddClick={() => {
                setEditingRelationship(null);
                setActiveView('relationship-details');
              }}
            />
          </div>
        );
      case 'visualize':
        return <DataVisualizer />;
      case 'settings':
        return <SettingsPanel />;
      case 'dev-data':
        return <DevDataManager />;
      case 'schema-details':
        return <SchemaDetails />;
      case 'entity-details':
        return <EntityDetails />;
      case 'relationship-details':
        return <RelationshipDetails />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-L1-02 text-neutral-L3-01 antialiased font-sans">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main
        className={`
          transition-all duration-300 min-h-screen
          ${sidebarCollapsed ? 'ml-20' : 'ml-72'}
        `}
      >
        <div className="p-8 max-w-[1600px] mx-auto">
          <Breadcrumb />
          {renderContent()}
        </div>
      </main>

      {/* Modals */}
      <Modal
        isOpen={modalOpen === 'new-schema'}
        onClose={closeModal}
        title="Create New Schema"
        size="xl"
      >
        <SchemaForm isEdit={false} />
      </Modal>

      <Modal
        isOpen={modalOpen === 'edit-schema'}
        onClose={closeModal}
        title="Edit Schema"
        size="xl"
      >
        <SchemaForm isEdit={true} />
      </Modal>

      <Modal
        isOpen={modalOpen === 'new-relationship' || modalOpen === 'edit-relationship'}
        onClose={closeModal}
        title={modalOpen === 'edit-relationship' ? 'Edit Relationship' : 'Create Relationship'}
        size="lg"
      >
        <RelationshipForm
          relationship={useStore.getState().editingRelationship || undefined}
          defaultSourceSchema={connectionContext.source}
          defaultTargetSchema={connectionContext.target}
          onClose={() => {
            closeModal();
            resetConnectionContext();
          }}
        />
      </Modal>

      <JSONImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
      />

      {/* Toast Notifications */}
      <ToastContainer />

      {/* Keyboard Shortcuts */}
      <KeyboardShortcuts />
    </div>
  );
}

export default App;
