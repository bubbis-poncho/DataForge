// DataForge - Schema List Component
import React from 'react';
import { Plus, Database, MoreVertical, Trash2, Edit, Copy, Download } from 'lucide-react';
import { useStore } from '../../stores/useStore';
import { Button, Card, Badge, ConfirmDialog } from '../ui';
import type { Schema } from '../../types';
import { exportSchema, exportAllSchemas } from '../../lib/export';

export const SchemaList: React.FC = () => {
  const { schemas, entities, activeSchema, setActiveSchema, openModal, setEditingSchema, setActiveView } = useStore();
  const [deleteTarget, setDeleteTarget] = React.useState<Schema | null>(null);

  const handleExportSchema = (schema: Schema, e: React.MouseEvent) => {
    e.stopPropagation();
    const schemaEntities = entities[schema.name] || [];
    exportSchema(schema, schemaEntities);
  };

  const handleExportAll = () => {
    exportAllSchemas(schemas, entities);
  };

  const handleEditSchema = (schema: Schema) => {
    setEditingSchema(schema);
    openModal('edit-schema');
  };

  const handleDuplicateSchema = (schema: Schema) => {
    const newSchema = {
      ...schema,
      name: `${schema.name}_copy`,
      description: schema.description,
    };
    useStore.getState().addSchema(newSchema);
  };

  const handleDeleteSchema = (schema: Schema) => {
    setDeleteTarget(schema);
  };

  const confirmDelete = () => {
    if (deleteTarget) {
      useStore.getState().deleteSchema(deleteTarget.id);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Schemas</h2>
        <div className="flex items-center gap-2">
          {schemas.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={handleExportAll}
              icon={<Download className="w-4 h-4" />}
            >
              Export All
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => openModal('new-schema')}
            icon={<Plus className="w-4 h-4" />}
          >
            New Schema
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {schemas.map((schema) => {
          const entityCount = entities[schema.name]?.length || 0;
          const isActive = activeSchema === schema.id;

          return (
            <Card
              key={schema.id}
              hover
              className={`
                group transition-all duration-200
                ${isActive ? 'border-brand-primary bg-brand-primary/5' : ''}
              `}
              onClick={() => {
                setActiveSchema(schema.id);
                setEditingSchema(schema);
                setActiveView('schema-details');
              }}
            >
              <div className="flex items-center justify-between p-3">
                <div className="flex items-center gap-3">
                  <div className={`
                    p-2 rounded-lg
                    ${isActive ? 'bg-brand-primary/20' : 'bg-muted'}
                  `}>
                    <Database className={`w-4 h-4 ${isActive ? 'text-brand-secondary' : 'text-muted-foreground'}`} />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-foreground">{schema.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {schema.fields.length} fields · {entityCount} entities
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleExportSchema(schema, e)}
                    className="p-1.5 text-muted-foreground hover:text-status-positive hover:bg-status-positive/10 rounded transition-colors"
                    title="Export JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditSchema(schema);
                    }}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDuplicateSchema(schema);
                    }}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSchema(schema);
                    }}
                    className="p-1.5 text-muted-foreground hover:text-status-critical hover:bg-status-critical/10 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}

        {schemas.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Database className="w-14 h-14 mx-auto mb-4 opacity-30" />
            <p className="font-medium text-foreground">No schemas yet</p>
            <p className="text-xs mt-1 mb-4">Create your first schema to start building your data model</p>
            <Button
              size="sm"
              onClick={() => openModal('new-schema')}
              icon={<Plus className="w-4 h-4" />}
            >
              Create First Schema
            </Button>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Schema"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All associated data will be permanently lost.`}
        confirmLabel="Delete Schema"
        variant="danger"
      />
    </div>
  );
};
