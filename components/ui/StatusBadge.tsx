import React from 'react';
import { JobStatus, UserRole } from '../../types';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  let colorClass = "bg-gray-800 text-gray-300 border-gray-600";
  
  switch (status) {
    case JobStatus.COMPLETED:
      colorClass = "bg-green-900/30 text-green-400 border-green-800";
      break;
    case JobStatus.IN_PROGRESS:
      colorClass = "bg-blue-900/30 text-blue-400 border-blue-800 animate-pulse";
      break;
    case JobStatus.BLOCKED:
      colorClass = "bg-red-900/30 text-red-400 border-red-800";
      break;
    case JobStatus.PENDING:
      colorClass = "bg-yellow-900/30 text-yellow-400 border-yellow-800";
      break;
    // Roles
    case UserRole.ADMIN:
      colorClass = "bg-purple-900/30 text-purple-400 border-purple-800";
      break;
    case UserRole.CNC:
      colorClass = "bg-orange-900/30 text-orange-400 border-orange-800";
      break;
    case UserRole.LASER:
      colorClass = "bg-pink-900/30 text-pink-400 border-pink-800";
      break;
    default:
      break;
  }

  return (
    <span className={`px-2 py-0.5 text-xs font-mono uppercase tracking-wider border ${colorClass}`}>
      {status.replace('_', ' ')}
    </span>
  );
};