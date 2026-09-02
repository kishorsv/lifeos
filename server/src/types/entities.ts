export interface Contact {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  role: string;
  phone: string;
  status: 'lead' | 'qualified' | 'proposal' | 'won' | 'lost';
  dealValue: number;
  tags: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  contactId: string | null;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done' | 'archived';
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  completedAt: string | null;
  contactName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string | null;
  type: string;
  read: boolean;
  createdAt: string;
}