// DataForge - JSON Import Modal Component
import React, { useState, useCallback } from 'react';
import { useStore } from '../../stores/useStore';
import { importJSONFiles, type DetectedSchema, type DetectedRelationship } from '../../lib/jsonImporter';
import {
  Upload,
  FileJson,
  ArrowRight,
  Check,
  X,
  AlertCircle,
  Database,
  Link2,
  ChevronDown,
  ChevronRight,
  Loader2,
} from 'lucide-react';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ImportStep = 'upload' | 'analyzing' | 'review' | 'importing' | 'complete';

export const JSONImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose }) => {
  const [step, setStep] = useState<ImportStep>('upload');
  const [files, setFiles] = useState<File[]>([]);
  const [detectedSchemas, setDetectedSchemas] = useState<DetectedSchema[]>([]);
  const [detectedRelationships, setDetectedRelationships] = useState<DetectedRelationship[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [importStats, setImportStats] = useState({ schemas: 0, entities: 0, relationships: 0 });
  const [isDragOver, setIsDragOver] = useState(false);
  const [expandedSchema, setExpandedSchema] = useState<string | null>(null);

  const { addSchema, addEntity, addRelationship, importData } = useStore();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      f => f.name.endsWith('.json')
    );

    if (droppedFiles.length > 0) {
      setFiles(prev => [...prev, ...droppedFiles]);
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).filter(
        f => f.name.endsWith('.json')
      );
      setFiles(prev => [...prev, ...selectedFiles]);
    }
  }, []);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const analyzeFiles = async () => {
    if (files.length === 0) return;

    setStep('analyzing');

    try {
      const result = await importJSONFiles(files);
      setDetectedSchemas(result.schemas.map((s, i) => ({
        name: s.name,
        fields: s.fields.map(f => ({
          name: f.name,
          type: f.type,
          confidence: 1,
          isRequired: f.validation?.required || false,
          isUnique: f.validation?.unique || false,
          sampleValues: [],
          enumValues: f.enumValues,
          referenceSchema: f.referenceSchema,
        })),
        recordCount: result.entities[s.name]?.length || 0,
      })));

      // Create detected relationships for display
      const relationships: DetectedRelationship[] = result.relationships.map(r => ({
        sourceSchema: r.sourceSchema,
        sourceField: r.sourceField,
        targetSchema: r.targetSchema,
        targetField: r.targetField,
        confidence: 0.8,
        type: r.type as 'many-to-one' | 'one-to-many',
      }));
      setDetectedRelationships(relationships);
      setErrors(result.errors);
      setStep('review');
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Analysis failed']);
      setStep('upload');
    }
  };

  const executeImport = async () => {
    setStep('importing');

    try {
      const result = await importJSONFiles(files);

      // Add schemas to store
      for (const schema of result.schemas) {
        addSchema(schema);
      }

      // Add entities to store
      for (const [schemaName, entities] of Object.entries(result.entities)) {
        for (const entity of entities) {
          addEntity(schemaName, entity);
        }
      }

      // Add relationships to store
      for (const relationship of result.relationships) {
        addRelationship(relationship);
      }

      setImportStats({
        schemas: result.schemas.length,
        entities: Object.values(result.entities).reduce((sum, arr) => sum + arr.length, 0),
        relationships: result.relationships.length,
      });

      setStep('complete');
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Import failed']);
      setStep('review');
    }
  };

  const handleClose = () => {
    setStep('upload');
    setFiles([]);
    setDetectedSchemas([]);
    setDetectedRelationships([]);
    setErrors([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-[#18181B] border border-[#2D2D32] rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#2D2D32]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
              <Upload className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-100">Import JSON Files</h2>
              <p className="text-sm text-gray-400">Auto-detect schemas and relationships</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-[#27272A] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Steps */}
        {step !== 'complete' && (
          <div className="flex items-center gap-2 px-4 py-3 bg-[#18181B] border-b border-[#2D2D32]">
            {['upload', 'analyzing', 'review', 'importing'].map((s, i) => (
              <React.Fragment key={s}>
                <div className="flex items-center gap-2">
                  <div className={`
                    w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium
                    ${step === s ? 'bg-indigo-500 text-white' :
                      ['analyzing', 'review', 'importing', 'complete'].includes(step) &&
                      ['upload', 'analyzing', 'review', 'importing'].indexOf(step) > i ?
                      'bg-green-500 text-white' : 'bg-[#27272A] text-gray-400'}
                  `}>
                    {['analyzing', 'review', 'importing', 'complete'].includes(step) &&
                     ['upload', 'analyzing', 'review', 'importing'].indexOf(step) > i ?
                      <Check className="w-3 h-3" /> : i + 1}
                  </div>
                  <span className={`text-sm ${step === s ? 'text-gray-100' : 'text-gray-500'}`}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </span>
                </div>
                {i < 3 && <div className="flex-1 h-px bg-[#27272A] mx-2" />}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Upload Step */}
          {step === 'upload' && (
            <div className="space-y-4">
              {/* Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
                  border-2 border-dashed rounded-xl p-8 text-center transition-all
                  ${isDragOver
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-[#27272A] hover:border-[#3F3F46] hover:bg-[#1F1F24]'
                  }
                `}
              >
                <Upload className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                <p className="text-gray-300 mb-2">
                  Drag & drop JSON files here
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  or click to select files
                </p>
                <input
                  type="file"
                  multiple
                  accept=".json"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-select"
                />
                <label
                  htmlFor="file-select"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg cursor-pointer transition-colors"
                >
                  <FileJson className="w-4 h-4" />
                  Select Files
                </label>
              </div>

              {/* Selected Files */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-400">Selected Files ({files.length})</h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-[#1F1F24] rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <FileJson className="w-5 h-5 text-indigo-400" />
                          <span className="text-sm text-gray-200">{file.name}</span>
                          <span className="text-xs text-gray-500">
                            {(file.size / 1024).toFixed(1)} KB
                          </span>
                        </div>
                        <button
                          onClick={() => removeFile(index)}
                          className="p-1 text-gray-500 hover:text-red-400 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={analyzeFiles}
                    className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                    Analyze Files
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Analyzing Step */}
          {step === 'analyzing' && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
              <p className="text-gray-300">Analyzing JSON files...</p>
              <p className="text-sm text-gray-500 mt-2">
                Detecting schemas and relationships
              </p>
            </div>
          )}

          {/* Review Step */}
          {step === 'review' && (
            <div className="space-y-4">
              {/* Errors */}
              {errors.length > 0 && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <div className="flex items-center gap-2 text-red-400 mb-2">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">Warnings</span>
                  </div>
                  <ul className="space-y-1">
                    {errors.map((error, i) => (
                      <li key={i} className="text-xs text-red-300">{error}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Detected Schemas */}
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-gray-400 flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  Detected Schemas ({detectedSchemas.length})
                </h3>
                <div className="space-y-2">
                  {detectedSchemas.map((schema) => (
                    <div
                      key={schema.name}
                      className="bg-[#1F1F24] rounded-lg border border-[#27272A] overflow-hidden"
                    >
                      <button
                        onClick={() => setExpandedSchema(
                          expandedSchema === schema.name ? null : schema.name
                        )}
                        className="w-full flex items-center justify-between p-3 hover:bg-[#27272A] transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {expandedSchema === schema.name ? (
                            <ChevronDown className="w-4 h-4 text-gray-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          )}
                          <span className="text-gray-200 font-medium">{schema.name}</span>
                          <span className="text-xs text-gray-500">
                            {schema.recordCount} records
                          </span>
                        </div>
                        <span className="text-xs text-gray-500">
                          {schema.fields.length} fields
                        </span>
                      </button>

                      {expandedSchema === schema.name && (
                        <div className="px-3 pb-3 border-t border-[#27272A]">
                          <div className="pt-3 space-y-2">
                            {schema.fields.map((field) => (
                              <div
                                key={field.name}
                                className="flex items-center justify-between text-sm"
                              >
                                <span className="text-gray-300">{field.name}</span>
                                <div className="flex items-center gap-2">
                                  <span className={`
                                    px-2 py-0.5 rounded text-xs
                                    ${field.type === 'reference' ? 'bg-indigo-500/20 text-indigo-400' :
                                      field.type === 'number' ? 'bg-green-500/20 text-green-400' :
                                      field.type === 'boolean' ? 'bg-yellow-500/20 text-yellow-400' :
                                      field.type === 'date' ? 'bg-purple-500/20 text-purple-400' :
                                      field.type === 'enum' ? 'bg-pink-500/20 text-pink-400' :
                                      'bg-gray-500/20 text-gray-400'}
                                  `}>
                                    {field.type}
                                  </span>
                                  {field.referenceSchema && (
                                    <span className="text-xs text-indigo-400">
                                      → {field.referenceSchema}
                                    </span>
                                  )}
                                  {field.isUnique && (
                                    <span className="text-xs text-yellow-400">unique</span>
                                  )}
                                  {field.isRequired && (
                                    <span className="text-xs text-red-400">required</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Detected Relationships */}
              {detectedRelationships.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-400 flex items-center gap-2">
                    <Link2 className="w-4 h-4" />
                    Detected Relationships ({detectedRelationships.length})
                  </h3>
                  <div className="space-y-2">
                    {detectedRelationships.map((rel, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3 bg-[#1F1F24] rounded-lg"
                      >
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-indigo-400">{rel.sourceSchema}</span>
                          <span className="text-gray-500">.</span>
                          <span className="text-gray-300">{rel.sourceField}</span>
                          <Link2 className="w-3 h-3 text-gray-500" />
                          <span className="text-indigo-400">{rel.targetSchema}</span>
                          <span className="text-gray-500">.</span>
                          <span className="text-gray-300">{rel.targetField}</span>
                        </div>
                        <span className="text-xs text-gray-500">
                          {Math.round(rel.confidence * 100)}% confidence
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={executeImport}
                className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors"
              >
                <Check className="w-4 h-4" />
                Import {detectedSchemas.length} Schemas
              </button>
            </div>
          )}

          {/* Importing Step */}
          {step === 'importing' && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
              <p className="text-gray-300">Importing data...</p>
            </div>
          )}

          {/* Complete Step */}
          {step === 'complete' && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-100 mb-2">Import Complete!</h3>
              <p className="text-gray-400 mb-6">
                Successfully imported {importStats.schemas} schemas with {importStats.entities} entities
              </p>

              {importStats.relationships > 0 && (
                <p className="text-sm text-indigo-400 mb-6">
                  {importStats.relationships} relationships detected and created
                </p>
              )}

              <button
                onClick={handleClose}
                className="px-6 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
