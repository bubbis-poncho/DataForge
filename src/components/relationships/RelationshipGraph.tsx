// DataForge - Ultimate Relationship Graph
// Rich schema nodes, animated edges with cardinality, dagre auto-layout,
// drag-to-connect, dot-grid background, color legend, fit-to-view
import React, { useCallback, useMemo, useState, useRef, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Panel,
  Node,
  Edge,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  MarkerType,
  ConnectionMode,
  Position,
  Handle,
  type Connection,
  type EdgeProps,
  getBezierPath,
  EdgeLabelRenderer,
  BackgroundVariant,
  useReactFlow,
  type ReactFlowInstance,
  BaseEdge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import Dagre from '@dagrejs/dagre';
import { useStore } from '../../stores/useStore';
import { Card, CardHeader, CardContent, Button } from '../ui';
import { EditableLabel } from '../ui/EditableLabel';
import {
  Layers,
  Database,
  Key,
  Hash,
  Calendar,
  ToggleLeft,
  List,
  Braces,
  Link2,
  Type,
  Plus,
  Trash2,
  LayoutGrid,
  Info,
  GitBranch,
  Maximize2,
  Shuffle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { Schema, SchemaField, RelationshipType } from '../../types';

// ─── Color System ───────────────────────────────────────────
const SCHEMA_COLORS = [
  { bg: '#6366F1', glow: 'rgba(99, 102, 241, 0.3)', label: 'Indigo' },
  { bg: '#8B5CF6', glow: 'rgba(139, 92, 246, 0.3)', label: 'Violet' },
  { bg: '#EC4899', glow: 'rgba(236, 72, 153, 0.3)', label: 'Pink' },
  { bg: '#10B981', glow: 'rgba(16, 185, 129, 0.3)', label: 'Emerald' },
  { bg: '#F59E0B', glow: 'rgba(245, 158, 11, 0.3)', label: 'Amber' },
  { bg: '#3B82F6', glow: 'rgba(59, 130, 246, 0.3)', label: 'Blue' },
  { bg: '#EF4444', glow: 'rgba(239, 68, 68, 0.3)', label: 'Red' },
  { bg: '#14B8A6', glow: 'rgba(20, 184, 166, 0.3)', label: 'Teal' },
  { bg: '#F97316', glow: 'rgba(249, 115, 22, 0.3)', label: 'Orange' },
  { bg: '#06B6D4', glow: 'rgba(6, 182, 212, 0.3)', label: 'Cyan' },
];

const RELATIONSHIP_STYLES: Record<RelationshipType, { color: string; label: string; symbol: string }> = {
  'one-to-one': { color: '#3B82F6', label: '1 : 1', symbol: '1──1' },
  'one-to-many': { color: '#10B981', label: '1 : *', symbol: '1──*' },
  'many-to-one': { color: '#F59E0B', label: '* : 1', symbol: '*──1' },
  'many-to-many': { color: '#EC4899', label: '* : *', symbol: '*──*' },
};

// ─── Field Type Icons ───────────────────────────────────────
const fieldTypeIcons: Record<string, React.ReactNode> = {
  string: <Type className="w-3 h-3" />,
  number: <Hash className="w-3 h-3" />,
  boolean: <ToggleLeft className="w-3 h-3" />,
  date: <Calendar className="w-3 h-3" />,
  array: <List className="w-3 h-3" />,
  object: <Braces className="w-3 h-3" />,
  enum: <Layers className="w-3 h-3" />,
  reference: <Link2 className="w-3 h-3" />,
};

// ─── Dagre Auto-Layout ──────────────────────────────────────
const getAutoLayout = (nodes: Node[], edges: Edge[], direction: 'TB' | 'LR' = 'TB') => {
  const g = new Dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: direction,
    nodesep: 80,
    ranksep: 120,
    edgesep: 40,
    marginx: 50,
    marginy: 50,
  });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: 240, height: 160 });
  });

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  Dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: pos.x - 120,
        y: pos.y - 80,
      },
    };
  });
};

// ─── Custom Schema Node ─────────────────────────────────────
interface SchemaNodeData {
  [key: string]: unknown;
  label: string;
  fields: SchemaField[];
  entityCount: number;
  color: string;
  glow: string;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
  fieldCount: number;
  hasRelationships: boolean;
  connectedFields: Set<string>;
  onAddRelationship: (id: string) => void;
  onManageFields: (id: string) => void;
  onBrowseData: (id: string) => void;
  onRename: (newName: string) => void;
  onAddField: () => void;
  onDelete: () => void;
}

const SchemaNode = ({ id, data, selected }: { id: string; data: SchemaNodeData; selected?: boolean }) => {
  const maxFieldsShown = 5;
  const fieldsToShow = data.isExpanded ? data.fields : data.fields.slice(0, maxFieldsShown);
  const hasMore = data.fields.length > maxFieldsShown;

  return (
    <div
      className={`
        rounded-lg overflow-hidden transition-all duration-300 min-w-[240px] max-w-[280px]
        border-2 bg-card group/node
        ${selected ? 'ring-2 ring-offset-2 ring-offset-background' : ''}
      `}
      style={{
        borderColor: data.color,
        boxShadow: selected
          ? `0 0 24px ${data.glow}, 0 4px 12px rgba(0,0,0,0.4)`
          : `0 0 12px ${data.glow}, 0 2px 8px rgba(0,0,0,0.3)`,
      }}
    >
      {/* Header */}
      <div
        className="px-3 py-2.5 flex items-center justify-between"
        style={{ backgroundColor: `${data.color}15` }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Database className="w-4 h-4 flex-shrink-0" style={{ color: data.color }} />
          <EditableLabel
            initialValue={data.label}
            onSave={data.onRename}
            className="font-semibold text-sm text-foreground truncate block"
            inputClassName="text-sm font-semibold"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Are you sure you want to delete schema "${data.label}"?`)) {
                data.onDelete();
              }
            }}
            className="text-muted-foreground hover:text-red-500 opacity-0 group-hover/node:opacity-100 transition-opacity p-1"
            title="Delete Schema"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <span
            className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
            style={{ backgroundColor: `${data.color}25`, color: data.color }}
          >
            {data.entityCount} rows
          </span>
        </div>
      </div>

      {/* Field List */}
      <div className="px-2 py-1.5">
        {fieldsToShow.map((field, i) => (
          <div
            key={field.id}
            className={`
              flex items-center gap-2 px-1.5 py-1 rounded text-xs transition-colors group
              ${data.connectedFields.has(field.name) ? 'bg-muted/50' : 'hover:bg-muted/30'}
            `}
            onClick={(e) => {
              e.stopPropagation();
              data.onManageFields(id); // Using manage fields for now as "Edit Field"
            }}
            title="Click to edit fields"
          >
            <span className={`flex-shrink-0 ${data.connectedFields.has(field.name) ? '' : 'text-muted-foreground'}`}>
              {data.connectedFields.has(field.name) ? <Link2 className="w-3 h-3" style={{ color: data.color }} /> : (fieldTypeIcons[field.type] || <Type className="w-3 h-3" />)}
            </span>
            <span className={`truncate flex-1 font-medium ${data.connectedFields.has(field.name) ? 'text-foreground' : 'text-foreground/90'}`}>{field.name}</span>
            {field.validation?.required && (
              <span className="text-status-critical text-[9px] flex-shrink-0">REQ</span>
            )}
            {field.validation?.unique && (
              <Key className="w-3 h-3 text-status-warning flex-shrink-0" />
            )}
            <span className="text-muted-foreground text-[10px] flex-shrink-0">{field.type}</span>
          </div>
        ))}

        {/* Add Field Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            data.onAddField();
          }}
          className="flex items-center gap-2 w-full px-1.5 py-1.5 text-xs text-muted-foreground hover:text-brand-primary hover:bg-brand-primary/10 rounded transition-colors mt-1 mb-1"
        >
          <Plus className="w-3 h-3" />
          <span>Add Field</span>
        </button>

        {!data.isExpanded && hasMore && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              data.onToggleExpand(id);
            }}
            className="flex items-center gap-1 w-full px-1.5 py-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors justify-center mt-0.5"
          >
            <ChevronDown className="w-3 h-3" />
            <span>+{data.fields.length - maxFieldsShown} more fields</span>
          </button>
        )}
        {data.isExpanded && hasMore && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              data.onToggleExpand(id);
            }}
            className="flex items-center gap-1 w-full px-1.5 py-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors justify-center mt-0.5"
          >
            <ChevronUp className="w-3 h-3" />
            <span>Show less</span>
          </button>
        )}
      </div>

      {/* Footer */}
      <div
        className="px-3 py-1.5 border-t flex items-center justify-between"
        style={{ borderColor: `${data.color}20` }}
      >
        <span className="text-[10px] text-muted-foreground">
          {data.fieldCount} fields
        </span>
        {data.hasRelationships ? (
          <div className="flex items-center gap-1">
            <GitBranch className="w-3 h-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">linked</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 animate-pulse">
            <Info className="w-3 h-3 text-status-warning" />
            <span className="text-[10px] text-status-warning font-medium">unlinked</span>
          </div>
        )}
      </div>

      {/* Action Bloom (Floating shortcuts for isolated schemas) */}
      {!data.hasRelationships && selected && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full pb-2 animate-scale-in">
          <div className="bg-card border border-border shadow-seb-m rounded-full px-2 py-1 flex items-center gap-1">
            <button
              onClick={(e) => { e.stopPropagation(); data.onAddRelationship(id); }}
              className="p-1.5 hover:bg-muted rounded-full text-brand-primary hover:text-brand-secondary transition-colors"
              title="Add Relationship"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-3 bg-border" />
            <button
              onClick={(e) => { e.stopPropagation(); data.onManageFields(id); }}
              className="p-1.5 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground transition-colors"
              title="Manage Fields"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-3 bg-border" />
            <button
              onClick={(e) => { e.stopPropagation(); data.onBrowseData(id); }}
              className="p-1.5 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground transition-colors"
              title="Browse Data"
            >
              <Database className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Connection Handles */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !border-2 !bg-card !rounded-full transition-all hover:!scale-125"
        style={{ borderColor: data.color }}
      />
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !border-2 !bg-card !rounded-full transition-all hover:!scale-125"
        style={{ borderColor: data.color }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!w-3 !h-3 !border-2 !bg-card !rounded-full transition-all hover:!scale-125"
        style={{ borderColor: data.color }}
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!w-3 !h-3 !border-2 !bg-card !rounded-full transition-all hover:!scale-125"
        style={{ borderColor: data.color }}
      />
    </div>
  );
};

// ─── Custom Relationship Edge ───────────────────────────────
interface RelationshipEdgeData {
  [key: string]: unknown;
  label: string;
  relType: RelationshipType;
  sourceField: string;
  targetField: string;
  onEdit: (id: string) => void;
}

const RelationshipEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps) => {
  const edgeData = data as unknown as RelationshipEdgeData;
  const style = RELATIONSHIP_STYLES[edgeData?.relType || 'one-to-many'];

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.25,
  });

  return (
    <>
      {/* Glow effect */}
      <BaseEdge
        id={`${id}-glow`}
        path={edgePath}
        style={{
          stroke: style.color,
          strokeWidth: selected ? 6 : 4,
          opacity: selected ? 0.25 : 0.1,
          filter: 'blur(4px)',
        }}
      />
      {/* Main edge */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: style.color,
          strokeWidth: selected ? 2.5 : 1.5,
          strokeDasharray: edgeData?.relType === 'many-to-many' ? '6 3' : undefined,
        }}
        markerEnd={`url(#marker-${edgeData?.relType})`}
      />
      {/* Label */}
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan absolute pointer-events-auto"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          }}
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              edgeData?.onEdit(id);
            }}
            className={`
              px-2 py-1 rounded-md text-[10px] font-semibold border backdrop-blur-sm
              transition-all duration-200 cursor-pointer shadow-sm
              ${selected ? 'scale-110 shadow-lg ring-2 ring-primary/20' : 'hover:scale-105 hover:shadow-md hover:bg-card'}
            `}
            style={{
              backgroundColor: selected ? `${style.color}25` : `${style.color}15`,
              borderColor: selected ? style.color : `${style.color}40`,
              color: style.color,
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="opacity-75">{style.symbol}</span>
              {selected && <span className="text-[8px] uppercase tracking-wider">Edit</span>}
            </div>
            <div className="text-[9px] opacity-70 mt-0.5 text-center">
              {edgeData?.sourceField} → {edgeData?.targetField}
            </div>
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

// ─── Color Legend Panel ─────────────────────────────────────
const ColorLegend: React.FC<{
  schemas: Schema[];
  relationships: { type: RelationshipType }[];
  visible: boolean;
}> = ({ schemas, relationships, visible }) => {
  if (!visible) return null;

  const uniqueRelTypes = [...new Set(relationships.map(r => r.type))];

  return (
    <div className="bg-card/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-lg min-w-[160px]">
      <h4 className="text-[11px] font-semibold text-foreground mb-2 uppercase tracking-wider">Schemas</h4>
      <div className="space-y-1 mb-3">
        {schemas.map((schema, i) => (
          <div key={schema.id} className="flex items-center gap-2">
            <div
              className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
              style={{ backgroundColor: SCHEMA_COLORS[i % SCHEMA_COLORS.length].bg }}
            />
            <span className="text-[10px] text-foreground/80 truncate">{schema.name}</span>
          </div>
        ))}
      </div>
      {uniqueRelTypes.length > 0 && (
        <>
          <h4 className="text-[11px] font-semibold text-foreground mb-2 uppercase tracking-wider">Connections</h4>
          <div className="space-y-1">
            {uniqueRelTypes.map(type => (
              <div key={type} className="flex items-center gap-2">
                <div
                  className="w-5 h-0.5 rounded flex-shrink-0"
                  style={{
                    backgroundColor: RELATIONSHIP_STYLES[type].color,
                    borderBottom: type === 'many-to-many' ? '1px dashed' : undefined,
                  }}
                />
                <span className="text-[10px] text-foreground/80">{RELATIONSHIP_STYLES[type].label}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ─── Graph Stats Bar ────────────────────────────────────────
const GraphStatsBar: React.FC<{
  schemaCount: number;
  relationshipCount: number;
  totalEntities: number;
}> = ({ schemaCount, relationshipCount, totalEntities }) => (
  <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
    <div className="flex items-center gap-1.5">
      <Database className="w-3.5 h-3.5" />
      <span>{schemaCount} schemas</span>
    </div>
    <div className="flex items-center gap-1.5">
      <GitBranch className="w-3.5 h-3.5" />
      <span>{relationshipCount} relationships</span>
    </div>
    <div className="flex items-center gap-1.5">
      <Layers className="w-3.5 h-3.5" />
      <span>{totalEntities.toLocaleString()} total entities</span>
    </div>
  </div>
);

// ─── Marker Definitions ─────────────────────────────────────
const EdgeMarkerDefs = () => (
  <svg style={{ position: 'absolute', top: 0, left: 0, width: 0, height: 0 }}>
    <defs>
      {Object.entries(RELATIONSHIP_STYLES).map(([type, style]) => (
        <marker
          key={type}
          id={`marker-${type}`}
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 12 6 L 0 12 z" fill={style.color} />
        </marker>
      ))}
    </defs>
  </svg>
);

// ─── Main Graph Component ───────────────────────────────────
const nodeTypes = { schemaNode: SchemaNode };
const edgeTypes = { relationship: RelationshipEdge };

// ─── Connection Context Store ───
// Minimal local state to pass connection data to the modal
export let connectionContext = { source: '', target: '' };

export const resetConnectionContext = () => {
  connectionContext = { source: '', target: '' };
};

const RelationshipGraphInner: React.FC = () => {
  const {
    schemas,
    entities,
    relationships,
    openModal,
    setActiveSchema,
    addSchema,
    updateSchema,
    deleteSchema,
    setEditingSchema,
    updateSchemaPosition,
    activeSchema // to know if we are focusing on one
  } = useStore();
  const { fitView, screenToFlowPosition, getNodes } = useReactFlow();
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [showLegend, setShowLegend] = useState(true);
  const [layoutDirection, setLayoutDirection] = useState<'TB' | 'LR'>('LR');
  const initialLayoutDone = useRef(false);

  const toggleExpand = useCallback((nodeId: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, []);

  // Build nodes
  const builtNodes: Node[] = useMemo(() => {
    return schemas.map((schema, index) => {
      const color = SCHEMA_COLORS[index % SCHEMA_COLORS.length];
      const entityCount = entities[schema.name]?.length || 0;
      const hasRels = relationships.some(
        r => r.sourceSchema === schema.name || r.targetSchema === schema.name
      );

      return {
        id: schema.id,
        type: 'schemaNode',
        position: { x: 0, y: 0 }, // Will be set by dagre
        data: {
          label: schema.name,
          fields: schema.fields,
          entityCount,
          color: color.bg,
          glow: color.glow,
          isExpanded: expandedNodes.has(schema.id),
          onToggleExpand: toggleExpand,
          fieldCount: schema.fields.length,
          hasRelationships: hasRels,
          connectedFields: new Set(
            relationships
              .filter(r => r.sourceSchema === schema.name || r.targetSchema === schema.name)
              .map(r => r.sourceSchema === schema.name ? r.sourceField : r.targetField)
          ),
          onAddRelationship: (id: string) => {
            const s = schemas.find(schema => schema.id === id);
            if (s) {
              connectionContext = { source: s.id, target: '' };
              useStore.getState().openModal('new-relationship');
            }
          },
          onManageFields: (id: string) => {
            const s = schemas.find(schema => schema.id === id);
            if (s) {
              useStore.getState().setEditingSchema(s);
              useStore.getState().setActiveView('schema-details');
            }
          },
          onBrowseData: (id: string) => {
            const s = schemas.find(schema => schema.id === id);
            if (s) {
              useStore.getState().setActiveSchema(s.id);
              useStore.getState().setActiveView('entities');
            }
          },
          onRename: (newName: string) => {
            updateSchema(schema.id, { name: newName });
          },
          onDelete: () => {
            deleteSchema(schema.id);
          },
          onAddField: () => {
            // Open detailed editor or simple prompt?
            // For Visual Forge, let's open the Modal for now or side panel
            setEditingSchema(schema);
            // We might want a specific mode to just add field?
            // For now simpler: open SchemaDetails or SchemaForm
            useStore.getState().openModal('edit-schema');
          }
        } as SchemaNodeData,
      };
    });
  }, [schemas, entities, relationships, expandedNodes, toggleExpand, addSchema, updateSchema, deleteSchema, openModal, setEditingSchema, setActiveSchema]);

  // Build edges
  const builtEdges: Edge[] = useMemo(() => {
    return relationships
      .map((rel) => {
        const sourceSchema = schemas.find(s => s.name === rel.sourceSchema);
        const targetSchema = schemas.find(s => s.name === rel.targetSchema);
        if (!sourceSchema || !targetSchema) return null;

        return {
          id: rel.id,
          source: sourceSchema.id,
          target: targetSchema.id,
          type: 'relationship',
          data: {
            label: `${rel.sourceField} → ${rel.targetField}`,
            relType: rel.type,
            sourceField: rel.sourceField,
            targetField: rel.targetField,
            onEdit: (id: string) => {
              const r = relationships.find(rel => rel.id === id);
              if (r) {
                useStore.getState().setEditingRelationship(r);
                useStore.getState().openModal('edit-relationship');
              }
            }
          } as RelationshipEdgeData,
        };
      })
      .filter(Boolean) as Edge[];
  }, [relationships, schemas]);

  // Apply dagre layout OR use existing positions
  const layoutedNodes = useMemo(() => {
    if (builtNodes.length === 0) return [];

    // Check if any node is missing position or if we want to force auto-layout
    // For now, if ALL nodes have positions, we respect them. If ANY is missing (like new ones without pos), we might need logic.
    // Simpler approach for Visual Forge:
    // 1. If builtNodes have overrides from DnD, they update store.
    // 2. Initial load: use store positions. If (0,0), run Dagre.
    // 3. We only run Dagre if we explicitly ask for it OR if it's the very first render and no positions exist.

    const nodesWithPositions = builtNodes.map(node => {
      const schema = schemas.find(s => s.id === node.id);
      if (schema?.position) {
        return { ...node, position: schema.position };
      }
      return node;
    });

    const unpositionedCount = nodesWithPositions.filter(n => n.position.x === 0 && n.position.y === 0).length;

    // Only auto-layout if significantly unpositioned (e.g. init) and we haven't manually laid out yet.
    // Or if user explicitly requests layout.
    // For this implementation, we will use Dagre primarily unless manual override exists.
    // BUT 'Visual Forge' implies manual control.

    // Hybrid: Run Dagre only on nodes that are at (0,0) (newly created ones might default there).
    // Actually, `getAutoLayout` returns new positions for ALL nodes.
    // Let's stick to: Use Store Position if available. Else (0,0).
    // If we want "Auto Layout" feature, we trigger it via button.

    // IF many nodes are at 0,0 (initial import), run auto layout once.
    if (unpositionedCount === builtNodes.length && unpositionedCount > 0) {
      return getAutoLayout(builtNodes, builtEdges, layoutDirection);
    }

    return nodesWithPositions;

  }, [builtNodes, builtEdges, layoutDirection, schemas]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(builtEdges);

  // Sync when data changes, BUT preserve current positions if creating items manually
  useEffect(() => {
    // Merging logic:
    // When schemas change (e.g. rename), we want to keep current node positions from ReactFlow state
    // instead of resetting to store positions immediately, UNLESS store positions updated.

    setNodes((nds) => {
      // Map current nodes to a lookup for positions
      const positionMap = new Map(nds.map(n => [n.id, n.position]));

      return layoutedNodes.map(n => {
        // If the layoutedNode comes from store with (0,0), might want to keep current dragging position?
        // Actually `layoutedNodes` already respects store.position.
        // If store is updated, we follow it.
        return n;
      });
    });
    setEdges(builtEdges);
  }, [layoutedNodes, builtEdges, setNodes, setEdges]);

  // Fit view after initial layout
  useEffect(() => {
    if (layoutedNodes.length > 0 && !initialLayoutDone.current) {
      initialLayoutDone.current = true;
      // Small delay to let React Flow render the nodes first
      setTimeout(() => fitView({ padding: 0.15, duration: 600 }), 100);
    }
  }, [layoutedNodes, fitView]);

  // Handle drag-to-connect
  const onConnect = useCallback(
    (connection: Connection) => {
      const sourceSchema = schemas.find(s => s.id === connection.source);
      const targetSchema = schemas.find(s => s.id === connection.target);
      if (sourceSchema && targetSchema) {
        connectionContext = { source: sourceSchema.id, target: targetSchema.id };
        useStore.getState().openModal('new-relationship');
      }
    },
    [schemas]
  );

  const onNodeDragStop = useCallback((event: React.MouseEvent, node: Node, nodes: Node[]) => {
    // Save new position
    updateSchemaPosition(node.id, node.position);
  }, [updateSchemaPosition]);

  const onPaneClick = useCallback((event: React.MouseEvent) => {
    // Logic for deselecting or handling pane clicks if needed
  }, []);

  const onPaneDoubleClick = useCallback((event: React.MouseEvent) => {
    // Create new Schema at mouse position
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    addSchema({
      name: `new_schema_${Math.floor(Math.random() * 1000)}`,
      description: '',
      fields: [{ id: 'id', name: 'id', type: 'string', validation: { required: true, unique: true } }],
      position: position,
    });
  }, [screenToFlowPosition, addSchema]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setActiveSchema(node.id);
  }, [setActiveSchema]);

  const handleAutoLayout = useCallback(() => {
    const newNodes = getAutoLayout(nodes, edges, layoutDirection);
    setNodes(newNodes);
    setTimeout(() => fitView({ padding: 0.15, duration: 500 }), 50);
  }, [nodes, edges, layoutDirection, setNodes, fitView]);
  const toggleLayoutDirection = useCallback(() => {
    const newDir = layoutDirection === 'TB' ? 'LR' : 'TB';
    setLayoutDirection(newDir);
    const newNodes = getAutoLayout(builtNodes, builtEdges, newDir);
    setNodes(newNodes);
    setTimeout(() => fitView({ padding: 0.15, duration: 500 }), 50);
  }, [layoutDirection, builtNodes, builtEdges, setNodes, fitView]);

  const totalEntities = useMemo(
    () => Object.values(entities).reduce((sum, arr) => sum + (arr?.length || 0), 0),
    [entities]
  );

  return (
    <div className="h-full">
      <Card className="h-full flex flex-col">
        <CardHeader className="flex-shrink-0 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Relationship Graph</h2>
              <GraphStatsBar
                schemaCount={schemas.length}
                relationshipCount={relationships.length}
                totalEntities={totalEntities}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowLegend(v => !v)}
                className={`p-2 rounded-md border transition-all text-xs ${showLegend
                  ? 'bg-brand-primary/10 border-brand-primary/30 text-brand-secondary'
                  : 'bg-card border-border text-muted-foreground hover:text-foreground'
                  }`}
                title="Toggle legend"
              >
                <Info className="w-4 h-4" />
              </button>
              <button
                onClick={toggleLayoutDirection}
                className="p-2 rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                title={`Switch to ${layoutDirection === 'TB' ? 'horizontal' : 'vertical'} layout`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={handleAutoLayout}
                className="p-2 rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                title="Re-arrange layout"
              >
                <Shuffle className="w-4 h-4" />
              </button>
              <button
                onClick={() => fitView({ padding: 0.15, duration: 400 })}
                className="p-2 rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                title="Fit to view"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 p-0">
          <div className="h-[600px] rounded-b-lg overflow-hidden relative">
            <EdgeMarkerDefs />
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onNodeDragStop={onNodeDragStop}
              onPaneClick={onPaneClick}
              onPaneDoubleClick={onPaneDoubleClick}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              connectionMode={ConnectionMode.Loose}
              fitView
              fitViewOptions={{ padding: 0.15 }}
              minZoom={0.1}
              maxZoom={2.5}
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{
                type: 'relationship',
              }}
              connectionLineStyle={{
                stroke: '#6366F1',
                strokeWidth: 2,
                strokeDasharray: '6 3',
              }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={24}
                size={1.5}
                color="hsl(var(--muted-foreground) / 0.15)"
              />
              <Controls
                className="!bg-card !border-border !rounded-lg !shadow-seb-m [&>button]:!border-border [&>button]:!bg-card [&>button]:!fill-foreground [&>button:hover]:!bg-muted"
                showInteractive={false}
              />
              <MiniMap
                className="!bg-card/90 !border-border !rounded-lg !shadow-seb-m"
                nodeColor={(node) => (node.data as unknown as SchemaNodeData).color}
                maskColor="rgba(0, 0, 0, 0.5)"
                pannable
                zoomable
              />

              {/* Legend Panel */}
              <Panel position="top-left">
                <ColorLegend
                  schemas={schemas}
                  relationships={relationships}
                  visible={showLegend}
                />
              </Panel>

              {/* Empty state */}
              {schemas.length === 0 && (
                <Panel position="top-center">
                  <div className="bg-card/90 backdrop-blur-sm border border-border rounded-lg p-6 text-center mt-20">
                    <Database className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-40" />
                    <p className="text-sm font-medium text-foreground">No schemas to visualize</p>
                    <p className="text-xs text-muted-foreground mt-1">Create schemas and relationships to see them here</p>
                  </div>
                </Panel>
              )}

              {/* Drag to connect hint */}
              {schemas.length > 1 && relationships.length === 0 && (
                <Panel position="bottom-center">
                  <div className="bg-card/90 backdrop-blur-sm border border-border rounded-lg px-4 py-2 flex items-center gap-2 animate-pulse">
                    <Link2 className="w-4 h-4 text-brand-secondary" />
                    <span className="text-xs text-muted-foreground">
                      Drag between node handles to create a relationship
                    </span>
                  </div>
                </Panel>
              )}
            </ReactFlow>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Wrap with ReactFlowProvider for useReactFlow hook
export const RelationshipGraph: React.FC = () => (
  <ReactFlowProvider>
    <RelationshipGraphInner />
  </ReactFlowProvider>
);
