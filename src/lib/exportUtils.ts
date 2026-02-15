import JSZip from 'jszip';
import { Schema, Entity, Relationship } from '../types';

interface ExportData {
    schemas: Schema[];
    entities: Record<string, Entity[]>;
    relationships: Relationship[];
}

export const exportAllDataAsZip = async (data: ExportData): Promise<void> => {
    const zip = new JSZip();

    // Add schemas
    zip.file('schemas.json', JSON.stringify(data.schemas, null, 2));

    // Add relationships
    zip.file('relationships.json', JSON.stringify(data.relationships, null, 2));

    // Add entities in a data folder
    const dataFolder = zip.folder('data');
    if (dataFolder) {
        Object.entries(data.entities).forEach(([schemaName, entities]) => {
            dataFolder.file(`${schemaName}.json`, JSON.stringify(entities, null, 2));
        });
    }

    // Generate zip file
    const blob = await zip.generateAsync({ type: 'blob' });

    // Download file
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dataforge-export-${new Date().toISOString().split('T')[0]}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};
