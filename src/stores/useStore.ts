// DataForge - Zustand Store
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type {
  Schema,
  Entity,
  Relationship,
  FilterCondition,
  SortConfig,
  PaginationConfig,
  Toast,
  AppState,
  SchemaField,
  FieldType,
  RelationshipType,
} from '../types';
import { isDevMode, loadFromLocalFiles, saveToLocalFile, deleteLocalSchemaFile, saveSchemasToLocalFile } from '../lib/fileSystemAdapter';

// Default schemas for demo
const defaultSchemas: Schema[] = [
  {
    id: 'users',
    name: 'users',
    description: 'User accounts and profiles',
    fields: [
      { id: 'id', name: 'id', type: 'string', validation: { required: true, unique: true } },
      { id: 'name', name: 'name', type: 'string', validation: { required: true } },
      { id: 'email', name: 'email', type: 'string', validation: { required: true, unique: true } },
      { id: 'age', name: 'age', type: 'number', validation: { min: 0, max: 150 } },
      { id: 'role', name: 'role', type: 'enum', enumValues: ['admin', 'user', 'guest'], validation: { required: true } },
      { id: 'active', name: 'active', type: 'boolean', validation: {} },
      { id: 'createdAt', name: 'createdAt', type: 'date', validation: {} },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'posts',
    name: 'posts',
    description: 'Blog posts and articles',
    fields: [
      { id: 'id', name: 'id', type: 'string', validation: { required: true, unique: true } },
      { id: 'title', name: 'title', type: 'string', validation: { required: true } },
      { id: 'content', name: 'content', type: 'string', validation: {} },
      { id: 'authorId', name: 'author', type: 'reference', referenceSchema: 'users', relationshipType: 'many-to-one' },
      { id: 'published', name: 'published', type: 'boolean', validation: {} },
      { id: 'views', name: 'views', type: 'number', validation: { min: 0 } },
      { id: 'createdAt', name: 'createdAt', type: 'date', validation: {} },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'comments',
    name: 'comments',
    description: 'User comments on posts',
    fields: [
      { id: 'id', name: 'id', type: 'string', validation: { required: true, unique: true } },
      { id: 'content', name: 'content', type: 'string', validation: { required: true } },
      { id: 'postId', name: 'post', type: 'reference', referenceSchema: 'posts', relationshipType: 'many-to-one' },
      { id: 'authorId', name: 'author', type: 'reference', referenceSchema: 'users', relationshipType: 'many-to-one' },
      { id: 'createdAt', name: 'createdAt', type: 'date', validation: {} },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const defaultEntities: Record<string, Entity[]> = {
  users: [
    { id: '1', name: 'Alice Johnson', email: 'alice@example.com', age: 28, role: 'admin', active: true, createdAt: '2024-01-15' },
    { id: '2', name: 'Bob Smith', email: 'bob@example.com', age: 34, role: 'user', active: true, createdAt: '2024-02-20' },
    { id: '3', name: 'Carol White', email: 'carol@example.com', age: 25, role: 'user', active: false, createdAt: '2024-03-10' },
    { id: '4', name: 'David Brown', email: 'david@example.com', age: 42, role: 'guest', active: true, createdAt: '2024-04-05' },
    { id: '5', name: 'Eve Davis', email: 'eve@example.com', age: 31, role: 'user', active: true, createdAt: '2024-05-12' },
  ],
  posts: [
    { id: 'p1', title: 'Getting Started with DataForge', content: 'Learn how to use DataForge effectively...', authorId: '1', published: true, views: 150, createdAt: '2024-06-01' },
    { id: 'p2', title: 'Advanced Schema Design', content: 'Deep dive into schema relationships...', authorId: '1', published: true, views: 89, createdAt: '2024-06-15' },
    { id: 'p3', title: 'Data Visualization Tips', content: 'Make your data shine...', authorId: '2', published: true, views: 234, createdAt: '2024-07-01' },
    { id: 'p4', title: 'Working with Relationships', content: 'Understanding entity relationships...', authorId: '2', published: false, views: 45, createdAt: '2024-07-20' },
  ],
  comments: [
    { id: 'c1', content: 'Great article!', postId: 'p1', authorId: '2', createdAt: '2024-06-02' },
    { id: 'c2', content: 'Very helpful, thanks!', postId: 'p1', authorId: '3', createdAt: '2024-06-03' },
    { id: 'c3', content: 'Looking forward to more posts', postId: 'p2', authorId: '4', createdAt: '2024-06-16' },
  ],
};

const defaultRelationships: Relationship[] = [
  { id: 'r1', sourceSchema: 'posts', sourceField: 'authorId', targetSchema: 'users', targetField: 'id', type: 'many-to-one' },
  { id: 'r2', sourceSchema: 'comments', sourceField: 'postId', targetSchema: 'posts', targetField: 'id', type: 'many-to-one' },
  { id: 'r3', sourceSchema: 'comments', sourceField: 'authorId', targetSchema: 'users', targetField: 'id', type: 'many-to-one' },
];

interface Store extends AppState {
  // Schema Actions
  addSchema: (schema: Omit<Schema, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateSchema: (id: string, schema: Partial<Schema>) => void;
  updateSchemaPosition: (id: string, position: { x: number; y: number }) => void;
  deleteSchema: (id: string) => void;
  setActiveSchema: (id: string | null) => void;

  // Entity Actions
  addEntity: (schemaId: string, entity: Entity) => void;
  updateEntity: (schemaId: string, id: string, entity: Partial<Entity>) => void;
  deleteEntity: (schemaId: string, id: string) => void;
  deleteMultipleEntities: (schemaId: string, ids: string[]) => void;
  duplicateEntity: (schemaId: string, id: string) => void;

  // Relationship Actions
  addRelationship: (relationship: Omit<Relationship, 'id'>) => void;
  updateRelationship: (id: string, relationship: Partial<Relationship>) => void;
  deleteRelationship: (id: string) => void;

  // UI Actions
  setActiveView: (view: AppState['activeView']) => void;
  toggleSidebar: () => void;
  setSearchQuery: (query: string) => void;
  setFilters: (filters: FilterCondition[]) => void;
  setSort: (sort: SortConfig | null) => void;
  setPagination: (pagination: Partial<PaginationConfig>) => void;
  setSelectedEntities: (ids: string[]) => void;
  toggleEntitySelection: (id: string) => void;

  // Modal Actions
  openModal: (modal: string) => void;
  closeModal: () => void;
  setEditingEntity: (entity: Entity | null) => void;
  setEditingSchema: (schema: Schema | null) => void;
  setEditingRelationship: (relationship: Relationship | null) => void;
  importModalOpen: boolean;
  setImportModalOpen: (open: boolean) => void;

  // Toast Actions
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;

  // Utility Actions
  importData: (data: { schemas?: Schema[]; entities?: Record<string, Entity[]>; relationships?: Relationship[] }) => void;
  exportData: () => { schemas: Schema[]; entities: Record<string, Entity[]>; relationships: Relationship[] };
  getEntityCount: (schemaId: string) => number;
  getFilteredEntities: (schemaId: string) => Entity[];
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      // Initial State
      schemas: defaultSchemas,
      activeSchema: 'users',
      entities: defaultEntities,
      relationships: defaultRelationships,
      activeView: 'dashboard',
      sidebarCollapsed: false,
      searchQuery: '',
      filters: [],
      sort: null,
      pagination: { page: 1, pageSize: 10, total: 0 },
      selectedEntities: [],
      modalOpen: null,
      editingEntity: null,
      editingSchema: null,
      editingRelationship: null,
      importModalOpen: false,
      toasts: [],
      theme: 'dark',

      // Schema Actions
      addSchema: (schema) => {
        const newSchema: Schema = {
          ...schema,
          id: nanoid(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => {
          const newSchemas = [...state.schemas, newSchema];
          if (isDevMode) saveSchemasToLocalFile(newSchemas);
          return {
            schemas: newSchemas,
            entities: { ...state.entities, [newSchema.name]: [] },
          };
        });
        get().addToast({ type: 'success', message: `Schema "${schema.name}" created successfully` });
      },

      updateSchema: (id, updates) => {
        set((state) => {
          const newSchemas = state.schemas.map((s) =>
            s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
          );
          if (isDevMode) saveSchemasToLocalFile(newSchemas);
          return { schemas: newSchemas };
        });
        get().addToast({ type: 'success', message: 'Schema updated successfully' });
        get().addToast({ type: 'success', message: 'Schema updated successfully' });
      },

      updateSchemaPosition: (id, position) => {
        set((state) => {
          const newSchemas = state.schemas.map((s) =>
            s.id === id ? { ...s, position, updatedAt: new Date().toISOString() } : s
          );
          if (isDevMode) saveSchemasToLocalFile(newSchemas);
          return { schemas: newSchemas };
        });
      },

      deleteSchema: (id) => {
        const schema = get().schemas.find((s) => s.id === id);
        if (!schema) return;

        set((state) => {
          const newEntities = { ...state.entities };
          delete newEntities[schema.name];
          const newSchemas = state.schemas.filter((s) => s.id !== id);

          if (isDevMode) {
            saveSchemasToLocalFile(newSchemas);
            deleteLocalSchemaFile(schema.name);
          }

          return {
            schemas: newSchemas,
            entities: newEntities,
            activeSchema: state.activeSchema === id ? null : state.activeSchema,
          };
        });
        get().addToast({ type: 'success', message: `Schema "${schema.name}" deleted` });
      },

      setActiveSchema: (id) => {
        set({ activeSchema: id, pagination: { page: 1, pageSize: 10, total: 0 }, selectedEntities: [] });
      },

      // Entity Actions
      addEntity: (schemaId, entity) => {
        const schema = get().schemas.find((s) => s.id === schemaId || s.name === schemaId);
        if (!schema) return;

        set((state) => ({
          entities: {
            ...state.entities,
            [schema.name]: [...(state.entities[schema.name] || []), { ...entity, id: entity.id || nanoid() }],
          },
        }));
        get().addToast({ type: 'success', message: 'Entity created successfully' });

        // Sync to local file in dev mode
        if (isDevMode) {
          get().syncToLocalFile(schema.name);
        }
      },

      updateEntity: (schemaId, id, updates) => {
        const schema = get().schemas.find((s) => s.id === schemaId || s.name === schemaId);
        if (!schema) return;

        set((state) => ({
          entities: {
            ...state.entities,
            [schema.name]: state.entities[schema.name].map((e) =>
              e.id === id ? { ...e, ...updates } : e
            ),
          },
        }));
        get().addToast({ type: 'success', message: 'Entity updated successfully' });

        // Sync to local file in dev mode
        if (isDevMode) {
          get().syncToLocalFile(schema.name);
        }
      },

      deleteEntity: (schemaId, id) => {
        const schema = get().schemas.find((s) => s.id === schemaId || s.name === schemaId);
        if (!schema) return;

        set((state) => ({
          entities: {
            ...state.entities,
            [schema.name]: state.entities[schema.name].filter((e) => e.id !== id),
          },
          selectedEntities: state.selectedEntities.filter((eid) => eid !== id),
        }));
        get().addToast({ type: 'success', message: 'Entity deleted' });

        // Sync to local file in dev mode
        if (isDevMode) {
          get().syncToLocalFile(schema.name);
        }
      },

      deleteMultipleEntities: (schemaId, ids) => {
        const schema = get().schemas.find((s) => s.id === schemaId || s.name === schemaId);
        if (!schema) return;

        set((state) => ({
          entities: {
            ...state.entities,
            [schema.name]: state.entities[schema.name].filter((e) => !ids.includes(e.id)),
          },
          selectedEntities: [],
        }));
        get().addToast({ type: 'success', message: `${ids.length} entities deleted` });

        // Sync to local file in dev mode
        if (isDevMode) {
          get().syncToLocalFile(schema.name);
        }
      },

      duplicateEntity: (schemaId, id) => {
        const schema = get().schemas.find((s) => s.id === schemaId || s.name === schemaId);
        if (!schema) return;

        const entity = get().entities[schema.name]?.find((e) => e.id === id);
        if (!entity) return;

        const newEntity = { ...entity, id: nanoid() };
        set((state) => ({
          entities: {
            ...state.entities,
            [schema.name]: [...(state.entities[schema.name] || []), newEntity],
          },
        }));
        get().addToast({ type: 'success', message: 'Entity duplicated' });

        // Sync to local file in dev mode
        if (isDevMode) {
          get().syncToLocalFile(schema.name);
        }
      },

      // Relationship Actions
      addRelationship: (relationship) => {
        const newRelationship: Relationship = {
          ...relationship,
          id: nanoid(),
        };

        set((state) => {
          // Update the source schema to reflect the reference
          const updatedSchemas = state.schemas.map((schema) => {
            if (schema.name === relationship.sourceSchema) {
              return {
                ...schema,
                updatedAt: new Date().toISOString(),
                fields: schema.fields.map((field) => {
                  if (field.name === relationship.sourceField) {
                    return {
                      ...field,
                      type: 'reference' as FieldType,
                      referenceSchema: relationship.targetSchema,
                      relationshipType: relationship.type,
                    };
                  }
                  return field;
                }),
              };
            }
            return schema;
          });

          if (isDevMode) {
            saveSchemasToLocalFile(updatedSchemas);
          }

          return {
            relationships: [...state.relationships, newRelationship],
            schemas: updatedSchemas,
          };
        });
        get().addToast({ type: 'success', message: 'Relationship created' });
      },

      updateRelationship: (id, updates) => {
        set((state) => ({
          relationships: state.relationships.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        }));
      },

      deleteRelationship: (id) => {
        set((state) => ({
          relationships: state.relationships.filter((r) => r.id !== id),
        }));
        get().addToast({ type: 'success', message: 'Relationship deleted' });
      },

      // UI Actions
      setActiveView: (view) => set({ activeView: view, selectedEntities: [] }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSearchQuery: (query) => set({ searchQuery: query }),
      setFilters: (filters) => set({ filters }),
      setSort: (sort) => set({ sort }),
      setPagination: (pagination) => set((state) => ({ pagination: { ...state.pagination, ...pagination } })),
      setSelectedEntities: (ids) => set({ selectedEntities: ids }),
      toggleEntitySelection: (id) => {
        set((state) => ({
          selectedEntities: state.selectedEntities.includes(id)
            ? state.selectedEntities.filter((eid) => eid !== id)
            : [...state.selectedEntities, id],
        }));
      },

      // Modal Actions
      openModal: (modal) => set({ modalOpen: modal }),
      closeModal: () => set({ modalOpen: null, editingEntity: null, editingSchema: null }),
      setEditingEntity: (entity) => set({ editingEntity: entity }),
      setEditingSchema: (schema) => set({ editingSchema: schema }),
      setEditingRelationship: (relationship) => set({ editingRelationship: relationship }),
      setImportModalOpen: (open) => set({ importModalOpen: open }),

      // Toast Actions
      addToast: (toast) => {
        const id = nanoid();
        set((state) => ({
          toasts: [...state.toasts, { ...toast, id }],
        }));
        setTimeout(() => {
          get().removeToast(id);
        }, toast.duration || 4000);
      },

      removeToast: (id) => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      },

      // Utility Actions
      importData: (data) => {
        set((state) => ({
          schemas: data.schemas || state.schemas,
          entities: data.entities || state.entities,
          relationships: data.relationships || state.relationships,
        }));
        get().addToast({ type: 'success', message: 'Data imported successfully' });
      },

      exportData: () => {
        const { schemas, entities, relationships } = get();
        return { schemas, entities, relationships };
      },

      getEntityCount: (schemaId) => {
        const schema = get().schemas.find((s) => s.id === schemaId || s.name === schemaId);
        if (!schema) return 0;
        return get().entities[schema.name]?.length || 0;
      },

      getFilteredEntities: (schemaId) => {
        const schema = get().schemas.find((s) => s.id === schemaId || s.name === schemaId);
        if (!schema) return [];

        let entities = get().entities[schema.name] || [];

        // Apply search
        const query = get().searchQuery.toLowerCase();
        if (query) {
          entities = entities.filter((entity) =>
            Object.values(entity).some((value) =>
              String(value).toLowerCase().includes(query)
            )
          );
        }

        // Apply filters
        const filters = get().filters;
        filters.forEach((filter) => {
          entities = entities.filter((entity) => {
            const value = entity[filter.field];
            switch (filter.operator) {
              case 'equals':
                return value === filter.value;
              case 'contains':
                return String(value).toLowerCase().includes(String(filter.value).toLowerCase());
              case 'gt':
                return Number(value) > Number(filter.value);
              case 'lt':
                return Number(value) < Number(filter.value);
              case 'gte':
                return Number(value) >= Number(filter.value);
              case 'lte':
                return Number(value) <= Number(filter.value);
              default:
                return true;
            }
          });
        });

        // Apply sort
        const sort = get().sort;
        if (sort) {
          entities = [...entities].sort((a, b) => {
            const aVal = a[sort.field];
            const bVal = b[sort.field];
            if (aVal === bVal) return 0;
            const comparison = aVal < bVal ? -1 : 1;
            return sort.direction === 'asc' ? comparison : -comparison;
          });
        }

        return entities;
      },

      // Dev Mode
      devMode: isDevMode,

      loadFromLocalFiles: async () => {
        if (!isDevMode) return;

        try {
          const { schemas: localSchemas, entities: localEntities } = await loadFromLocalFiles();

          if (localSchemas.length > 0 || Object.keys(localEntities).length > 0) {
            set((state) => ({
              schemas: localSchemas.length > 0 ? localSchemas : state.schemas,
              entities: Object.keys(localEntities).length > 0 ? localEntities : state.entities,
              activeSchema: localSchemas.length > 0 ? localSchemas[0].id : state.activeSchema,
            }));
            get().addToast({ type: 'info', message: `Loaded ${Object.keys(localEntities).length} schemas from local files` });
          }
        } catch (err) {
          console.error('Failed to load from local files:', err);
        }
      },

      syncToLocalFile: async (schemaName: string) => {
        if (!isDevMode) return;

        try {
          const entities = get().entities[schemaName];
          if (entities) {
            await saveToLocalFile(schemaName, entities);
          }
        } catch (err) {
          console.error(`Failed to sync ${schemaName} to local file:`, err);
          get().addToast({ type: 'error', message: `Failed to save ${schemaName} to file` });
        }
      },

      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'dataforge-storage',
      partialize: (state) => ({
        schemas: state.schemas,
        entities: state.entities,
        relationships: state.relationships,
        theme: state.theme,
        importModalOpen: state.importModalOpen,
      }),
    }
  )
);
