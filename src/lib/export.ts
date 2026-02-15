// DataForge - Export Utility Functions
import type { Schema, Entity, SchemaField } from '../types';
import JSZip from 'jszip';

/**
 * Convert a schema name to a slug-friendly format
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Get current timestamp as ISO string
 */
function getTimestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

/**
 * Parse nested JSON strings in entity data
 * Handles fields that were serialized as JSON strings
 */
function parseEntityData(entity: Entity, fields: SchemaField[]): Record<string, unknown> {
  const result: Record<string, unknown> = { ...entity };

  for (const field of fields) {
    const value = entity[field.name];

    if (value === undefined || value === null) continue;

    // Parse JSON strings for object and array fields
    if (field.type === 'object' && typeof value === 'string') {
      try {
        result[field.name] = JSON.parse(value);
      } catch {
        // Keep original value if parsing fails
        result[field.name] = value;
      }
    } else if (field.type === 'array' && typeof value === 'string') {
      try {
        result[field.name] = JSON.parse(value);
      } catch {
        result[field.name] = value;
      }
    } else if (field.type === 'object' && field.fields) {
      // Handle nested objects with structured schema
      if (typeof value === 'object' && !Array.isArray(value)) {
        result[field.name] = parseEntityData(value as Entity, field.fields);
      }
    } else if (field.type === 'array' && field.arrayItemSchema) {
      // Handle arrays of objects with structured schema
      if (Array.isArray(value)) {
        result[field.name] = value.map(item => {
          if (typeof item === 'object' && item !== null) {
            return parseEntityData(item as Entity, field.arrayItemSchema!);
          }
          return item;
        });
      }
    }
  }

  return result;
}

/**
 * Export a single schema with its entities to JSON
 */
export function exportSchemaToJSON(schema: Schema, entities: Entity[]): string {
  // Parse entity data to expand nested JSON
  const parsedEntities = entities.map(entity => parseEntityData(entity, schema.fields));

  const exportData = {
    meta: {
      schemaId: schema.id,
      schemaName: schema.name,
      description: schema.description || '',
      exportedAt: new Date().toISOString(),
      entityCount: entities.length,
      version: '1.0'
    },
    schema: schema.fields.map(field => ({
      name: field.name,
      type: field.type,
      description: field.description,
      validation: field.validation,
      ...(field.enumValues && { enumValues: field.enumValues }),
      ...(field.referenceSchema && { referenceSchema: field.referenceSchema }),
      ...(field.relationshipType && { relationshipType: field.relationshipType }),
      ...(field.arrayItemType && { arrayItemType: field.arrayItemType }),
      ...(field.fields && { fields: field.fields }),
      ...(field.arrayItemSchema && { arrayItemSchema: field.arrayItemSchema })
    })),
    entities: parsedEntities
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * Download a JSON file in the browser
 */
export function downloadJSON(jsonString: string, filename: string): void {
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

/**
 * Export schema and trigger download
 */
export function exportSchema(schema: Schema, entities: Entity[]): void {
  const json = exportSchemaToJSON(schema, entities);
  const timestamp = getTimestamp();
  const filename = `${slugify(schema.name)}_${timestamp}.json`;

  downloadJSON(json, filename);
}

/**
 * Export all schemas to a single ZIP file
 */
export async function exportAllSchemas(schemas: Schema[], entitiesBySchema: Record<string, Entity[]>): Promise<void> {
  const zip = new JSZip();
  const timestamp = getTimestamp();
  const usedNames: Record<string, number> = {};

  // Add each schema as a JSON file in the ZIP
  for (const schema of schemas) {
    const schemaEntities = entitiesBySchema[schema.name] || [];
    const json = exportSchemaToJSON(schema, schemaEntities);

    // Handle duplicate names
    let filename = `${slugify(schema.name)}.json`;
    if (usedNames[filename] !== undefined) {
      usedNames[filename]++;
      const baseName = filename.replace('.json', '');
      filename = `${baseName}_${usedNames[filename]}.json`;
    } else {
      usedNames[filename] = 0;
    }

    zip.file(filename, json);
  }

  // Generate the ZIP file
  const zipBlob = await zip.generateAsync({ type: 'blob' });

  // Download the ZIP file
  const zipFilename = `dataforge_export_${timestamp}.zip`;
  const url = URL.createObjectURL(zipBlob);

  const link = document.createElement('a');
  link.href = url;
  link.download = zipFilename;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
