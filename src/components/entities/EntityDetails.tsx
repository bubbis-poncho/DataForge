import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../stores/useStore';
import { Card, CardHeader, CardContent, Button, Input, Select } from '../ui';
import { EntityForm } from './EntityForm';
import { Plus, Search, FileText, Save, Trash2, Database } from 'lucide-react';
import type { Entity, Schema } from '../../types';

export const EntityDetails: React.FC = () => {
    const {
        schemas,
        activeSchema,
        setActiveSchema,
        entities,
        deleteEntity,
        setEditingEntity,
        editingEntity
    } = useStore();

    const [searchTerm, setSearchTerm] = useState('');
    const [mode, setMode] = useState<'create' | 'edit'>('create');

    // Sync mode with editingEntity
    useEffect(() => {
        if (editingEntity) {
            setMode('edit');
        } else {
            setMode('create');
        }
    }, [editingEntity]);

    const schema = schemas.find(s => s.id === activeSchema);
    const schemaEntities = useMemo(() => {
        if (!schema) return [];
        const all = entities[schema.name] || [];
        if (!searchTerm) return all;
        return all.filter(e =>
            JSON.stringify(e).toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [schema, entities, searchTerm]);

    const handleSelectEntity = (entity: Entity) => {
        setEditingEntity(entity);
    };

    const handleCreateNew = () => {
        setEditingEntity(null);
    };

    const handleDelete = () => {
        if (editingEntity && schema && confirm(`Are you sure you want to delete this entity?`)) {
            deleteEntity(schema.id, editingEntity.id);
            handleCreateNew();
        }
    };

    if (!schema) {
        return (
            <div className="flex h-full items-center justify-center gap-4 flex-col text-muted-foreground">
                <Database className="w-12 h-12 opacity-50" />
                <p>Please select a schema to view entities</p>
                <div className="flex gap-2">
                    {schemas.map(s => (
                        <Button key={s.id} variant="secondary" onClick={() => setActiveSchema(s.id)}>
                            {s.name}
                        </Button>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full gap-4">
            {/* Left Pane - List */}
            <Card className="w-1/4 min-w-[250px] flex flex-col">
                <CardHeader className="flex flex-col gap-3 py-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-foreground truncate">{schema.name}</h3>
                        <Button size="sm" onClick={handleCreateNew} icon={<Plus className="w-4 h-4" />}>
                            New
                        </Button>
                    </div>
                    <div className="flex items-center gap-2">
                        <Select
                            value={activeSchema || ''}
                            onChange={setActiveSchema}
                            options={schemas.map(s => ({ value: s.id, label: s.name }))}
                            placeholder="Switch Schema"
                            className="flex-1"
                        />
                    </div>
                    <Input
                        placeholder="Search entities..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        icon={<Search className="w-4 h-4" />}
                        className="h-9"
                    />
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-2 space-y-1">
                    {schemaEntities.map(entity => (
                        <button
                            key={entity.id}
                            onClick={() => handleSelectEntity(entity)}
                            className={`
                w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors
                ${editingEntity?.id === entity.id
                                    ? 'bg-muted text-foreground font-medium'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                                }
              `}
                        >
                            <FileText className="w-4 h-4 flex-shrink-0" />
                            <div className="flex-1 truncate">
                                <div className="text-sm truncate">
                                    {entity.name || entity.title || entity.email || entity.username || entity.id}
                                </div>
                            </div>
                        </button>
                    ))}
                    {schemaEntities.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground text-sm">
                            No entities found
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Right Pane - Form */}
            <Card className="flex-1 flex flex-col">
                <CardHeader className="flex items-center justify-between py-3 border-b border-border">
                    <div className="flex items-center gap-2">
                        <FileText className={`w-5 h-5 ${mode === 'create' ? 'text-green-500' : 'text-blue-500'}`} />
                        <h3 className="text-lg font-semibold text-foreground">
                            {mode === 'create' ? 'Create New Entity' : 'Edit Entity'}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2">
                        {mode === 'edit' && (
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={handleDelete}
                                icon={<Trash2 className="w-4 h-4" />}
                            >
                                Delete
                            </Button>
                        )}
                        <Button
                            type="submit"
                            form="entity-details-form"
                            icon={<Save className="w-4 h-4" />}
                        >
                            {mode === 'create' ? 'Create Entity' : 'Save Changes'}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-6">
                    <EntityForm
                        schema={schema}
                        entity={mode === 'edit' && editingEntity ? editingEntity : undefined}
                        onClose={() => { }} // No-op for page mode
                        mode="page"
                        formId="entity-details-form"
                    />
                </CardContent>
            </Card>
        </div>
    );
};
