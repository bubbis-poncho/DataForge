import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../stores/useStore';
import { Button, Select, Modal, ModalFooter } from '../ui';
import { AlertTriangle, Info } from 'lucide-react';
import type { Relationship } from '../../types';

interface RelationshipFormProps {
    relationship?: Relationship;
    onClose: () => void;
    mode?: 'modal' | 'page';
    formId?: string;
    defaultSourceSchema?: string;
    defaultTargetSchema?: string;
}

export const RelationshipForm: React.FC<RelationshipFormProps> = ({
    relationship,
    onClose,
    mode = 'modal',
    formId,
    defaultSourceSchema,
    defaultTargetSchema
}) => {
    const { schemas, entities, relationships, addRelationship, updateRelationship } = useStore();
    const [sourceSchema, setSourceSchema] = useState('');
    const [targetSchema, setTargetSchema] = useState('');
    const [sourceField, setSourceField] = useState('');
    const [targetField, setTargetField] = useState('');
    const [type, setType] = useState<'one-to-one' | 'one-to-many' | 'many-to-one' | 'many-to-many'>('many-to-one');

    useEffect(() => {
        if (relationship) {
            setSourceSchema(schemas.find(s => s.name === relationship.sourceSchema)?.id || '');
            setTargetSchema(schemas.find(s => s.name === relationship.targetSchema)?.id || '');
            setSourceField(relationship.sourceField);
            setTargetField(relationship.targetField);
            setType(relationship.type);
        } else {
            setSourceSchema(defaultSourceSchema || '');
            setTargetSchema(defaultTargetSchema || '');
            setSourceField('');
            setTargetField('');
            setType('many-to-one');
        }
    }, [relationship, schemas, defaultSourceSchema, defaultTargetSchema]);

    const sourceSchemaObj = schemas.find(s => s.id === sourceSchema);
    const targetSchemaObj = schemas.find(s => s.id === targetSchema);

    // --- Validation & Conflict Detection ---
    const validationWarnings = useMemo(() => {
        const warnings: { type: 'error' | 'warning' | 'info'; message: string }[] = [];

        if (!sourceSchema || !targetSchema || !sourceField || !targetField) return warnings;

        // Duplicate detection
        const isDuplicate = relationships.some(r =>
            r.id !== relationship?.id &&
            r.sourceSchema === (sourceSchemaObj?.name || '') &&
            r.targetSchema === (targetSchemaObj?.name || '') &&
            r.sourceField === sourceField &&
            r.targetField === targetField
        );
        if (isDuplicate) {
            warnings.push({ type: 'error', message: 'This exact relationship already exists' });
        }

        // Self-referencing (not necessarily bad, but worth noting)
        if (sourceSchema === targetSchema) {
            warnings.push({ type: 'info', message: 'Self-referencing relationship detected' });
        }

        // Field type mismatch check
        const srcField = sourceSchemaObj?.fields.find(f => f.name === sourceField);
        const tgtField = targetSchemaObj?.fields.find(f => f.name === targetField);
        if (srcField && tgtField && srcField.type !== tgtField.type) {
            warnings.push({
                type: 'warning',
                message: `Field type mismatch: source "${sourceField}" is ${srcField.type}, target "${targetField}" is ${tgtField.type}`
            });
        }

        // Circular reference detection (simple: A→B and B→A)
        const hasReverse = relationships.some(r =>
            r.id !== relationship?.id &&
            r.sourceSchema === (targetSchemaObj?.name || '') &&
            r.targetSchema === (sourceSchemaObj?.name || '')
        );
        if (hasReverse) {
            warnings.push({
                type: 'info',
                message: `A reverse relationship already exists (${targetSchemaObj?.name} → ${sourceSchemaObj?.name})`
            });
        }

        return warnings;
    }, [sourceSchema, targetSchema, sourceField, targetField, relationships, relationship, sourceSchemaObj, targetSchemaObj]);

    // --- Impact Preview ---
    const impactPreview = useMemo(() => {
        if (!sourceSchemaObj || !targetSchemaObj || !sourceField || !targetField) return null;

        const srcEntities = entities[sourceSchemaObj.name] || [];
        const tgtEntities = entities[targetSchemaObj.name] || [];

        // Count matches
        const sourceValues = new Set(srcEntities.map(e => String(e[sourceField] ?? '')).filter(Boolean));
        const targetValues = new Set(tgtEntities.map(e => String(e[targetField] ?? '')).filter(Boolean));

        const matchedValues = [...sourceValues].filter(v => targetValues.has(v));
        const orphanedSource = [...sourceValues].filter(v => !targetValues.has(v));
        const orphanedTarget = [...targetValues].filter(v => !sourceValues.has(v));

        // Natural language description
        const desc = (() => {
            switch (type) {
                case 'one-to-one':
                    return `Each "${sourceSchemaObj.name}" has exactly one "${targetSchemaObj.name}", and vice versa`;
                case 'one-to-many':
                    return `Each "${sourceSchemaObj.name}" can have many "${targetSchemaObj.name}" records`;
                case 'many-to-one':
                    return `Each "${targetSchemaObj.name}" can have many "${sourceSchemaObj.name}" records`;
                case 'many-to-many':
                    return `"${sourceSchemaObj.name}" and "${targetSchemaObj.name}" can have many connections`;
                default:
                    return '';
            }
        })();

        return {
            description: desc,
            sourceCount: srcEntities.length,
            targetCount: tgtEntities.length,
            matchedCount: matchedValues.length,
            orphanedSourceCount: orphanedSource.length,
            orphanedTargetCount: orphanedTarget.length,
        };
    }, [sourceSchemaObj, targetSchemaObj, sourceField, targetField, type, entities]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!sourceSchema || !targetSchema || !sourceField || !targetField) return;

        // Block submit if there are errors
        if (validationWarnings.some(w => w.type === 'error')) return;

        const relData = {
            sourceSchema: sourceSchemaObj?.name || '',
            sourceField,
            targetSchema: targetSchemaObj?.name || '',
            targetField,
            type,
        };

        if (relationship) {
            updateRelationship(relationship.id, relData);
        } else {
            addRelationship(relData);
        }

        onClose();
        if (!relationship) {
            setSourceSchema('');
            setTargetSchema('');
            setSourceField('');
            setTargetField('');
        }
    };

    const formContent = (
        <form id={formId} onSubmit={handleSubmit} className={mode === 'modal' ? "space-y-4" : "space-y-6"}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                    label="Source Schema"
                    value={sourceSchema}
                    onChange={(val) => {
                        setSourceSchema(val);
                        setSourceField('');
                    }}
                    options={schemas.map(s => ({ value: s.id, label: s.name }))}
                    placeholder="Select schema"
                />
                <Select
                    label="Target Schema"
                    value={targetSchema}
                    onChange={(val) => {
                        setTargetSchema(val);
                        setTargetField('');
                    }}
                    options={schemas.map(s => ({ value: s.id, label: s.name }))}
                    placeholder="Select schema"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                    label="Source Field"
                    value={sourceField}
                    onChange={setSourceField}
                    options={sourceSchemaObj?.fields.map(f => ({ value: f.name, label: `${f.name} (${f.type})` })) || []}
                    placeholder="Select field"
                    disabled={!sourceSchema}
                />
                <Select
                    label="Target Field"
                    value={targetField}
                    onChange={setTargetField}
                    options={targetSchemaObj?.fields.map(f => ({ value: f.name, label: `${f.name} (${f.type})` })) || []}
                    placeholder="Select field"
                    disabled={!targetSchema}
                />
            </div>

            <Select
                label="Relationship Type"
                value={type}
                onChange={(v) => setType(v as typeof type)}
                options={[
                    { value: 'one-to-one', label: 'One to One (1:1)' },
                    { value: 'one-to-many', label: 'One to Many (1:*)' },
                    { value: 'many-to-one', label: 'Many to One (*:1)' },
                    { value: 'many-to-many', label: 'Many to Many (*:*)' },
                ]}
            />

            {/* Validation Warnings */}
            {validationWarnings.length > 0 && (
                <div className="space-y-2">
                    {validationWarnings.map((w, i) => (
                        <div
                            key={i}
                            className={`flex items-start gap-2 px-3 py-2 rounded-md text-sm ${w.type === 'error'
                                ? 'bg-status-critical/10 text-status-critical border border-status-critical/20'
                                : w.type === 'warning'
                                    ? 'bg-status-warning/10 text-status-warning border border-status-warning/20'
                                    : 'bg-status-info/10 text-status-info border border-status-info/20'
                                }`}
                        >
                            {w.type === 'error' ? <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" /> :
                                w.type === 'warning' ? <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" /> :
                                    <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                            <span>{w.message}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Impact Preview */}
            {impactPreview && (
                <div className="bg-muted/30 border border-border rounded-md p-4 space-y-3">
                    <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-status-info" />
                        <span className="text-sm font-medium text-foreground">Impact Preview</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{impactPreview.description}</p>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="text-center p-2 bg-card rounded-md border border-border">
                            <p className="text-lg font-semibold text-foreground">{impactPreview.matchedCount}</p>
                            <p className="text-xs text-muted-foreground">Matched values</p>
                        </div>
                        <div className="text-center p-2 bg-card rounded-md border border-border">
                            <p className="text-lg font-semibold text-foreground">{impactPreview.sourceCount}</p>
                            <p className="text-xs text-muted-foreground">{sourceSchemaObj?.name} records</p>
                        </div>
                        <div className="text-center p-2 bg-card rounded-md border border-border">
                            <p className="text-lg font-semibold text-foreground">{impactPreview.targetCount}</p>
                            <p className="text-xs text-muted-foreground">{targetSchemaObj?.name} records</p>
                        </div>
                    </div>
                    {(impactPreview.orphanedSourceCount > 0 || impactPreview.orphanedTargetCount > 0) && (
                        <div className="flex items-center gap-2 text-xs text-status-warning">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>
                                {impactPreview.orphanedSourceCount > 0 && `${impactPreview.orphanedSourceCount} unmatched in ${sourceSchemaObj?.name}`}
                                {impactPreview.orphanedSourceCount > 0 && impactPreview.orphanedTargetCount > 0 && ' · '}
                                {impactPreview.orphanedTargetCount > 0 && `${impactPreview.orphanedTargetCount} unmatched in ${targetSchemaObj?.name}`}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {mode === 'modal' && (
                <ModalFooter>
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" disabled={validationWarnings.some(w => w.type === 'error')}>
                        {relationship ? 'Update' : 'Create'}
                    </Button>
                </ModalFooter>
            )}
        </form>
    );

    if (mode === 'modal') {
        return (
            <Modal
                isOpen={true}
                onClose={onClose}
                title={relationship ? "Edit Relationship" : "Create Relationship"}
                size="lg"
            >
                {formContent}
            </Modal>
        );
    }

    return formContent;
};
