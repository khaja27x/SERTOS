import React from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  tone?: 'red' | 'green' | 'blue' | 'amber';
  badge?: React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtext,
  icon,
  tone = 'blue',
  badge,
}) => {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-title">{title}</span>
        <div className={`metric-icon-box ${tone}`}>{icon}</div>
      </div>
      <div className="metric-value">{value}</div>
      {subtext && (
        <div className="metric-footer">
          {badge}
          <span>{subtext}</span>
        </div>
      )}
    </div>
  );
};
