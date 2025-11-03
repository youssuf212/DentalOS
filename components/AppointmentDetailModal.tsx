import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import api from '../services/api';
import type { Patient, Appointment, AppointmentStatus } from '../types';

interface AppointmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  onStatusUpdate: (appointmentId: string, status: AppointmentStatus) => void;
}

const DetailItem: React.FC<{ label: string; value?: string | number | null; children?: React.ReactNode }> = ({ label, value, children }) => (
    <div>
        <h4 className="text-sm font-medium text-slate-500">{label}</h4>
        {value ? <p className="text-slate-800">{value}</p> : children}
    </div>
);

const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({ isOpen, onClose, appointment, onStatusUpdate }) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && appointment) {
      setLoading(true);
      api.getPatientById(appointment.patientId)
        .then(patientData => {
          if (patientData) {
            setPatient(patientData);
          }
        })
        .catch(err => console.error("Failed to fetch patient for modal", err))
        .finally(() => setLoading(false));
    } else {
      setPatient(null);
    }
  }, [isOpen, appointment]);

  if (!isOpen || !appointment) return null;

  const renderActionButtons = () => {
    switch (appointment.status) {
        case 'Scheduled':
            return (
                <button 
                    onClick={() => onStatusUpdate(appointment.id, 'Completed')}
                    className="w-full text-white font-bold py-3 px-4 rounded-lg bg-green-500 hover:bg-green-600 transition-colors"
                >
                    Mark as Completed
                </button>
            );
        case 'Completed':
            return (
                <p className="text-center font-semibold text-green-700 bg-green-100 p-3 rounded-lg">This appointment is completed.</p>
            );
        default:
            return null;
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
        <div className="space-y-5">
            <div>
                <h3 className="text-2xl font-bold text-slate-800">{appointment.patientName}</h3>
                <p className="font-semibold text-blue-600">{appointment.procedure}</p>
                <p className="text-sm text-slate-500">{new Date(appointment.date).toDateString()}</p>
            </div>

            {loading && <p>Loading patient details...</p>}
            
            {patient && (
                 <div className="border-t pt-4 space-y-3">
                    <h3 className="text-lg font-semibold text-slate-700">Patient Details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <DetailItem label="Phone" value={patient.phone} />
                        <DetailItem label="Gender" value={patient.gender} />
                        <DetailItem label="Birth Date" value={patient.birthDate} />
                    </div>
                     {patient.medicalHistory && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                            <h4 className="text-sm font-medium text-red-800 mb-1">Medical History</h4>
                            <p className="text-sm text-red-900 whitespace-pre-wrap">{patient.medicalHistory}</p>
                        </div>
                    )}
                </div>
            )}
           
            <div className="border-t pt-4 space-y-3">
                <h3 className="text-lg font-semibold text-slate-700">Actions</h3>
                {renderActionButtons()}
            </div>

             <div className="flex justify-end pt-3">
                <button onClick={onClose} className="px-5 py-2 bg-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-300 transition-colors">
                    Close
                </button>
            </div>
        </div>
    </Modal>
  );
};

export default AppointmentDetailModal;