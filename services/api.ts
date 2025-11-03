import { supabase } from './supabaseClient';
import type { Patient, DashboardStats, Company, Employee, Appointment, User, AppointmentStatus } from '../types';
import { webhooks } from './webhookService';

// --- API METHODS ---
const api = {
  // Auth methods are now handled directly in AuthContext using supabase client
  
  // Dashboard
  getDashboardStats: async (): Promise<DashboardStats> => {
    const { data: patients, error: patientError } = await supabase.from('patients').select('procedures');
    const { data: employees, error: employeeError } = await supabase.from('profiles').select('monthly_points, total_points').eq('role', 'employee');

    if (patientError || employeeError) {
        console.error('Error fetching dashboard stats:', patientError || employeeError);
        return { cases: 0, implants: 0, monthlyPoints: 0, totalPoints: 0 };
    }

    return {
      cases: patients.length,
      implants: patients.reduce((sum, p) => sum + (p.procedures?.find((proc: any) => proc.name === 'Implant')?.implants?.length || 0), 0),
      monthlyPoints: employees.reduce((sum, e) => sum + e.monthly_points, 0),
      totalPoints: employees.reduce((sum, e) => sum + e.total_points, 0),
    };
  },

  // Patients
  getPatients: async (): Promise<Patient[]> => {
    const { data, error } = await supabase.from('patients').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    // Map snake_case from db to camelCase for the app
    return data.map(p => ({
        ...p,
        birthDate: p.birth_date,
        medicalHistory: p.medical_history
    }));
  },
  
  getPatientById: async (id: string): Promise<Patient | undefined> => {
    const { data, error } = await supabase.from('patients').select('*').eq('id', id).single();
    if (error) throw error;
    return data ? {
        ...data,
        birthDate: data.birth_date,
        medicalHistory: data.medical_history
    } : undefined;
  },

  addPatient: async (patient: Omit<Patient, 'id'>): Promise<Patient> => {
    const { data, error } = await supabase
      .from('patients')
      .insert([{ 
          name: patient.name,
          phone: patient.phone,
          gender: patient.gender,
          birth_date: patient.birthDate,
          job: patient.job,
          address: patient.address,
          medical_history: patient.medicalHistory,
          procedures: patient.procedures,
          notes: patient.notes,
       }])
      .select()
      .single();

    if (error) throw error;

    const newPatient = { ...data, birthDate: data.birth_date, medicalHistory: data.medical_history };

    webhooks.sendWhatsappMessage(newPatient);

    const implantProcedure = newPatient.procedures.find((p: any) => p.name === 'Implant');
    if (implantProcedure) {
        const now = new Date();
        const sutureDate = new Date(new Date().setDate(now.getDate() + 10));
        const loadingDate = new Date(new Date().setMonth(now.getMonth() + 3));

        const sutureAppointment: Omit<Appointment, 'id' | 'status'> = {
            patientId: newPatient.id,
            patientName: newPatient.name,
            procedure: 'Suture Removal',
            date: sutureDate.toISOString(),
        };
        const loadingAppointment: Omit<Appointment, 'id' | 'status'> = {
            patientId: newPatient.id,
            patientName: newPatient.name,
            procedure: 'Loading',
            date: loadingDate.toISOString(),
        };
        
        api.addAppointment(sutureAppointment);
        api.addAppointment(loadingAppointment);
    }
    
    return newPatient;
  },

  updatePatient: async (id: string, patientData: Omit<Patient, 'id'>): Promise<Patient> => {
    const { data, error } = await supabase
      .from('patients')
      .update({ 
          name: patientData.name,
          phone: patientData.phone,
          gender: patientData.gender,
          birth_date: patientData.birthDate,
          job: patientData.job,
          address: patientData.address,
          medical_history: patientData.medicalHistory,
          procedures: patientData.procedures,
          notes: patientData.notes,
      })
      .eq('id', id)
      .select()
      .single();
      
    if (error) throw error;
    return { ...data, birthDate: data.birth_date, medicalHistory: data.medical_history };
  },

  deletePatient: async (id: string): Promise<void> => {
    const { error } = await supabase.from('patients').delete().eq('id', id);
    if (error) throw error;
  },

  // Companies
  getCompanies: async (): Promise<Company[]> => {
    const { data, error } = await supabase.from('companies').select('*');
    if (error) throw error;
    return data;
  },
  
  addCompany: async (name: string): Promise<Company> => {
    const { data, error } = await supabase.from('companies').insert([{ name }]).select().single();
    if (error) throw error;
    return data;
  },

  // Employees
  getEmployees: async (status: 'approved' | 'pending'): Promise<Employee[]> => {
    const { data, error } = await supabase.from('profiles').select('*').eq('status', status);
    if (error) throw error;
     return data.map(e => ({
        ...e,
        profilePic: e.profile_pic,
        monthlyPoints: e.monthly_points,
        totalPoints: e.total_points
    }));
  },

  approveEmployee: async (id: string): Promise<Employee> => {
      const { data, error } = await supabase
        .from('profiles')
        .update({ status: 'approved' })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return { ...data, profilePic: data.profile_pic, monthlyPoints: data.monthly_points, totalPoints: data.total_points };
  },

  // Appointments
  getAppointments: async (): Promise<Appointment[]> => {
    const { data, error } = await supabase.from('appointments').select('*').order('date', { ascending: true });
    if (error) throw error;
    return data.map(a => ({...a, patientId: a.patient_id, patientName: a.patient_name}));
  },

  addAppointment: async (appointment: Omit<Appointment, 'id' | 'status'>): Promise<Appointment> => {
    const { data, error } = await supabase
        .from('appointments')
        .insert([{ 
            patient_id: appointment.patientId, 
            patient_name: appointment.patientName,
            procedure: appointment.procedure,
            date: appointment.date,
            status: 'Scheduled'
        }])
        .select()
        .single();

    if (error) throw error;

    const newAppointment = {...data, patientId: data.patient_id, patientName: data.patient_name};
    webhooks.sendAppointmentWebhook(newAppointment);
    return newAppointment;
  },

  updateAppointmentStatus: async (appointmentId: string, status: AppointmentStatus): Promise<Appointment> => {
    const { data, error } = await supabase
        .from('appointments')
        .update({ status })
        .eq('id', appointmentId)
        .select()
        .single();
    if (error) throw error;
    const updatedAppointment = {...data, patientId: data.patient_id, patientName: data.patient_name};
    webhooks.sendAppointmentWebhook(updatedAppointment);
    return updatedAppointment;
  },
  
  updateAppointmentDate: async (appointmentId: string, newDate: Date): Promise<Appointment> => {
    const { data, error } = await supabase
        .from('appointments')
        .update({ date: newDate.toISOString() })
        .eq('id', appointmentId)
        .select()
        .single();
    if (error) throw error;
    const updatedAppointment = {...data, patientId: data.patient_id, patientName: data.patient_name};
    webhooks.sendAppointmentWebhook(updatedAppointment);
    return updatedAppointment;
  },

  // Data for webhook
  getAllData: async (): Promise<object> => {
    const [patients, appointments, employees, companies] = await Promise.all([
      supabase.from('patients').select('*'),
      supabase.from('appointments').select('*'),
      supabase.from('profiles').select('*'),
      supabase.from('companies').select('*')
    ]);

    return {
        patients: patients.data,
        appointments: appointments.data,
        employees: employees.data,
        companies: companies.data,
    };
  }
};

export default api;