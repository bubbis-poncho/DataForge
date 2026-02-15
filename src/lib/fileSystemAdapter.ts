// DataForge - Local File System Adapter (Dev Mode)
// This adapter reads/writes directly to JSON files in the data/ folder
// Only active when running in development mode

import type { Schema, Entity } from '../types';
import { importJSONFromContent } from './jsonImporter';

// Check if we're in development mode
const isDev = import.meta.env.DEV;

/**
 * Get all JSON files from the data folder
 */
export async function getLocalFiles(): Promise<string[]> {
  if (!isDev) return [];

  try {
    const response = await fetch('/api/dev/files');
    return await response.json();
  } catch (err) {
    console.error('Failed to get local files:', err);
    return [];
  }
}

/**
 * Read a specific JSON file from the data folder
 */
export async function readLocalFile(filename: string): Promise<unknown[]> {
  if (!isDev) return [];

  try {
    const response = await fetch(`/api/dev/files/${filename}`);
    const data = await response.json();
    return Array.isArray(data) ? data : [data];
  } catch (err) {
    console.error(`Failed to read local file ${filename}:`, err);
    return [];
  }
}

/**
 * Write data to a JSON file in the data folder
 */
export async function writeLocalFile(filename: string, data: unknown[]): Promise<boolean> {
  if (!isDev) return false;

  try {
    const response = await fetch(`/api/dev/files/${filename}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return response.ok;
  } catch (err) {
    console.error(`Failed to write local file ${filename}:`, err);
    return false;
  }
}

/**
 * Delete a JSON file from the data folder
 */
export async function deleteLocalFile(filename: string): Promise<boolean> {
  if (!isDev) return false;

  try {
    const response = await fetch(`/api/dev/files/${filename}`, {
      method: 'DELETE',
    });
    return response.ok;
  } catch (err) {
    console.error(`Failed to delete local file ${filename}:`, err);
    return false;
  }
}

/**
 * Load all data from local files and infer schemas
 */
export async function loadFromLocalFiles(): Promise<{
  schemas: Schema[];
  entities: Record<string, Entity[]>;
}> {
  if (!isDev) {
    return { schemas: [], entities: {} };
  }

  // 1. Load explicit schemas first
  let schemas: Schema[] = [];
  try {
    const schemasData = await readLocalFile('schemas.json');
    if (Array.isArray(schemasData) && schemasData.length > 0) {
      // Basic validation to ensure it looks like schemas
      if (schemasData[0] && typeof schemasData[0] === 'object' && 'fields' in schemasData[0]) {
        schemas = schemasData as Schema[];
      }
    }
  } catch (e) {
    // schemas.json might not exist, ignore
  }

  const files = await getLocalFiles();
  const entities: Record<string, Entity[]> = {};

  for (const filename of files) {
    if (filename === 'schemas.json') continue;

    const name = filename.replace('.json', '');
    const data = await readLocalFile(filename);

    if (data.length > 0) {
      // Check if we already have a schema for this
      const existingSchema = schemas.find(s => s.name === name);

      if (existingSchema) {
        // Just load entities using existing schema
        entities[name] = data.map((item: unknown, index: number) => {
          const record = item as Record<string, unknown>;
          return {
            ...record,
            id: (typeof record.id === 'string' ? record.id :
              typeof record._id === 'string' ? record._id :
                String(index + 1))
          } as Entity;
        });
      } else {
        // Infer schema from the data
        const schemaResult = importJSONFromContent(JSON.stringify(data), name);

        if (schemaResult.schema) {
          schemas.push(schemaResult.schema);
        }

        // Convert entities to the right format
        entities[name] = data.map((item: unknown, index: number) => {
          const record = item as Record<string, unknown>;
          return {
            ...record,
            id: (typeof record.id === 'string' ? record.id :
              typeof record._id === 'string' ? record._id :
                String(index + 1))
          } as Entity;
        });
      }
    }
  }

  return { schemas, entities };
}

/**
 * Save entities to a local file
 */
export async function saveToLocalFile(schemaName: string, entities: Entity[]): Promise<boolean> {
  const filename = `${schemaName.toLowerCase().replace(/\s+/g, '_')}.json`;
  return writeLocalFile(filename, entities);
}

/**
 * Delete a local file for a schema
 */
export async function deleteLocalSchemaFile(schemaName: string): Promise<boolean> {
  const filename = `${schemaName.toLowerCase().replace(/\s+/g, '_')}.json`;
  return deleteLocalFile(filename);
}

/**
 * Save a schema definition to a local file
 * This is useful if we want to persist schema structure along with data
 * For now, we'll save it as a separate property in the data file if needed, 
 * or we can create a separate schemas folder. 
 * 
 * However, the current requirement seems to be just "crud on data". 
 * If we edit a schema in the app, we probably want that to persist too.
 * Let's add a schemas.json file to store all schema definitions.
 */
export async function saveSchemasToLocalFile(schemas: Schema[]): Promise<boolean> {
  if (!isDev) return false;
  return writeLocalFile('schemas.json', schemas);
}

export async function loadSchemasFromLocalFile(): Promise<Schema[]> {
  if (!isDev) return [];
  try {
    const data = await readLocalFile('schemas.json');
    return data as Schema[];
  } catch (error) {
    return [];
  }
}

// Export flag to check if dev mode is active
export const isDevMode = isDev;

