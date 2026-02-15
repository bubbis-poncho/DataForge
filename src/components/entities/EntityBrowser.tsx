// DataForge - Entity Browser Component
import React, { useState, useMemo } from 'react';
import { Plus, Search, Filter, Trash2, Copy, Edit, Download, Upload } from 'lucide-react';
import { useStore } from '../../stores/useStore';
import { Button, Input, Table, Pagination, Card, Badge, Select, ConfirmDialog } from '../ui';
import { EntityForm } from './EntityForm';
import type { Entity, Schema, FilterCondition } from '../../types';

export const EntityBrowser: React.FC = () => {
  const {
    schemas,
    activeSchema,
    entities,
    searchQuery,
    setSearchQuery,
    sort,
    setSort,
    pagination,
    setPagination,
    selectedEntities,
    setSelectedEntities,
    toggleEntitySelection,
    deleteEntity,
    duplicateEntity,
    deleteMultipleEntities,
    openModal,
    setEditingEntity,
    getFilteredEntities,
    setActiveView,
  } = useStore();

  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterCondition[]>([]);
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => { } });

  const schema = schemas.find(s => s.id === activeSchema);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allEntities = useMemo(() => getFilteredEntities(activeSchema || ''), [activeSchema, searchQuery, filters, sort, entities, schemas]);

  // Apply pagination
  const paginatedEntities = useMemo(() => {
    const start = (pagination.page - 1) * pagination.pageSize;
    return allEntities.slice(start, start + pagination.pageSize);
  }, [allEntities, pagination.page, pagination.pageSize]);

  // Update total when entities change
  React.useEffect(() => {
    setPagination({ total: allEntities.length });
  }, [allEntities.length, setPagination]);

  const handleSort = (column: string) => {
    if (sort?.field === column) {
      setSort(sort.direction === 'asc' ? { field: column, direction: 'desc' } : null);
    } else {
      setSort({ field: column, direction: 'asc' });
    }
  };

  const handleSelectAll = () => {
    if (selectedEntities.length === paginatedEntities.length) {
      setSelectedEntities([]);
    } else {
      setSelectedEntities(paginatedEntities.map(e => e.id));
    }
  };

  const handleEditEntity = (entity: Entity) => {
    setEditingEntity(entity);
    setActiveView('entity-details');
  };

  const handleDeleteEntity = (entity: Entity) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Entity',
      message: 'Are you sure you want to delete this entity? This action cannot be undone.',
      onConfirm: () => deleteEntity(activeSchema!, entity.id),
    });
  };

  const handleDuplicateEntity = (entity: Entity) => {
    duplicateEntity(activeSchema!, entity.id);
  };

  const handleBulkDelete = () => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Selected',
      message: `Are you sure you want to delete ${selectedEntities.length} entities? This action cannot be undone.`,
      onConfirm: () => deleteMultipleEntities(activeSchema!, selectedEntities),
    });
  };

  const handleExport = () => {
    const data = JSON.stringify(allEntities, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${schema?.name || 'data'}_export.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = useMemo(() => {
    if (!schema) return [];

    return schema.fields.map(field => ({
      key: field.name,
      header: field.name,
      sortable: true,
      render: (entity: Entity) => {
        const value = entity[field.name];

        if (field.type === 'boolean') {
          return (
            <Badge variant={value ? 'success' : 'default'}>
              {value ? 'Yes' : 'No'}
            </Badge>
          );
        }

        if (field.type === 'reference' && field.referenceSchema) {
          const refEntities = entities[field.referenceSchema] || [];
          const refEntity = refEntities.find(e => e.id === value);
          return refEntity ? (
            <span className="text-primary">{refEntity.name || refEntity.title || refEntity.id}</span>
          ) : (
            <span className="text-muted-foreground">-</span>
          );
        }

        if (field.type === 'enum' && field.enumValues) {
          return <Badge variant="info">{String(value)}</Badge>;
        }

        if (field.type === 'date' && value) {
          return new Date(String(value)).toLocaleDateString();
        }

        // Handle object and array types - display as formatted JSON
        if ((field.type === 'object' || field.type === 'array') && value) {
          try {
            const parsed = JSON.parse(String(value));
            const preview = typeof parsed === 'object' ? JSON.stringify(parsed).slice(0, 50) : String(parsed);
            return (
              <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
                {preview}{JSON.stringify(parsed).length > 50 ? '...' : ''}
              </span>
            );
          } catch {
            return String(value ?? '-');
          }
        }

        return String(value ?? '-');
      }
    }));
  }, [schema, entities]);

  if (!schema) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-muted-foreground">
        <p className="text-lg mb-2">No schema selected</p>
        <p className="text-sm">Select a schema from the sidebar to view entities</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground capitalize">{schema.name}</h2>
          <p className="text-sm text-muted-foreground">{schema.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExport}
            icon={<Download className="w-4 h-4" />}
          >
            Export
          </Button>
          <Button
            onClick={() => openModal('new-entity')}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Entity
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <Input
              placeholder="Search all fields..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search className="w-4 h-4" />}
            />
          </div>
          <Button
            variant={showFilters ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            icon={<Filter className="w-4 h-4" />}
          >
            Filters
          </Button>
        </div>

        {selectedEntities.length > 0 && (
          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border">
            <span className="text-sm text-muted-foreground">
              {selectedEntities.length} selected
            </span>
            <Button
              variant="danger"
              size="sm"
              onClick={handleBulkDelete}
              icon={<Trash2 className="w-4 h-4" />}
            >
              Delete Selected
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedEntities([])}
            >
              Clear Selection
            </Button>
          </div>
        )}
      </Card>

      {/* Table */}
      <Card>
        <Table
          data={paginatedEntities}
          columns={columns}
          sortColumn={sort?.field}
          sortDirection={sort?.direction}
          onSort={handleSort}
          onRowClick={handleEditEntity}
          selectedRows={selectedEntities}
          onSelectRow={toggleEntitySelection}
          onSelectAll={handleSelectAll}
          emptyMessage={`No entities in ${schema.name}`}
        />
        <Pagination
          currentPage={pagination.page}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onPageChange={(page) => setPagination({ page })}
          onPageSizeChange={(size) => setPagination({ pageSize: size, page: 1 })}
        />
      </Card>

      {/* Entity Form Modal */}
      {useStore.getState().modalOpen === 'new-entity' && (
        <EntityForm schema={schema} onClose={() => useStore.getState().closeModal()} />
      )}
      {useStore.getState().modalOpen === 'edit-entity' && (
        <EntityForm
          schema={schema}
          entity={useStore.getState().editingEntity || undefined}
          onClose={() => useStore.getState().closeModal()}
        />
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
};
