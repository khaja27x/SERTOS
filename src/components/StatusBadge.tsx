import React from 'react';
import type { IncidentSeverity, IncidentStatus, SignalPhase } from '../types';

interface StatusBadgeProps {
  status?: IncidentStatus | SignalPhase | string;
  severity?: IncidentSeverity | string;
  isSimulated?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  severity,
  isSimulated,
  className = '',
}) => {
  if (isSimulated) {
    return <span className={`badge badge-simulated ${className}`}>[DEMO] SIMULATED</span>;
  }

  if (severity) {
    const sev = severity.toUpperCase();
    if (sev.includes('CRIT')) {
      return <span className={`badge badge-critical ${className}`}>CRITICAL</span>;
    }
    if (sev.includes('HIGH')) {
      return <span className={`badge badge-high ${className}`}>HIGH</span>;
    }
    if (sev.includes('MED')) {
      return <span className={`badge badge-medium ${className}`}>MEDIUM</span>;
    }
    return <span className={`badge badge-low ${className}`}>LOW</span>;
  }

  if (status) {
    const st = status.toUpperCase();
    if (st === 'IN_TRANSIT' || st === 'GREEN') {
      return <span className={`badge badge-critical ${className}`}>{st.replace('_', ' ')}</span>;
    }
    if (st === 'DISPATCHED' || st === 'YELLOW' || st === 'REPORTED') {
      return <span className={`badge badge-high ${className}`}>{st.replace('_', ' ')}</span>;
    }
    if (st === 'ARRIVED' || st === 'CLOSED') {
      return <span className={`badge badge-medium ${className}`}>{st.replace('_', ' ')}</span>;
    }
    if (st === 'EMERGENCY_PREEMPTION') {
      return <span className={`badge badge-critical ${className}`}>EMERGENCY PREEMPTION</span>;
    }
    return <span className={`badge badge-low ${className}`}>{st.replace('_', ' ')}</span>;
  }

  return null;
};
