import React from 'react';
import { useStore } from '../../stores/useStore';
import { Card, CardHeader, Button, Badge } from '../ui';
import { Plus, Trash2, Database } from 'lucide-react';

interface RelationshipListProps {
    onAddClick: () => void;
    onEditClick?: (relationship: any) => void;
    className?: string;
    selectedId?: string;
}

// Visual cardinality connector
const CardinalityConnector: React.FC<{ type: string }> = ({ type }) => {
    const getSymbols = () => {
        switch (type) {
            case 'one-to-one': return { left: '1', right: '1' };
            case 'one-to-many': return { left: '1', right: '*' };
            case 'many-to-one': return { left: '*', right: '1' };
            case 'many-to-many': return { left: '*', right: '*' };
            default: return { left: '?', right: '?' };
        }
    };

    const { left, right } = getSymbols();

    return (
        <div className="flex items-center gap-1.5 mx-1">
            <span className="text-xs font-bold text-brand-secondary bg-brand-primary/10 w-5 h-5 rounded-full flex items-center justify-center">
                {left}
            </span>
            <div className="flex items-center">
                <div className="w-4 h-px bg-muted-foreground/40" />
                <svg width="6" height="8" viewBox="0 0 6 8" className="text-muted-foreground/40">
                    <path d="M0 0 L6 4 L0 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
            </div>
            <span className="text-xs font-bold text-brand-secondary bg-brand-primary/10 w-5 h-5 rounded-full flex items-center justify-center">
                {right}
            </span>
        </div>
    );
};

// Cardinality type color mapping
const typeColors: Record<string, string> = {
    'one-to-one': 'border-l-status-info',
    'one-to-many': 'border-l-brand-accent',
    'many-to-one': 'border-l-status-warning',
    'many-to-many': 'border-l-pink-500',
};

export const RelationshipList: React.FC<RelationshipListProps> = ({ onAddClick, onEditClick, className, selectedId }) => {
    const { relationships, schemas, deleteRelationship } = useStore();

    const getSchemaName = (id: string) => {
        const schema = schemas.find(s => s.id === id);
        return schema?.name || id;
    };

    return (
        <Card className={className}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-foreground">Relationships</h2>
                        <p className="text-sm text-muted-foreground">{relationships.length} relationships defined</p>
                    </div>
                    <Button size="sm" onClick={onAddClick} icon={<Plus className="w-4 h-4" />}>
                        Add Relationship
                    </Button>
                </div>
            </CardHeader>
            <div className="divide-y divide-border">
                {relationships.map((rel) => (
                    <div
                        key={rel.id}
                        className={`px-5 py-3.5 flex items-center justify-between transition-all duration-200 cursor-pointer border-l-4
                            ${typeColors[rel.type] || 'border-l-transparent'}
                            ${selectedId === rel.id
                                ? 'bg-brand-primary/5 shadow-inner'
                                : 'hover:bg-muted/50'
                            }
                        `}
                        onClick={() => onEditClick && onEditClick(rel)}
                    >
                        <div className="flex items-center gap-2">
                            {/* Source schema */}
                            <div className="flex items-center gap-1.5 bg-muted/50 rounded-md px-2.5 py-1">
                                <Database className="w-3.5 h-3.5 text-status-info" />
                                <span className="text-sm font-medium text-foreground">{getSchemaName(rel.sourceSchema)}</span>
                                <span className="text-xs text-muted-foreground">.{rel.sourceField}</span>
                            </div>

                            {/* Visual cardinality connector */}
                            <CardinalityConnector type={rel.type} />

                            {/* Target schema */}
                            <div className="flex items-center gap-1.5 bg-muted/50 rounded-md px-2.5 py-1">
                                <Database className="w-3.5 h-3.5 text-pink-500" />
                                <span className="text-sm font-medium text-foreground">{getSchemaName(rel.targetSchema)}</span>
                                <span className="text-xs text-muted-foreground">.{rel.targetField}</span>
                            </div>

                            {/* Type badge */}
                            <Badge variant="default" className="ml-1">
                                {rel.type}
                            </Badge>
                        </div>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                deleteRelationship(rel.id);
                            }}
                            className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ))}
                {relationships.length === 0 && (
                    <div className="px-5 py-12 text-center text-muted-foreground">
                        <Database className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="font-medium">No relationships yet</p>
                        <p className="text-xs mt-1 mb-4">Connect your schemas to define how your data relates</p>
                        <Button size="sm" onClick={onAddClick} icon={<Plus className="w-4 h-4" />}>
                            Create First Relationship
                        </Button>
                    </div>
                )}
            </div>
        </Card>
    );
};
