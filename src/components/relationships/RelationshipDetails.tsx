import React, { useState, useEffect } from 'react';
import { useStore } from '../../stores/useStore';
import { Card, CardHeader, CardContent, Button, ConfirmDialog } from '../ui';
import { RelationshipForm } from './RelationshipForm';
import { RelationshipList } from './RelationshipList';
import { Share2, Save, Trash2, Plus } from 'lucide-react';
import type { Relationship } from '../../types';

export const RelationshipDetails: React.FC = () => {
    const { relationships, deleteRelationship, editingRelationship, setEditingRelationship } = useStore();
    const [mode, setMode] = useState<'create' | 'edit'>('create');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Sync mode with editingRelationship
    useEffect(() => {
        if (editingRelationship) {
            setMode('edit');
        } else {
            setMode('create');
        }
    }, [editingRelationship]);

    const handleSelectRelationship = (rel: Relationship) => {
        setEditingRelationship(rel);
    };

    const handleCreateNew = () => {
        setEditingRelationship(null);
    };

    const handleDelete = () => {
        if (editingRelationship) {
            deleteRelationship(editingRelationship.id);
            handleCreateNew();
        }
    };

    return (
        <div className="flex h-full gap-4">
            {/* Left Pane - List */}
            <div className="w-1/4 min-w-[300px] flex flex-col h-full">
                <RelationshipList
                    onAddClick={handleCreateNew}
                    onEditClick={handleSelectRelationship}
                    className="h-full flex flex-col"
                    selectedId={editingRelationship?.id}
                />
            </div>

            {/* Right Pane - Form */}
            <Card className="flex-1 flex flex-col">
                <CardHeader className="flex items-center justify-between py-3 border-b border-border">
                    <div className="flex items-center gap-2">
                        <Share2 className={`w-5 h-5 ${mode === 'create' ? 'text-brand-secondary' : 'text-status-info'}`} />
                        <h3 className="text-lg font-semibold text-foreground">
                            {mode === 'create' ? 'Create New Relationship' : 'Edit Relationship'}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2">
                        {mode === 'edit' && (
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setShowDeleteConfirm(true)}
                                icon={<Trash2 className="w-4 h-4" />}
                            >
                                Delete
                            </Button>
                        )}
                        <Button
                            type="submit"
                            form="relationship-details-form"
                            icon={<Save className="w-4 h-4" />}
                        >
                            {mode === 'create' ? 'Create' : 'Save Changes'}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-6">
                    <RelationshipForm
                        relationship={mode === 'edit' && editingRelationship ? editingRelationship : undefined}
                        onClose={() => { }} // No-op for page mode
                        mode="page"
                        formId="relationship-details-form"
                    />
                </CardContent>
            </Card>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                onConfirm={handleDelete}
                title="Delete Relationship"
                message="Are you sure you want to delete this relationship? This action cannot be undone."
                confirmLabel="Delete"
                variant="danger"
            />
        </div>
    );
};
