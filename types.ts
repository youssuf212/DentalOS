export type Role = 'admin' | 'employee';

export interface User {
  id: string; // Changed to string for Supabase UUID
  name: string;
  username: string;
  email: string;
  phone: string;
  role: Role;
  profilePic: string;
}

export type View = 'dashboard' | 'appointments' | 'patients' | 'addPatient' | 'settings' | 'employees';

export type ProcedureName = 'Implant' | 'Suture Removal' | 'Crown' | 'Endo Treatment' | 'Ortho Treatment' | 'CBCT' | 'Extraction' | 'Consultation';

export type OrthoType = 'Applying Braces' | 'Follow Up' | 'Night Guard';

export interface Procedure {
  id: string;
  name: ProcedureName;
  teeth?: string[]; // Palmer notation, e.g., ['UR1', 'UL3']
  orthoType?: OrthoType;
  implants?: Implant[];
}

export interface Implant {
  id: string;
  company: string;
  size: string;
  location: string;
}

export interface Patient {
  id: string; // Changed to string for Supabase UUID
  name: string;
  phone: string;
  gender: 'Male' | 'Female' | '';
  birthDate: string;
  job: string;
  address: string;
  medicalHistory: string;
  procedures: Procedure[];
  sutureRemovalDate?: string;
  notes?: string;
}

export interface Company {
  id: string; // Changed to string for Supabase UUID
  name:string;
}

export interface DashboardStats {
  cases: number;
  implants: number;
  monthlyPoints: number;
  totalPoints: number;
}

export interface Employee extends User {
  role: 'employee';
  monthlyPoints: number;
  totalPoints: number;
  cases: number;
  status: 'approved' | 'pending';
}

export type AppointmentStatus = 'Scheduled' | 'Completed';

export interface Appointment {
  id: string; // Changed to string for Supabase UUID
  patientName: string;
  procedure: string;
  date: string; // Changed to string for Supabase ISO date
  patientId: string; // Changed to string for Supabase UUID
  status: AppointmentStatus;
}