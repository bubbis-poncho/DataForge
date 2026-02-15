// DataForge - Data Visualization Component
import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon, LineChart as LineChartIcon, ScatterChart as ScatterChartIcon, Download } from 'lucide-react';
import { useStore } from '../../stores/useStore';
import { Card, CardHeader, CardContent, Button, Select } from '../ui';
import type { Entity, Schema, ChartType } from '../../types';

// Color palette for charts
const COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#3B82F6', '#EF4444', '#14B8A6'];

interface ChartConfig {
  type: ChartType;
  xField: string;
  yField: string;
}

export const DataVisualizer: React.FC = () => {
  const { schemas, activeSchema, entities } = useStore();
  const [config, setConfig] = useState<ChartConfig>({
    type: 'bar',
    xField: '',
    yField: '',
  });

  const schema = schemas.find(s => s.id === activeSchema);
  const schemaEntities = useMemo(() => schema ? entities[schema.name] || [] : [], [schema, entities]);

  // Get numeric and categorical fields
  const numericFields = useMemo(() => {
    if (!schema) return [];
    return schema.fields.filter(f => f.type === 'number' || f.type === 'boolean');
  }, [schema]);

  const categoricalFields = useMemo(() => {
    if (!schema) return [];
    return schema.fields.filter(f =>
      f.type === 'string' ||
      f.type === 'enum' ||
      f.type === 'date' ||
      f.type === 'reference'
    );
  }, [schema]);

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!schema || !config.xField || !config.yField) return [];

    if (config.type === 'bar' || config.type === 'pie') {
      // Aggregate by x field
      const aggregated: Record<string, number> = {};
      schemaEntities.forEach(entity => {
        const xValue = String(entity[config.xField] || 'Unknown');
        const yValue = Number(entity[config.yField]) || 0;
        aggregated[xValue] = (aggregated[xValue] || 0) + yValue;
      });

      return Object.entries(aggregated).map(([name, value]) => ({
        name: name.length > 20 ? name.slice(0, 20) + '...' : name,
        value,
      }));
    }

    if (config.type === 'line' || config.type === 'scatter') {
      return schemaEntities.map(entity => ({
        x: config.xField === 'id' ? entity.id : entity[config.xField],
        y: Number(entity[config.yField]) || 0,
        name: entity.name || entity.title || entity.id,
      })).filter(d => d.y !== 0);
    }

    return [];
  }, [schema, schemaEntities, config]);

  const handleExport = () => {
    const svg = document.querySelector('.recharts-wrapper svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const png = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = png;
      a.download = `${schema?.name || 'chart'}_${config.type}.png`;
      a.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const renderChart = () => {
    if (!config.xField || !config.yField) {
      return (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <p>Select fields to visualize</p>
        </div>
      );
    }

    if (chartData.length === 0) {
      return (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <p>No data available for the selected fields</p>
        </div>
      );
    }

    const commonProps = {
      data: chartData,
      margin: { top: 20, right: 30, left: 20, bottom: 5 },
    };

    const tooltipStyle = {
      backgroundColor: '#1c1c1c', // bg-card equivalent
      border: '1px solid #333', // border-border equivalent
      borderRadius: '8px',
      color: '#fff', // text-foreground
    };

    switch (config.type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="name" stroke="#6B7280" fontSize={12} />
              <YAxis stroke="#6B7280" fontSize={12} />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={{ color: '#F9FAFB' }}
              />
              <Legend />
              <Bar dataKey="value" fill="#60CD18" radius={[4, 4, 0, 0]} name={config.yField} />
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={tooltipStyle}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );

      case 'line':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="x" stroke="#6B7280" fontSize={12} />
              <YAxis stroke="#6B7280" fontSize={12} />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={{ color: '#F9FAFB' }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="y"
                stroke="#60CD18"
                strokeWidth={2}
                dot={{ fill: '#60CD18', strokeWidth: 2 }}
                name={config.yField}
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={400}>
            <ScatterChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="x" stroke="#6B7280" fontSize={12} name={config.xField} />
              <YAxis dataKey="y" stroke="#6B7280" fontSize={12} name={config.yField} />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ strokeDasharray: '3 3' }}
              />
              <Scatter data={chartData} fill="#60CD18" />
            </ScatterChart>
          </ResponsiveContainer>
        );
    }
  };

  const chartTypes = [
    { value: 'bar', label: 'Bar Chart', icon: BarChart3 },
    { value: 'pie', label: 'Pie Chart', icon: PieChartIcon },
    { value: 'line', label: 'Line Chart', icon: LineChartIcon },
    { value: 'scatter', label: 'Scatter Plot', icon: ScatterChartIcon },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Data Visualization</h2>
              <p className="text-sm text-muted-foreground">Create charts from your data</p>
            </div>
            {chartData.length > 0 && (
              <Button variant="secondary" size="sm" onClick={handleExport} icon={<Download className="w-4 h-4" />}>
                Export PNG
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {/* Chart Type Selector */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Chart Type</label>
              <div className="grid grid-cols-4 gap-2">
                {chartTypes.map((type) => {
                  const Icon = type.icon;
                  return (
                    <button
                      key={type.value}
                      onClick={() => setConfig({ ...config, type: type.value as ChartType })}
                      className={`
                        p-3 rounded-lg border transition-all
                        ${config.type === type.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground hover:border-foreground/50'
                        }
                      `}
                      title={type.label}
                    >
                      <Icon className="w-5 h-5 mx-auto" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* X Axis Field */}
            <Select
              label="X Axis Field"
              value={config.xField}
              onChange={(value) => setConfig({ ...config, xField: value })}
              options={[
                ...categoricalFields.map(f => ({ value: f.name, label: f.name })),
                ...schema?.fields.map(f => ({ value: f.name, label: f.name })).filter(o =>
                  !categoricalFields.find(cf => cf.name === o.value)
                ) || [],
              ]}
              placeholder="Select field"
            />

            {/* Y Axis Field */}
            <Select
              label="Y Axis Field"
              value={config.yField}
              onChange={(value) => setConfig({ ...config, yField: value })}
              options={[
                ...numericFields.map(f => ({ value: f.name, label: f.name })),
              ]}
              placeholder="Select field"
            />

            {/* Summary */}
            <div className="flex flex-col justify-end">
              <div className="bg-muted rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">Data Points</p>
                <p className="text-xl font-semibold text-foreground">{chartData.length}</p>
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-card rounded-lg p-4">
            {renderChart()}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
