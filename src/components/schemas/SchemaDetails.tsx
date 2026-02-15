import React, { useState, useEffect } from 'react';
import { useStore } from '../../stores/useStore';
import { Card, CardHeader, CardContent, Button, Input } from '../ui';
import { SchemaForm } from './SchemaForm';
import { Plus, Search, Database, Save, Trash2 } from 'lucide-react';
import type { Schema } from '../../types';

export const SchemaDetails: React.FC = () => {
    const { schemas, deleteSchema, setEditingSchema, editingSchema } = useStore();
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredSchemas, setFilteredSchemas] = useState<Schema[]>(schemas);
    const [mode, setMode] = useState<'create' | 'edit'>('create');

    useEffect(() => {
        setFilteredSchemas(
            schemas.filter(s =>
                s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (s.description?.toLowerCase().includes(searchTerm.toLowerCase()))
            )
        );
    }, [schemas, searchTerm]);

    useEffect(() => {
        if (editingSchema) {
            setMode('edit');
        } else {
            setMode('create');
        }
    }, [editingSchema]);

    const handleSelectSchema = (schema: Schema) => {
        setEditingSchema(schema);
    };

    const handleCreateNew = () => {
        setEditingSchema(null);
    };

    const handleDelete = () => {
        if (editingSchema && confirm(`Are you sure you want to delete "${editingSchema.name}"?`)) {
            deleteSchema(editingSchema.id);
            handleCreateNew();
        }
    };

    return (
        <div className="flex h-full gap-4">
            {/* Left Pane - List */}
            <Card className="w-1/4 min-w-[250px] flex flex-col">
                <CardHeader className="flex flex-col gap-3 py-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-foreground">Schemas</h3>
                        <Button size="sm" onClick={handleCreateNew} icon={<Plus className="w-4 h-4" />}>
                            New
                        </Button>
                    </div>
                    <Input
                        placeholder="Search schemas..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        icon={<Search className="w-4 h-4" />}
                        className="h-9"
                    />
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-2 space-y-1">
                    {filteredSchemas.map(schema => (
                        <button
                            key={schema.id}
                            onClick={() => handleSelectSchema(schema)}
                            className={`
                w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors
                ${editingSchema?.id === schema.id
                                    ? 'bg-muted text-foreground font-medium'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                                }
              `}
                        >
                            <Database className="w-4 h-4 flex-shrink-0" />
                            <div className="flex-1 truncate">
                                <div className="text-sm truncate">{schema.name}</div>
                                {schema.description && (
                                    <div className="text-xs text-muted-foreground truncate opacity-70">{schema.description}</div>
                                )}
                            </div>
                        </button>
                    ))}
                    {filteredSchemas.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground text-sm">
                            No schemas found
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Right Pane - Form */}
            <Card className="flex-1 flex flex-col">
                <CardHeader className="flex items-center justify-between py-3 border-b border-border">
                    <div className="flex items-center gap-2">
                        <Database className={`w-5 h-5 ${mode === 'create' ? 'text-green-500' : 'text-blue-500'}`} />
                        <h3 className="text-lg font-semibold text-foreground">
                            {mode === 'create' ? 'Create New Schema' : `Edit: ${editingSchema?.name}`}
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
                            form="schema-details-form"
                            icon={<Save className="w-4 h-4" />}
                        >
                            {mode === 'create' ? 'Create Schema' : 'Save Changes'}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-6">
                    <SchemaForm
                        isEdit={mode === 'edit'}
                        mode="page"
                        formId="schema-details-form"
                        onCancel={() => { }} // No cancel action in page mode
                    />
                </CardContent>
            </Card>
        </div>
    );
};
