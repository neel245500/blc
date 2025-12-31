export enum UserRole {
  ADMIN = 'admin',
  CNC = 'cnc',
  LASER = 'laser',
  FABRICATION = 'fabrication',
  PVD = 'pvd'
}

export enum JobStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  BLOCKED = 'blocked'
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department: string;
  created_at: string;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  design_file_url: string | null;
  department: UserRole;
  status: JobStatus;
  progress: number;
  created_by: string;
  created_at: string;
  priority?: 'low' | 'medium' | 'high';
}

export interface Report {
  id: string;
  job_id: string;
  worker_id: string;
  worker_name?: string; // Joined field
  notes: string;
  created_at: string;
}

export interface GeminiInsight {
  analysis: string;
  recommendations: string[];
  efficiencyScore: number;
}