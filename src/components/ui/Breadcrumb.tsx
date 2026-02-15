// DataForge - Breadcrumb Navigation Component
import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { useStore } from '../../stores/useStore';

interface BreadcrumbItem {
    label: string;
    view?: string;
    icon?: React.ReactNode;
}

const VIEW_LABELS: Record<string, string> = {
    dashboard: 'Dashboard',
    schemas: 'Schemas',
    entities: 'Entities',
    relationships: 'Relationships',
    visualize: 'Visualize',
    settings: 'Settings',
    'dev-data': 'Dev Data',
    'schema-details': 'Schema Details',
    'entity-details': 'Entity Details',
    'relationship-details': 'Relationship Details',
};

export const Breadcrumb: React.FC = () => {
    const { activeView, setActiveView, activeSchema, schemas } = useStore();

    const crumbs: BreadcrumbItem[] = [
        { label: 'Home', view: 'dashboard', icon: <Home className="w-3.5 h-3.5" /> },
    ];

    // Build breadcrumb trail based on current view
    if (activeView !== 'dashboard') {
        // Parent view for detail pages
        if (activeView === 'schema-details') {
            crumbs.push({ label: 'Schemas', view: 'schemas' });
        } else if (activeView === 'entity-details') {
            crumbs.push({ label: 'Entities', view: 'entities' });
        } else if (activeView === 'relationship-details') {
            crumbs.push({ label: 'Relationships', view: 'relationships' });
        }

        // Current view
        const currentLabel = VIEW_LABELS[activeView] || activeView;
        crumbs.push({ label: currentLabel });

        // Schema context
        if (activeSchema && ['entities', 'entity-details'].includes(activeView)) {
            const schema = schemas.find(s => s.id === activeSchema);
            if (schema) {
                crumbs.push({ label: schema.name });
            }
        }
    }

    if (crumbs.length <= 1) return null; // Don't show on dashboard

    return (
        <nav
            className="flex items-center gap-1 text-xs text-muted-foreground mb-4 px-1"
            aria-label="Breadcrumb"
        >
            {crumbs.map((crumb, i) => (
                <React.Fragment key={i}>
                    {i > 0 && <ChevronRight className="w-3 h-3 opacity-40 flex-shrink-0" />}
                    {crumb.view && i < crumbs.length - 1 ? (
                        <button
                            onClick={() => setActiveView(crumb.view as any)}
                            className="flex items-center gap-1 hover:text-foreground transition-colors rounded px-1 py-0.5 hover:bg-muted/50"
                        >
                            {crumb.icon}
                            <span>{crumb.label}</span>
                        </button>
                    ) : (
                        <span className={`flex items-center gap-1 px-1 py-0.5 ${i === crumbs.length - 1 ? 'text-foreground font-medium' : ''}`}>
                            {crumb.icon}
                            <span>{crumb.label}</span>
                        </span>
                    )}
                </React.Fragment>
            ))}
        </nav>
    );
};
