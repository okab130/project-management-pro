export interface User {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'member';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  members: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FunctionCategory {
  id: string;
  projectId: string;
  system: string;
  function: string;
  screenName: string;
  createdAt: Date;
  updatedAt: Date;
}

export type TaskStatus = 'scheduled' | 'in-progress' | 'completed';

export type TaskPhase = 'requirements' | 'design' | 'development' | 'testing' | 'deployment' | 'operation';

export interface Task {
  id: string;
  projectId: string;
  name: string;
  detail: string;
  assignedTo: string;
  categoryId: string;
  phase: TaskPhase;
  startDate: Date;
  endDate: Date;
  status: TaskStatus;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Issue {
  id: string;
  projectId: string;
  name: string;
  detail: string;
  assignedTo: string;
  categoryId: string;
  phase: TaskPhase;
  startDate: Date;
  endDate: Date;
  status: TaskStatus;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
