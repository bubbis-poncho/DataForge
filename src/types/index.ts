// DataForge - TypeScript Type Definitions

export type FieldType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'date'
  | 'array'
  | 'object'
  | 'enum'
  | 'reference';

export type RelationshipType = 'one-to-one' | 'one-to-many' | 'many-to-one' | 'many-to-many';

export interface FieldValidation {
  required?: boolean;
  unique?: boolean;
  min?: number;
  max?: number;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
}

export interface SchemaField {
  id: string;
  name: string;
  type: FieldType;
  validation?: FieldValidation;
  enumValues?: string[];
  referenceSchema?: string;
  relationshipType?: RelationshipType;
  arrayItemType?: FieldType;
  description?: string;
  // Nested schema support
  fields?: SchemaField[]; // For 'object' type - nested fields
  arrayItemSchema?: SchemaField[]; // For 'array' type - structure of array items if objects
}

export interface Schema {
  id: string;
  name: string;
  description?: string;
  fields: SchemaField[];
  position?: { x: number; y: number };
  createdAt: string;
  updatedAt: string;
}

export interface Entity {
  id: string;
  [key: string]: unknown;
}

export interface EntityReference {
  entityId: string;
  schemaId: string;
}

export interface Relationship {
  id: string;
  sourceSchema: string;
  sourceField: string;
  targetSchema: string;
  targetField: string;
  type: RelationshipType;
}

export interface FilterCondition {
  field: string;
  operator: 'equals' | 'contains' | 'gt' | 'lt' | 'gte' | 'lte' | 'startsWith' | 'endsWith';
  value: string | number | boolean;
}

export interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

export interface PaginationConfig {
  page: number;
  pageSize: number;
  total: number;
}

export type ChartType = 'bar' | 'pie' | 'line' | 'scatter';

export interface ChartConfig {
  type: ChartType;
  xField: string;
  yField: string;
  title?: string;
  color?: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

export interface AppState {
  // Schemas
  schemas: Schema[];
  activeSchema: string | null;

  // Entities
  entities: Record<string, Entity[]>;

  // Relationships
  relationships: Relationship[];

  // UI State
  activeView: 'dashboard' | 'schemas' | 'entities' | 'relationships' | 'visualize' | 'settings' | 'dev-data' | 'schema-details' | 'entity-details' | 'relationship-details';
  sidebarCollapsed: boolean;
  searchQuery: string;
  filters: FilterCondition[];
  sort: SortConfig | null;
  pagination: PaginationConfig;
  selectedEntities: string[];

  // Modals
  modalOpen: string | null;
  editingEntity: Entity | null;
  editingSchema: Schema | null;
  editingRelationship: Relationship | null;

  // Toasts
  toasts: Toast[];

  // Theme
  theme: 'dark' | 'light';

  // Dev Mode
  devMode: boolean;
  loadFromLocalFiles: () => Promise<void>;
  syncToLocalFile: (schemaName: string) => Promise<void>;
}

export interface SchemaFieldEditorProps {
  field: SchemaField;
  onChange: (field: SchemaField) => void;
  onDelete: () => void;
  availableSchemas: Schema[];
}

export interface EntityFormProps {
  schema: Schema;
  entity?: Entity;
  onSave: (entity: Entity) => void;
  onCancel: () => void;
}

export interface RelationshipNode {
  id: string;
  type: 'schema';
  data: {
    label: string;
    schemaName: string;
    entityCount: number;
  };
  position: { x: number; y: number };
}

export interface RelationshipEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  type: 'smoothstep';
  animated: boolean;
}

export interface VisualizationData {
  name: string;
  value: number;
  color?: string;
}

export interface ImportResult {
  success: boolean;
  imported: number;
  errors: string[];
}
