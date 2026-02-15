// DataForge - Schema Form Component
import React, { useState, useEffect } from 'react';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronRight } from 'lucide-react';
import { useStore } from '../../stores/useStore';
import { Button, Input, Textarea, Modal, ModalFooter, Select, Toggle, Card, CardContent } from '../ui';
import type { Schema, SchemaField, FieldType, RelationshipType } from '../../types';
import { nanoid } from 'nanoid';

const fieldTypes: { value: FieldType; label: string }[] = [
  { value: 'string', label: 'Text (String)' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Yes/No (Boolean)' },
  { value: 'date', label: 'Date' },
  { value: 'enum', label: 'Enum (Options)' },
  { value: 'reference', label: 'Reference (Relationship)' },
  { value: 'object', label: 'Nested Object' },
  { value: 'array', label: 'List (Array)' },
];

const primitiveTypes: { value: FieldType; label: string }[] = [
  { value: 'string', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Yes/No' },
];

const relationshipTypes: { value: RelationshipType; label: string }[] = [
  { value: 'one-to-one', label: 'One to One' },
  { value: 'one-to-many', label: 'One to Many' },
  { value: 'many-to-one', label: 'Many to One' },
  { value: 'many-to-many', label: 'Many to Many' },
];

interface NestedFieldEditorProps {
  field: SchemaField;
  onChange: (field: SchemaField) => void;
  onDelete: () => void;
  depth?: number;
}

const NestedFieldEditor: React.FC<NestedFieldEditorProps> = ({ field, onChange, onDelete, depth = 0 }) => {
  const { schemas } = useStore();
  const otherSchemas = schemas.filter(s => s.name !== 'schemas');
  const [expanded, setExpanded] = useState(true);

  const indentClass = depth === 0 ? '' : depth === 1 ? 'ml-4 border-l-2 border-amber-500/30 pl-4' : 'ml-8 border-l-2 border-amber-500/20 pl-4';

  const handleAddNestedField = () => {
    const newField: SchemaField = {
      id: nanoid(),
      name: '',
      type: 'string',
      validation: {}
    };
    onChange({
      ...field,
      fields: [...(field.fields || []), newField]
    });
  };

  const handleNestedFieldChange = (index: number, updatedField: SchemaField) => {
    const newFields = [...(field.fields || [])];
    newFields[index] = updatedField;
    onChange({ ...field, fields: newFields });
  };

  const handleNestedFieldDelete = (index: number) => {
    const newFields = (field.fields || []).filter((_, i) => i !== index);
    onChange({ ...field, fields: newFields });
  };

  const handleAddArrayItemSchema = () => {
    const newField: SchemaField = {
      id: nanoid(),
      name: '',
      type: 'string',
      validation: {}
    };
    onChange({
      ...field,
      arrayItemSchema: [...(field.arrayItemSchema || []), newField]
    });
  };

  const handleArrayItemSchemaChange = (index: number, updatedField: SchemaField) => {
    const newSchema = [...(field.arrayItemSchema || [])];
    newSchema[index] = updatedField;
    onChange({ ...field, arrayItemSchema: newSchema });
  };

  const handleArrayItemSchemaDelete = (index: number) => {
    const newSchema = (field.arrayItemSchema || []).filter((_, i) => i !== index);
    onChange({ ...field, arrayItemSchema: newSchema });
  };

  return (
    <div className={`${indentClass} mb-4 relative`}>
      {/* Visual branch for nested items */}
      {depth > 0 && (
        <div className="absolute -left-4 top-0 bottom-0 w-px bg-gradient-to-b from-amber-500/50 to-transparent" />
      )}

      <Card className={`${depth > 0 ? "bg-amber-500/[0.03] border-amber-500/20 shadow-none" : "border-border/50"} transition-all duration-300`}>
        <CardContent className="p-0">
          <div className="flex items-stretch">
            {/* Drag Handle & Selection Indicator */}
            <div className={`w-1 transition-colors ${expanded ? 'bg-amber-500/40' : 'bg-transparent'}`} />

            <div className="flex-1 p-4">
              <div className="flex items-start gap-3">
                <div className="flex items-center gap-2 mt-2">
                  {depth > 0 && (
                    <button className="text-gray-500 hover:text-amber-400 cursor-grab active:cursor-grabbing transition-colors">
                      <GripVertical className="w-4 h-4" />
                    </button>
                  )}
                  {(field.type === 'object' || field.type === 'array') && (
                    <button
                      type="button"
                      onClick={() => setExpanded(!expanded)}
                      className="p-0.5 hover:bg-amber-500/10 rounded transition-colors"
                    >
                      {expanded ? (
                        <ChevronDown className="w-4 h-4 text-amber-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-amber-500" />
                      )}
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label={depth === 0 ? "Field Name" : "Nested Field Name"}
                      value={field.name}
                      onChange={(e) => onChange({ ...field, name: e.target.value })}
                      placeholder="field_name"
                      className="font-mono text-sm"
                    />
                    <Select
                      label="Field Type"
                      value={field.type}
                      options={fieldTypes}
                      onChange={(value) => {
                        const newField = { ...field, type: value as FieldType };
                        if (value === 'object') {
                          newField.fields = field.fields || [];
                          setExpanded(true);
                        } else if (value === 'array') {
                          newField.arrayItemSchema = field.arrayItemSchema || [];
                          setExpanded(true);
                        }
                        onChange(newField);
                      }}
                    />
                  </div>

                  {expanded && (
                    <div className="animate-fade-in space-y-4">
                      {field.type === 'enum' && (
                        <Input
                          label="Enum Values (comma-separated)"
                          value={field.enumValues?.join(', ') || ''}
                          onChange={(e) => onChange({
                            ...field,
                            enumValues: e.target.value.split(',').map(v => v.trim()).filter(Boolean)
                          })}
                          placeholder="option1, option2, option3"
                        />
                      )}

                      {field.type === 'reference' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-indigo-500/5 p-3 rounded-lg border border-indigo-500/20">
                          <Select
                            label="Reference Schema"
                            value={field.referenceSchema || ''}
                            options={otherSchemas.map(s => ({ value: s.name, label: s.name }))}
                            onChange={(value) => onChange({ ...field, referenceSchema: value })}
                            placeholder="Select schema"
                          />
                          <Select
                            label="Relationship Type"
                            value={field.relationshipType || 'many-to-one'}
                            options={relationshipTypes}
                            onChange={(value) => onChange({ ...field, relationshipType: value as RelationshipType })}
                          />
                        </div>
                      )}

                      {field.type === 'object' && (
                        <div className="bg-amber-500/[0.05] border border-amber-500/10 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Nested Fields</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleAddNestedField}
                              className="text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 h-8"
                              icon={<Plus className="w-3.5 h-3.5" />}
                            >
                              Add Field
                            </Button>
                          </div>
                          {field.fields && field.fields.length > 0 ? (
                            <div className="space-y-4">
                              {field.fields.map((nestedField, index) => (
                                <NestedFieldEditor
                                  key={nestedField.id}
                                  field={nestedField}
                                  onChange={(updated) => handleNestedFieldChange(index, updated)}
                                  onDelete={() => handleNestedFieldDelete(index)}
                                  depth={depth + 1}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4 border border-dashed border-amber-500/20 rounded-lg">
                              <p className="text-xs text-gray-500">No nested fields defined</p>
                            </div>
                          )}
                        </div>
                      )}

                      {field.type === 'array' && (
                        <div className="bg-purple-500/[0.05] border border-purple-500/10 rounded-lg p-4">
                          <div className="mb-4">
                            <label className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-2 block">Array Contains</label>
                            <div className="flex gap-6">
                              <label className="flex items-center gap-2 cursor-pointer group">
                                <input
                                  type="radio"
                                  checked={!field.arrayItemSchema || field.arrayItemSchema.length === 0}
                                  onChange={() => onChange({ ...field, arrayItemSchema: undefined, arrayItemType: 'string' })}
                                  className="text-purple-400 focus:ring-purple-400/50"
                                />
                                <span className="text-sm text-gray-300 group-hover:text-purple-300 transition-colors">Primitives</span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer group">
                                <input
                                  type="radio"
                                  checked={field.arrayItemSchema && field.arrayItemSchema.length > 0}
                                  onChange={() => onChange({ ...field, arrayItemSchema: field.arrayItemSchema || [], arrayItemType: undefined })}
                                  className="text-purple-400 focus:ring-purple-400/50"
                                />
                                <span className="text-sm text-gray-300 group-hover:text-purple-300 transition-colors">Objects</span>
                              </label>
                            </div>
                          </div>

                          {field.arrayItemSchema && field.arrayItemSchema.length > 0 && (
                            <div>
                              <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Item Schema</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={handleAddArrayItemSchema}
                                  className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 h-8"
                                  icon={<Plus className="w-3.5 h-3.5" />}
                                >
                                  Add Field
                                </Button>
                              </div>
                              <div className="space-y-4">
                                {field.arrayItemSchema.map((itemField, index) => (
                                  <NestedFieldEditor
                                    key={itemField.id}
                                    field={itemField}
                                    onChange={(updated) => handleArrayItemSchemaChange(index, updated)}
                                    onDelete={() => handleArrayItemSchemaDelete(index)}
                                    depth={depth + 1}
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          {(!field.arrayItemSchema || field.arrayItemSchema.length === 0) && (
                            <div className="pt-2">
                              <Select
                                label="Primitive Type"
                                value={field.arrayItemType || 'string'}
                                options={primitiveTypes}
                                onChange={(value) => onChange({ ...field, arrayItemType: value as FieldType })}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-end gap-x-6 gap-y-4 pt-2 border-t border-border/30">
                        <Toggle
                          checked={field.validation?.required || false}
                          onChange={(checked) => onChange({
                            ...field,
                            validation: { ...field.validation, required: checked }
                          })}
                          label="Required"
                        />
                        {depth === 0 && (
                          <Toggle
                            checked={field.validation?.unique || false}
                            onChange={(checked) => onChange({
                              ...field,
                              validation: { ...field.validation, unique: checked }
                            })}
                            label="Unique"
                          />
                        )}
                        {field.type === 'number' && (
                          <div className="flex gap-3">
                            <Input
                              type="number"
                              label="Min"
                              value={field.validation?.min?.toString() || ''}
                              onChange={(e) => onChange({
                                ...field,
                                validation: { ...field.validation, min: Number(e.target.value) }
                              })}
                              className="w-24"
                            />
                            <Input
                              type="number"
                              label="Max"
                              value={field.validation?.max?.toString() || ''}
                              onChange={(e) => onChange({
                                ...field,
                                validation: { ...field.validation, max: Number(e.target.value) }
                              })}
                              className="w-24"
                            />
                          </div>
                        )}
                        {field.type === 'string' && (
                          <div className="flex gap-3">
                            <Input
                              type="number"
                              label="Min Length"
                              value={field.validation?.minLength?.toString() || ''}
                              onChange={(e) => onChange({
                                ...field,
                                validation: { ...field.validation, minLength: Number(e.target.value) }
                              })}
                              className="w-28"
                            />
                            <Input
                              type="number"
                              label="Max Length"
                              value={field.validation?.maxLength?.toString() || ''}
                              onChange={(e) => onChange({
                                ...field,
                                validation: { ...field.validation, maxLength: Number(e.target.value) }
                              })}
                              className="w-28"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {depth === 0 && (
                    <button
                      onClick={onDelete}
                      type="button"
                      className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                      title="Remove Field"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  {(!expanded && (field.type === 'object' || field.type === 'array')) && (
                    <div className="px-2 py-1 bg-amber-500/10 rounded-full">
                      <span className="text-[10px] font-bold text-amber-500 uppercase">
                        {field.type === 'object' ? `${field.fields?.length || 0} fields` : `${field.arrayItemSchema?.length || 0} items`}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

interface FieldEditorProps {
  field: SchemaField;
  onChange: (field: SchemaField) => void;
  onDelete: () => void;
}

const FieldEditor: React.FC<FieldEditorProps> = ({ field, onChange, onDelete }) => {
  return (
    <NestedFieldEditor
      field={field}
      onChange={onChange}
      onDelete={onDelete}
      depth={0}
    />
  );
};

interface SchemaFormProps {
  isEdit?: boolean;
  mode?: 'modal' | 'page';
  formId?: string;
  onCancel?: () => void;
}

export const SchemaForm: React.FC<SchemaFormProps> = ({ isEdit = false, mode = 'modal', formId, onCancel }) => {
  const { editingSchema, addSchema, updateSchema, closeModal } = useStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<SchemaField[]>([]);

  useEffect(() => {
    if (isEdit && editingSchema) {
      setName(editingSchema.name);
      setDescription(editingSchema.description || '');
      setFields(editingSchema.fields);
    } else {
      setName('');
      setDescription('');
      setFields([
        {
          id: nanoid(),
          name: 'id',
          type: 'string',
          validation: { required: true, unique: true }
        }
      ]);
    }
  }, [editingSchema, isEdit]);

  const handleAddField = () => {
    setFields([
      ...fields,
      {
        id: nanoid(),
        name: '',
        type: 'string',
        validation: {}
      }
    ]);
  };

  const handleFieldChange = (index: number, updatedField: SchemaField) => {
    const newFields = [...fields];
    newFields[index] = updatedField;
    setFields(newFields);
  };

  const handleFieldDelete = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) return;

    if (isEdit && editingSchema) {
      updateSchema(editingSchema.id, {
        name,
        description,
        fields
      });
    } else {
      addSchema({
        name: name.toLowerCase().replace(/\s+/g, '_'),
        description,
        fields
      });
    }

    if (mode === 'modal') {
      closeModal();
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      closeModal();
    }
  };

  return (
    <form id={formId} onSubmit={handleSubmit}>
      <div className="space-y-4">
        <Input
          label="Schema Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., users, posts, products"
          required
        />

        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this schema for?"
          rows={2}
        />

        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-gray-300">Fields</label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleAddField}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Field
            </Button>
          </div>

          <div className="space-y-4 pr-2">
            {fields.map((field, index) => (
              <FieldEditor
                key={field.id}
                field={field}
                onChange={(updated) => handleFieldChange(index, updated)}
                onDelete={() => handleFieldDelete(index)}
              />
            ))}

            {fields.length === 0 && (
              <div className="text-center py-12 text-gray-500 border-2 border-dashed border-border/30 rounded-xl bg-card/50">
                <p className="text-sm font-medium">No fields defined yet</p>
                <p className="text-xs mt-2 text-muted-foreground">Add fields to define your schema structure</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddField}
                  className="mt-4"
                  icon={<Plus className="w-4 h-4" />}
                >
                  Create First Field
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {mode === 'modal' && (
        <ModalFooter>
          <Button type="button" variant="secondary" onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={!name.trim() || fields.length === 0}>
            {isEdit ? 'Update Schema' : 'Create Schema'}
          </Button>
        </ModalFooter>
      )}
    </form>
  );
};
