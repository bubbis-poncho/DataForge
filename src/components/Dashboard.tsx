// DataForge - Dashboard Component
import React from 'react';
import { Database, FileJson, Link, TrendingUp, Users, FileText, MessageSquare, Activity } from 'lucide-react';
import { useStore } from '../stores/useStore';
import { Card, CardHeader, CardContent, Badge } from './ui';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color, subtitle }) => (
  <Card hover className="relative overflow-hidden border-neutral-L3-02/10 shadow-seb-s hover:shadow-seb-m transition-all duration-300">
    <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full opacity-[0.03]" style={{ backgroundColor: color }} />
    <CardContent className="flex items-center gap-5 p-6">
      <div className="relative p-4 rounded-xl shadow-sm overflow-hidden">
        <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundColor: color }} />
        <div style={{ color }} className="relative opacity-90">{React.cloneElement(icon as React.ReactElement, { size: 28 })}</div>
      </div>
      <div>
        <p className="text-[11px] font-bold text-neutral-L3-03 uppercase tracking-[0.1em]">{title}</p>
        <p className="text-3xl font-semibold text-neutral-L3-01 mt-1 tracking-tight leading-none">{value}</p>
        {subtitle && <p className="text-detail text-neutral-L3-03 mt-1.5 font-medium">{subtitle}</p>}
      </div>
    </CardContent>
  </Card>
);

export const Dashboard: React.FC = () => {
  const { schemas, entities, relationships, openModal, setImportModalOpen, setActiveSchema, activeSchema } = useStore();

  // Calculate stats
  const totalEntities = Object.values(entities).reduce((sum, arr) => sum + arr.length, 0);
  const totalRelationships = relationships.length;

  // Get top schemas by entity count
  const schemaStats = schemas.map(schema => ({
    name: schema.name,
    count: entities[schema.name]?.length || 0,
    fields: schema.fields.length,
  })).sort((a, b) => b.count - a.count);

  // Recent activity (simulated)
  const recentActivity = [
    { type: 'entity', action: 'created', target: 'post', name: 'Getting Started with DataForge', time: '2 hours ago' },
    { type: 'entity', action: 'updated', target: 'user', name: 'Alice Johnson', time: '4 hours ago' },
    { type: 'schema', action: 'created', target: 'schema', name: 'products', time: '1 day ago' },
    { type: 'relationship', action: 'defined', target: 'relationship', name: 'posts → users', time: '2 days ago' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your data</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Schemas"
          value={schemas.length}
          icon={<Database className="w-6 h-6" />}
          color="hsl(var(--primary))"
        />
        <StatCard
          title="Total Entities"
          value={totalEntities}
          icon={<FileJson className="w-6 h-6" />}
          color="hsl(var(--status-info))"
        />
        <StatCard
          title="Relationships"
          value={totalRelationships}
          icon={<Link className="w-6 h-6" />}
          color="hsl(var(--status-warning))"
        />
        <StatCard
          title="Avg. Fields/Schema"
          value={schemas.length > 0
            ? (schemas.reduce((sum, s) => sum + s.fields.length, 0) / schemas.length).toFixed(1)
            : 0
          }
          icon={<TrendingUp className="w-6 h-6" />}
          color="hsl(var(--status-positive))"
        />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Schema Distribution */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-foreground">Schema Distribution</h2>
            <p className="text-sm text-muted-foreground">Entities per schema</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {schemaStats.map((stat, index) => {
                const percentage = totalEntities > 0 ? (stat.count / totalEntities) * 100 : 0;
                const colors = [
                  'hsl(var(--primary))',
                  'hsl(var(--status-positive))',
                  'hsl(var(--brand-accent))',
                  'hsl(var(--status-info))',
                  'hsl(var(--status-warning))',
                  'hsl(var(--foreground))'
                ];
                const color = colors[index % colors.length];

                return (
                  <div key={stat.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-foreground capitalize">{stat.name}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="default">{stat.fields} fields</Badge>
                        <span className="text-sm text-muted-foreground">{stat.count}</span>
                      </div>
                    </div>
                    <div className="h-2 bg-border rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
              {schemaStats.length === 0 && (
                <p className="text-center text-muted-foreground py-4">No schemas yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
            <p className="text-sm text-muted-foreground">Latest changes</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className={`
                    p-2 rounded-lg mt-0.5
                    ${activity.type === 'entity' ? 'bg-primary/10' : ''}
                    ${activity.type === 'schema' ? 'bg-violet-500/10' : ''}
                    ${activity.type === 'relationship' ? 'bg-pink-500/10' : ''}
                  `}>
                    {activity.type === 'entity' && <FileText className="w-4 h-4 text-primary" />}
                    {activity.type === 'schema' && <Database className="w-4 h-4 text-violet-400" />}
                    {activity.type === 'relationship' && <Link className="w-4 h-4 text-pink-400" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground">
                      <span className="capitalize">{activity.action}</span>{' '}
                      <span className="text-foreground font-medium">{activity.target}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{activity.name}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-foreground">Quick Actions</h2>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => openModal('new-schema')}
              className="flex items-center gap-3 p-4 rounded-seb border border-neutral-L3-02/20 hover:border-brand-primary/30 hover:bg-neutral-L2-01 transition-all group"
            >
              <div className="p-2 rounded-seb bg-brand-primary/10 text-brand-primary">
                <Database className="w-5 h-5" />
              </div>
              <span className="text-sm text-neutral-L3-03 group-hover:text-neutral-L3-01">New Schema</span>
            </button>
            <button
              onClick={() => {
                if (!activeSchema && schemas.length > 0) {
                  setActiveSchema(schemas[0].id);
                }
                if (activeSchema) {
                  openModal('new-entity');
                }
              }}
              className="flex items-center gap-3 p-4 rounded-seb border border-neutral-L3-02/20 hover:border-brand-primary/30 hover:bg-neutral-L2-01 transition-all group"
            >
              <div className="p-2 rounded-seb bg-status-positive/10 text-status-positive">
                <FileJson className="w-5 h-5" />
              </div>
              <span className="text-sm text-neutral-L3-03 group-hover:text-neutral-L3-01">New Entity</span>
            </button>
            <button
              onClick={() => openModal('new-relationship')}
              className="flex items-center gap-3 p-4 rounded-seb border border-neutral-L3-02/20 hover:border-brand-primary/30 hover:bg-neutral-L2-01 transition-all group"
            >
              <div className="p-2 rounded-seb bg-pink-500/10 text-pink-500">
                <Link className="w-5 h-5" />
              </div>
              <span className="text-sm text-neutral-L3-03 group-hover:text-neutral-L3-01">New Relationship</span>
            </button>
            <button
              onClick={() => setImportModalOpen(true)}
              className="flex items-center gap-3 p-4 rounded-seb border border-neutral-L3-02/20 hover:border-brand-primary/30 hover:bg-neutral-L2-01 transition-all group"
            >
              <div className="p-2 rounded-seb bg-status-info/10 text-status-info">
                <FileJson className="w-5 h-5" />
              </div>
              <span className="text-sm text-neutral-L3-03 group-hover:text-neutral-L3-01">Import JSON</span>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
