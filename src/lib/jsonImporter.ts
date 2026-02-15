// DataForge - JSON Import Utility
// Automatic schema detection and relationship inference from JSON files

import type { Schema, SchemaField, Entity, Relationship, FieldType } from '../types';
import { nanoid } from 'nanoid';

export interface DetectedField {
  name: string;
  type: FieldType;
  confidence: number;
  isRequired: boolean;
  isUnique: boolean;
  sampleValues: unknown[];
  referenceSchema?: string;
  enumValues?: string[];
}

export interface DetectedSchema {
  name: string;
  fields: DetectedField[];
  recordCount: number;
}

export interface DetectedRelationship {
  sourceSchema: string;
  sourceField: string;
  targetSchema: string;
  targetField: string;
  confidence: number;
  type: 'many-to-one' | 'one-to-many';
}

// Infer field type from a value
function inferFieldType(value: unknown): FieldType {
  if (value === null || value === undefined) return 'string';

  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string') {
    // Check if it's a date
    if (isDateString(value)) return 'date';
    return 'string';
  }

  // Arrays are always 'array' type, regardless of contents
  if (Array.isArray(value)) {
    return 'array';
  }

  // Plain objects are 'object' type
  if (typeof value === 'object') return 'object';

  return 'string';
}

// Convert complex values (objects/arrays) to JSON strings for storage
function serializeComplexValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return value;
  if (Array.isArray(value) || typeof value === 'object') {
    return JSON.stringify(value);
  }
  return value;
}

// Check if a string is a date
function isDateString(str: string): boolean {
  const dateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/;
  const isoDate = new Date(str);
  return dateRegex.test(str) || (!isNaN(isoDate.getTime()) && str.length >= 10);
}

// Detect if a field is a reference/foreign key
function detectReferenceField(fieldName: string, value: unknown, allSchemas: DetectedSchema[]): string | undefined {
  const referencePatterns = [
    /^(.+?)(?:Id|_id|Key)$/i,
    /^(.+?)Id$/i,
    /^(.+?)ID$/i,
  ];

  for (const pattern of referencePatterns) {
    const match = fieldName.match(pattern);
    if (match) {
      const potentialSchemaName = match[1].toLowerCase();
      // Look for matching schema
      for (const schema of allSchemas) {
        if (schema.name.toLowerCase() === potentialSchemaName ||
          schema.name.toLowerCase() === potentialSchemaName + 's' ||
          schema.name.toLowerCase() + 's' === potentialSchemaName) {
          return schema.name;
        }
      }
    }
  }

  return undefined;
}

// Check if values look like IDs
function looksLikeId(value: unknown): boolean {
  if (typeof value === 'string' || typeof value === 'number') {
    const strValue = String(value);
    // UUID pattern
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(strValue)) return true;
    // Numeric ID pattern
    if (/^\d+$/.test(strValue) && strValue.length > 0 && strValue.length <= 20) return true;
    // Short alphanumeric ID
    if (/^[a-zA-Z0-9_-]+$/.test(strValue) && strValue.length >= 2 && strValue.length <= 30) return true;
  }
  return false;
}

// Detect unique fields
function detectUnique(fields: DetectedField[], sampleSize: number): void {
  for (const field of fields) {
    const uniqueValues = new Set(field.sampleValues.map(v => JSON.stringify(v)));
    field.isUnique = uniqueValues.size === sampleSize && uniqueValues.size > 1;
  }
}

// Detect enum fields
function detectEnumFields(fields: DetectedField[], sampleSize: number): void {
  for (const field of fields) {
    if (field.type === 'string' && !field.referenceSchema) {
      const uniqueValues = new Set(field.sampleValues.map(v => String(v)));
      // If there are few unique values relative to sample size, it's likely an enum
      if (uniqueValues.size > 1 && uniqueValues.size <= Math.min(10, sampleSize * 0.3)) {
        field.enumValues = Array.from(uniqueValues);
        field.type = 'enum';
      }
    }
  }
}

// Detect required fields (fields that are never null/undefined)
function detectRequired(fields: DetectedField[], sampleSize: number): void {
  for (const field of fields) {
    const nullCount = field.sampleValues.filter(v => v === null || v === undefined).length;
    field.isRequired = nullCount === 0;
  }
}

// Main schema detection function
export function detectSchema(fileName: string, data: unknown[]): DetectedSchema {
  const name = fileName.replace(/\.json$/i, '').toLowerCase();
  const fieldsMap = new Map<string, DetectedField>();

  // Sample size for analysis
  const sampleSize = Math.min(data.length, 100);
  const sampleData = data.slice(0, sampleSize);

  // Collect all unique keys and their values
  for (const record of sampleData) {
    if (typeof record !== 'object' || record === null) continue;

    const obj = record as Record<string, unknown>;
    for (const [key, value] of Object.entries(obj)) {
      if (!fieldsMap.has(key)) {
        fieldsMap.set(key, {
          name: key,
          type: 'string',
          confidence: 0,
          isRequired: false,
          isUnique: false,
          sampleValues: [],
        });
      }

      const field = fieldsMap.get(key)!;
      field.sampleValues.push(value);
    }
  }

  // Analyze each field
  const fields: DetectedField[] = [];

  for (const [key, field] of fieldsMap) {
    // Determine type based on majority
    const typeCounts = new Map<FieldType, number>();
    for (const value of field.sampleValues) {
      const type = inferFieldType(value);
      typeCounts.set(type, (typeCounts.get(type) || 0) + 1);
    }

    // Get most common type
    let maxCount = 0;
    let detectedType: FieldType = 'string';
    for (const [type, count] of typeCounts) {
      if (count > maxCount) {
        maxCount = count;
        detectedType = type;
      }
    }

    field.type = detectedType;
    field.confidence = maxCount / field.sampleValues.length;

    // Check for reference
    const potentialRef = detectReferenceField(key, field.sampleValues[0], []);
    if (potentialRef && looksLikeId(field.sampleValues[0])) {
      field.referenceSchema = potentialRef;
      field.type = 'reference';
    }

    fields.push(field);
  }

  // Post-process fields
  detectRequired(fields, sampleSize);
  detectUnique(fields, sampleSize);
  detectEnumFields(fields, sampleSize);

  // Mark ID fields
  for (const field of fields) {
    if (field.name.toLowerCase() === 'id' || field.name.toLowerCase() === '_id') {
      field.isUnique = true;
      field.isRequired = true;
      field.type = 'string';
    }
  }

  return {
    name,
    fields,
    recordCount: data.length,
  };
}

// Detect relationships between schemas
export function detectRelationships(detectedSchemas: DetectedSchema[]): DetectedRelationship[] {
  const relationships: DetectedRelationship[] = [];

  for (const schema of detectedSchemas) {
    for (const field of schema.fields) {
      if (field.referenceSchema) {
        // Find the target schema
        const targetSchema = detectedSchemas.find(s =>
          s.name.toLowerCase() === field.referenceSchema?.toLowerCase() ||
          s.name.toLowerCase() === field.referenceSchema?.toLowerCase() + 's'
        );

        if (targetSchema) {
          // Find the target field (usually 'id')
          const targetField = targetSchema.fields.find(f =>
            f.name.toLowerCase() === 'id' || f.name.toLowerCase() === '_id'
          );

          if (targetField) {
            // Check value overlap for confidence
            const sourceIds = new Set(schema.fields.find(f => f.name === field.name)?.sampleValues || []);
            const targetIds = new Set(targetField.sampleValues || []);

            let overlap = 0;
            for (const id of sourceIds) {
              if (targetIds.has(id)) overlap++;
            }

            const confidence = sourceIds.size > 0 ? overlap / sourceIds.size : 0;

            relationships.push({
              sourceSchema: schema.name,
              sourceField: field.name,
              targetSchema: targetSchema.name,
              targetField: targetField.name,
              confidence,
              type: 'many-to-one',
            });
          }
        }
      }
    }
  }

  return relationships;
}

// Convert detected schema to application schema
export function convertToSchema(detected: DetectedSchema): Schema {
  const fields: SchemaField[] = detected.fields.map(field => ({
    id: field.name.toLowerCase().replace(/\s+/g, '_'),
    name: field.name,
    type: field.type,
    validation: {
      required: field.isRequired,
      unique: field.isUnique,
    },
    enumValues: field.enumValues,
    referenceSchema: field.referenceSchema,
    relationshipType: field.referenceSchema ? 'many-to-one' : undefined,
  }));

  return {
    id: detected.name,
    name: detected.name,
    description: `Imported from JSON - ${detected.recordCount} records`,
    fields,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Convert detected relationship to application relationship
export function convertToRelationship(detected: DetectedRelationship): Relationship {
  return {
    id: nanoid(),
    sourceSchema: detected.sourceSchema,
    sourceField: detected.sourceField,
    targetSchema: detected.targetSchema,
    targetField: detected.targetField,
    type: detected.type,
  };
}

// Parse uploaded JSON file
export async function parseJSONFile(file: File): Promise<unknown[]> {
  const text = await file.text();
  const data = JSON.parse(text);

  // Handle both array and object formats
  if (Array.isArray(data)) {
    return data;
  } else if (typeof data === 'object' && data !== null) {
    // Check if it's a wrapper with a data property
    if (Array.isArray(data.data)) {
      return data.data;
    }
    // Check if it's a single object - wrap in array
    return [data];
  }

  throw new Error('Invalid JSON format: expected array or object');
}

// Main import function
export async function importJSONFiles(files: File[]): Promise<{
  schemas: Schema[];
  entities: Record<string, Entity[]>;
  relationships: Relationship[];
  errors: string[];
}> {
  const errors: string[] = [];
  const detectedSchemas: DetectedSchema[] = [];
  const entities: Record<string, Entity[]> = {};

  // Process each file
  for (const file of files) {
    try {
      if (!file.name.endsWith('.json')) {
        errors.push(`Skipped non-JSON file: ${file.name}`);
        continue;
      }

      const data = await parseJSONFile(file);
      if (!Array.isArray(data) || data.length === 0) {
        errors.push(`Empty or invalid JSON in: ${file.name}`);
        continue;
      }

      const detected = detectSchema(file.name, data);
      detectedSchemas.push(detected);

      // Store entities
      const schemaName = detected.name;
      const detectedSchema = detected;
      entities[schemaName] = data.map((record: unknown, index: number) => {
        const entity: Entity = { id: '' };
        const obj = record as Record<string, unknown>;

        // Find ID field
        const idField = Object.keys(obj).find(k =>
          k.toLowerCase() === 'id' || k.toLowerCase() === '_id'
        );

        if (idField) {
          entity.id = String(obj[idField]);
        } else {
          entity.id = `${schemaName}-${index + 1}`;
        }

        // Add all fields - serialize complex types
        for (const [key, value] of Object.entries(obj)) {
          if (key.toLowerCase() !== 'id' && key.toLowerCase() !== '_id') {
            // Check if this field is an object or array type in the detected schema
            const fieldDef = detectedSchema.fields.find(f => f.name === key);
            if (fieldDef && (fieldDef.type === 'object' || fieldDef.type === 'array')) {
              entity[key] = serializeComplexValue(value);
            } else {
              entity[key] = value;
            }
          }
        }

        return entity;
      });

    } catch (error) {
      errors.push(`Error processing ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Update reference detection now that we have all schemas
  for (const schema of detectedSchemas) {
    for (const field of schema.fields) {
      if (!field.referenceSchema) {
        const potentialRef = detectReferenceField(field.name, field.sampleValues[0], detectedSchemas);
        if (potentialRef && looksLikeId(field.sampleValues[0])) {
          field.referenceSchema = potentialRef;
          field.type = 'reference';
        }
      }
    }
  }

  // Detect relationships
  const detectedRelationships = detectRelationships(detectedSchemas);

  // Convert to application format
  const schemas = detectedSchemas.map(convertToSchema);
  const relationships = detectedRelationships
    .filter(r => r.confidence > 0.1) // Only include relationships with some confidence
    .map(convertToRelationship);

  return { schemas, entities, relationships, errors };
}
// Import JSON from string content (used by fileSystemAdapter)
export function importJSONFromContent(content: string, fileName: string): { schema: Schema | null; error?: string } {
  try {
    const data = JSON.parse(content);
    let normalizedData: unknown[];

    if (Array.isArray(data)) {
      normalizedData = data;
    } else if (typeof data === 'object' && data !== null) {
      // Check for wrapper or single object
      if (Array.isArray((data as any).data)) {
        normalizedData = (data as any).data;
      } else {
        normalizedData = [data];
      }
    } else {
      return { schema: null, error: 'Invalid JSON format: expected array or object' };
    }

    if (normalizedData.length === 0) {
      return { schema: null, error: 'Empty data' };
    }

    const detected = detectSchema(fileName, normalizedData);
    const schema = convertToSchema(detected);

    return { schema };
  } catch (error) {
    return { schema: null, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
