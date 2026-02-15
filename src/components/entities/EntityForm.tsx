// DataForge - Entity Form Component
import React, { useState, useEffect, useMemo } from 'react';
import { Modal, ModalFooter, Input, Textarea, Select, MultiSelect, Toggle, Button, Badge, Card, CardContent } from '../ui';
import { useStore } from '../../stores/useStore';
import type { Entity, Schema, SchemaField, RelationshipType } from '../../types';
import { nanoid } from 'nanoid';
import { Link, ExternalLink, ArrowRight, Users, Plus, X, ChevronDown, ChevronRight } from 'lucide-react';

interface EntityFormProps {
  schema: Schema;
  entity?: Entity;
  onClose: () => void;
  mode?: 'modal' | 'page';
  formId?: string;
}

// Recursive component to render nested fields
interface NestedFieldRendererProps {
  field: SchemaField;
  value: unknown;
  onChange: (value: unknown) => void;
  path?: string;
  errors?: Record<string, string>;
}

const NestedFieldRenderer: React.FC<NestedFieldRendererProps> = ({ field, value, onChange, path = '', errors = {} }) => {
  const [expanded, setExpanded] = React.useState(true);
  const errorKey = path ? `${path}.${field.name}` : field.name;
  const error = errors[errorKey];

  // Parse the value if it's a string (for backward compatibility with raw JSON)
  const parseValue = (val: unknown): unknown => {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return val;
      }
    }
    return val;
  };

  const getNestedValue = (obj: Record<string, unknown>, key: string): unknown => {
    return obj[key];
  };

  const setNestedValue = (obj: Record<string, unknown>, key: string, val: unknown): Record<string, unknown> => {
    return { ...obj, [key]: val };
  };

  switch (field.type) {
    case 'string':
      return (
        <Input
          label={field.name}
          value={String(value || '')}
          onChange={(e) => onChange(e.target.value)}
          error={error}
        />
      );

    case 'number':
      return (
        <Input
          type="number"
          label={field.name}
          value={value?.toString() || ''}
          onChange={(e) => onChange(Number(e.target.value))}
          error={error}
        />
      );

    case 'boolean':
      return (
        <Toggle
          checked={Boolean(value)}
          onChange={(checked) => onChange(checked)}
          label={field.name}
        />
      );

    case 'date':
      return (
        <Input
          type="date"
          label={field.name}
          value={String(value || '')}
          onChange={(e) => onChange(e.target.value)}
          error={error}
        />
      );

    case 'enum':
      return (
        <Select
          label={field.name}
          value={String(value || '')}
          onChange={(val) => onChange(val)}
          options={(field.enumValues || []).map(v => ({ value: v, label: v }))}
          placeholder="Select an option"
          error={error}
        />
      );

    case 'object': {
      const objectValue = parseValue(value) as Record<string, unknown> || {};

      return (
        <div className="bg-amber-500/[0.03] border border-amber-500/10 rounded-lg overflow-hidden transition-all duration-300">
          <div
            className="flex items-center justify-between p-3 cursor-pointer hover:bg-amber-500/5 group"
            onClick={() => setExpanded(!expanded)}
          >
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-500/10 rounded-md">
                <ChevronDown className={`w-3.5 h-3.5 text-amber-500 transition-transform duration-300 ${expanded ? '' : '-rotate-90'}`} />
              </div>
              <div className="flex flex-col">
                <label className="text-sm font-semibold text-amber-300 group-hover:text-amber-200 transition-colors">{field.name}</label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-amber-500 opacity-60">{'{}'} Object</span>
                  {!expanded && (
                    <span className="text-[10px] text-amber-500/50">
                      • {field.fields?.length || 0} fields
                    </span>
                  )}
                </div>
              </div>
            </div>
            {error && <span className="text-[10px] text-status-critical font-medium">{error}</span>}
          </div>

          {expanded && (
            <div className="p-4 pt-0 animate-fade-in">
              {field.fields && field.fields.length > 0 ? (
                <div className="space-y-4 pl-3 border-l-2 border-amber-500/20 py-2">
                  {field.fields.map((nestedField) => (
                    <NestedFieldRenderer
                      key={nestedField.id}
                      field={nestedField}
                      value={getNestedValue(objectValue, nestedField.name)}
                      onChange={(newValue) => onChange(setNestedValue(objectValue, nestedField.name, newValue))}
                      path={errorKey}
                      errors={errors}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-2">
                  <Textarea
                    value={typeof value === 'string' ? value : JSON.stringify(objectValue, null, 2)}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder='{"key": "value"}'
                    rows={3}
                    className="font-mono text-xs"
                    error={error}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    case 'array': {
      const arrayValue = parseValue(value) as unknown[] || [];
      const isArrayOfObjects = field.arrayItemSchema && field.arrayItemSchema.length > 0;

      return (
        <div className="bg-purple-500/[0.03] border border-purple-500/10 rounded-lg overflow-hidden transition-all duration-300">
          <div
            className="flex items-center justify-between p-3 cursor-pointer hover:bg-purple-500/5 group"
            onClick={() => setExpanded(!expanded)}
          >
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-purple-500/10 rounded-md">
                <ChevronDown className={`w-3.5 h-3.5 text-purple-500 transition-transform duration-300 ${expanded ? '' : '-rotate-90'}`} />
              </div>
              <div className="flex flex-col">
                <label className="text-sm font-semibold text-purple-300 group-hover:text-purple-200 transition-colors">{field.name}</label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-purple-500 opacity-60">{'[]'} Array</span>
                  <span className="text-[10px] text-purple-500/50">
                    • {arrayValue.length} items
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {error && <span className="text-[10px] text-status-critical font-medium">{error}</span>}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(true);
                  if (isArrayOfObjects && field.arrayItemSchema) {
                    const emptyObj: Record<string, unknown> = {};
                    field.arrayItemSchema.forEach(f => {
                      emptyObj[f.name] = f.type === 'string' ? '' : f.type === 'number' ? 0 : f.type === 'boolean' ? false : '';
                    });
                    onChange([...arrayValue, emptyObj]);
                  } else {
                    onChange([...arrayValue, '']);
                  }
                }}
                className="h-7 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
                icon={<Plus className="w-3 h-3" />}
              >
                Add Item
              </Button>
            </div>
          </div>

          {expanded && (
            <div className="p-4 pt-0 animate-fade-in">
              {arrayValue.length > 0 ? (
                <div className="space-y-3 mt-2">
                  {arrayValue.map((item, index) => (
                    <div key={index} className="bg-card/40 rounded-lg p-3 border border-border/30 relative group/item">
                      <div className="flex items-center justify-between mb-3 border-b border-border/20 pb-2">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Entry #{index + 1}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const newArray = arrayValue.filter((_, i) => i !== index);
                            onChange(newArray);
                          }}
                          className="p-1 px-2 text-muted-foreground hover:text-status-critical hover:bg-status-critical/10 rounded transition-all text-[10px] font-semibold flex items-center gap-1"
                        >
                          <X className="w-3 h-3" />
                          Remove
                        </button>
                      </div>

                      {isArrayOfObjects && field.arrayItemSchema ? (
                        <div className="space-y-4 pl-3 border-l-2 border-purple-500/20 py-1">
                          {field.arrayItemSchema.map((itemField) => {
                            const itemObj = item as Record<string, unknown>;
                            return (
                              <NestedFieldRenderer
                                key={itemField.id}
                                field={itemField}
                                value={itemObj[itemField.name]}
                                onChange={(newValue) => {
                                  const newItem = { ...itemObj, [itemField.name]: newValue };
                                  const newArray = [...arrayValue];
                                  newArray[index] = newItem;
                                  onChange(newArray);
                                }}
                                path={`${errorKey}[${index}]`}
                                errors={errors}
                              />
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex-1">
                          <Input
                            type={field.arrayItemType === 'number' ? 'number' : 'text'}
                            label=""
                            value={String(item)}
                            onChange={(e) => {
                              const newArray = [...arrayValue];
                              newArray[index] = field.arrayItemType === 'number' ? Number(e.target.value) : e.target.value;
                              onChange(newArray);
                            }}
                            placeholder={`Enter ${field.arrayItemType || 'text'} value`}
                            className="bg-background/40"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 border-2 border-dashed border-purple-500/10 rounded-lg mt-2">
                  <p className="text-xs text-gray-500">No entries yet.</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (isArrayOfObjects && field.arrayItemSchema) {
                        const emptyObj: Record<string, unknown> = {};
                        field.arrayItemSchema.forEach(f => {
                          emptyObj[f.name] = f.type === 'string' ? '' : f.type === 'number' ? 0 : f.type === 'boolean' ? false : '';
                        });
                        onChange([...arrayValue, emptyObj]);
                      } else {
                        onChange([...arrayValue, '']);
                      }
                    }}
                    className="mt-2 text-purple-400"
                  >
                    Add the first one
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    default:
      return (
        <Input
          label={field.name}
          value={String(value || '')}
          onChange={(e) => onChange(e.target.value)}
          error={error}
        />
      );
  }
};

export const EntityForm: React.FC<EntityFormProps> = ({ schema, entity, onClose, mode = 'modal', formId }) => {
  const { addEntity, updateEntity, entities, relationships, setActiveSchema, openModal, setEditingEntity, setActiveView } = useStore();
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Find entities that reference this entity (incoming relationships)
  const relatedEntities = useMemo(() => {
    if (!entity?.id) return [];

    const related: { schemaName: string; entities: Entity[]; fieldName: string }[] = [];

    relationships.forEach(rel => {
      if (rel.targetSchema === schema.name && rel.targetField) {
        const sourceEntities = entities[rel.sourceSchema] || [];
        const referencing = sourceEntities.filter(e => {
          const refValue = e[rel.sourceField];
          return refValue === entity.id || refValue === String(entity.id);
        });

        if (referencing.length > 0) {
          related.push({
            schemaName: rel.sourceSchema,
            entities: referencing,
            fieldName: rel.sourceField
          });
        }
      }
    });

    return related;
  }, [entity, schema, relationships, entities]);

  // Separate fields by type
  const simpleFields = useMemo(() =>
    schema.fields.filter(f => !['reference', 'object', 'array'].includes(f.type)),
    [schema.fields]
  );

  const objectAndArrayFields = useMemo(() =>
    schema.fields.filter(f => f.type === 'object' || f.type === 'array'),
    [schema.fields]
  );

  const referenceFields = useMemo(() =>
    schema.fields.filter(f => f.type === 'reference'),
    [schema.fields]
  );

  // Helper to initialize nested defaults
  const getDefaultForField = React.useCallback((field: SchemaField): unknown => {
    if (field.validation?.required) {
      switch (field.type) {
        case 'string':
          return '';
        case 'number':
          return 0;
        case 'boolean':
          return false;
        case 'date':
          return new Date().toISOString().split('T')[0];
        case 'object':
          if (field.fields && field.fields.length > 0) {
            const obj: Record<string, unknown> = {};
            field.fields.forEach(f => {
              obj[f.name] = getDefaultForField(f);
            });
            return obj;
          }
          return {};
        case 'array':
          return [];
        default:
          return '';
      }
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (entity) {
      setFormData({ ...entity });
    } else {
      const defaults: Record<string, unknown> = {};
      schema.fields.forEach(field => {
        if (field.type !== 'reference') {
          defaults[field.name] = getDefaultForField(field);
        }
      });
      if (!defaults.id && !schema.fields.find(f => f.name === 'id')) {
        defaults.id = nanoid();
      }
      setFormData(defaults);
    }
  }, [entity, schema, getDefaultForField]);

  const handleChange = (fieldName: string, value: unknown) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }));
    if (errors[fieldName]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  };

  const validateField = (field: SchemaField, value: unknown, path: string): string | null => {
    if (field.validation?.required) {
      if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
        return 'This field is required';
      }
    }

    if (value !== undefined && value !== '' && value !== null) {
      if (field.type === 'number') {
        const numValue = Number(value);
        if (field.validation.min !== undefined && numValue < field.validation.min) {
          return `Minimum value is ${field.validation.min}`;
        }
        if (field.validation.max !== undefined && numValue > field.validation.max) {
          return `Maximum value is ${field.validation.max}`;
        }
      }

      if (field.type === 'string') {
        const strValue = String(value);
        if (field.validation.minLength !== undefined && strValue.length < field.validation.minLength) {
          return `Minimum length is ${field.validation.minLength}`;
        }
        if (field.validation.maxLength !== undefined && strValue.length > field.validation.maxLength) {
          return `Maximum length is ${field.validation.maxLength}`;
        }
      }

      // Validate nested object fields
      if (field.type === 'object' && field.fields && typeof value === 'object') {
        const obj = value as Record<string, unknown>;
        for (const nestedField of field.fields) {
          const nestedError = validateField(nestedField, obj[nestedField.name], `${path}.${nestedField.name}`);
          if (nestedError) return nestedError;
        }
      }

      // Validate array items
      if (field.type === 'array' && Array.isArray(value)) {
        if (field.validation.min !== undefined && value.length < field.validation.min) {
          return `Minimum ${field.validation.min} items required`;
        }
        if (field.validation.max !== undefined && value.length > field.validation.max) {
          return `Maximum ${field.validation.max} items allowed`;
        }

        if (field.arrayItemSchema && field.arrayItemSchema.length > 0) {
          // Array of objects - validate each item
          value.forEach((item, index) => {
            if (typeof item === 'object' && item !== null) {
              const obj = item as Record<string, unknown>;
              for (const itemField of field.arrayItemSchema!) {
                const itemError = validateField(itemField, obj[itemField.name], `${path}[${index}].${itemField.name}`);
                if (itemError) {
                  setErrors(prev => ({ ...prev, [`${path}[${index}].${itemField.name}`]: itemError }));
                }
              }
            }
          });
        }
      }
    }

    return null;
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate simple fields
    for (const field of simpleFields) {
      const error = validateField(field, formData[field.name], field.name);
      if (error) {
        newErrors[field.name] = error;
      }
    }

    // Validate object and array fields
    for (const field of objectAndArrayFields) {
      const error = validateField(field, formData[field.name], field.name);
      if (error) {
        newErrors[field.name] = error;
      }
    }

    // Validate reference fields
    for (const field of referenceFields) {
      if (field.validation?.required && !formData[field.name]) {
        newErrors[field.name] = 'This field is required';
      }
    }

    // Check uniqueness
    const existingEntities = entities[schema.name] || [];
    for (const field of schema.fields) {
      if (field.validation?.unique && formData[field.name]) {
        const isDuplicate = existingEntities.some(e =>
          e[field.name] === formData[field.name] && e.id !== entity?.id
        );
        if (isDuplicate) {
          newErrors[field.name] = 'This value already exists';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // Serialize object and array fields to JSON strings for storage
    const serializedData: Record<string, unknown> = { ...formData };
    for (const field of objectAndArrayFields) {
      if (serializedData[field.name] !== undefined) {
        serializedData[field.name] = JSON.stringify(serializedData[field.name]);
      }
    }

    if (entity) {
      updateEntity(schema.id, entity.id, serializedData);
    } else {
      addEntity(schema.id, serializedData as Entity);
    }

    onClose();
  };

  const handleViewRelatedEntity = (relatedSchemaName: string, relatedEntityId: string) => {
    const relatedSchema = schema.fields.find(s => s.name === relatedSchemaName);
    if (relatedSchema) {
      setActiveSchema(relatedSchema.id);
      setActiveView('entities');
      const relatedEntitiesList = entities[relatedSchemaName] || [];
      const relatedEntity = relatedEntitiesList.find(e => e.id === relatedEntityId);
      if (relatedEntity) {
        setEditingEntity(relatedEntity);
        openModal('edit-entity');
      }
      onClose();
    }
  };

  const formContent = (
    <form id={formId} onSubmit={handleSubmit}>
      <div className={mode === 'modal' ? "space-y-6 max-h-[70vh] overflow-y-auto pr-2" : "space-y-8"}>
        {/* Simple Fields */}
        {simpleFields.length > 0 && (
          <div className="bg-card/30 p-5 rounded-xl border border-border/40">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mb-4">Core Fields</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              {simpleFields.map((field) => (
                <NestedFieldRenderer
                  key={field.id}
                  field={field}
                  value={formData[field.name]}
                  onChange={(value) => handleChange(field.name, value)}
                  errors={errors}
                />
              ))}
            </div>
          </div>
        )}

        {/* Object and Array Fields */}
        {objectAndArrayFields.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-[10px] font-bold text-amber-500 uppercase tracking-[0.2em] flex items-center gap-2">
              <div className="h-px w-4 bg-amber-500/30" />
              Complex Structures
            </h3>
            <div className="space-y-6">
              {objectAndArrayFields.map((field) => (
                <NestedFieldRenderer
                  key={field.id}
                  field={field}
                  value={formData[field.name]}
                  onChange={(value) => handleChange(field.name, value)}
                  errors={errors}
                />
              ))}
            </div>
          </div>
        )}

        {/* Reference Fields */}
        {referenceFields.length > 0 && (
          <div className="bg-indigo-500/[0.02] p-6 rounded-xl border border-indigo-500/20">
            <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2 mb-6">
              <Link className="w-3.5 h-3.5" />
              Connections
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {referenceFields.map((field) => {
                if (!field.referenceSchema) return null;
                const refEntities = entities[field.referenceSchema] || [];
                const isMultiSelect = field.relationshipType === 'one-to-many' || field.relationshipType === 'many-to-many';

                return (
                  <div key={field.id} className="space-y-2">
                    <div className="flex items-center gap-2 mb-1">
                      <label className="text-[12px] font-bold text-indigo-300/80">{field.name}</label>
                      <Badge variant="info" className="text-[9px] h-4">{field.referenceSchema}</Badge>
                    </div>
                    {isMultiSelect ? (
                      <MultiSelect
                        value={Array.isArray(formData[field.name]) ? formData[field.name] as string[] : []}
                        onChange={(val) => handleChange(field.name, val)}
                        options={refEntities.map(e => ({
                          value: e.id,
                          label: String(e.name || e.title || e.id)
                        }))}
                        placeholder={`Select ${field.referenceSchema.slice(0, -1)}s`}
                        error={errors[field.name]}
                      />
                    ) : (
                      <Select
                        value={String(formData[field.name] || '')}
                        onChange={(val) => handleChange(field.name, val)}
                        options={refEntities.map(e => ({
                          value: e.id,
                          label: String(e.name || e.title || e.id)
                        }))}
                        placeholder={`Select ${field.referenceSchema.slice(0, -1)}`}
                        error={errors[field.name]}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Related Entities Section */}
      {entity && relatedEntities.length > 0 && (
        <div className="mt-6 pt-4 border-t border-[#2D2D32]">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-pink-400" />
            <h3 className="text-sm font-medium text-gray-300">Referenced By</h3>
            <Badge variant="info">{relatedEntities.reduce((sum, r) => sum + r.entities.length, 0)}</Badge>
          </div>
          <div className="space-y-3 max-h-48 overflow-y-auto">
            {relatedEntities.map((rel) => (
              <div key={rel.schemaName} className="bg-[#1F1F24] rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-500 uppercase">{rel.schemaName}</span>
                  <ArrowRight className="w-3 h-3 text-gray-600" />
                  <span className="text-xs text-gray-500">{rel.fieldName}</span>
                </div>
                <div className="space-y-1">
                  {rel.entities.map((relEntity) => (
                    <button
                      key={relEntity.id}
                      type="button"
                      onClick={() => handleViewRelatedEntity(rel.schemaName, relEntity.id)}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-[#2D2D32] transition-colors text-left group"
                    >
                      <span className="text-sm text-gray-300 group-hover:text-pink-400">
                        {String(relEntity.name || relEntity.title || relEntity.id)}
                      </span>
                      <ExternalLink className="w-3 h-3 text-gray-500 group-hover:text-pink-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'modal' && (
        <ModalFooter>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {entity ? ' Update' : ' Create'}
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
        title={entity ? `Edit ${schema.name}` : `New ${schema.name}`}
        size="lg"
      >
        {formContent}
      </Modal>
    );
  }

  return formContent;
};
