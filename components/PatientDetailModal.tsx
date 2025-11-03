import React from 'react';
import Modal from './Modal';
import type { Patient } from '../types';

interface PatientDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient | null;
}

const DetailItem: React.FC<{ label: string; value?: string | number | null; children?: React.ReactNode }> = ({ label, value, children }) => (
    <div>
        <h4 className="text-sm font-medium text-slate-500">{label}</h4>
        {value ? <p className="text-slate-800">{value}</p> : children}
    </div>
);


const PatientDetailModal: React.FC<PatientDetailModalProps> = ({ isOpen, onClose, patient }) => {
  if (!isOpen || !patient) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
        <div className="space-y-6">
            <div>
                <h3 className="text-2xl font-bold text-slate-800">{patient.name}</h3>
                <p className="text-slate-500">{patient.phone}</p>
            </div>

            <div className="border-t pt-4 space-y-4">
                <h3 className="text-lg font-semibold text-slate-700">Personal Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <DetailItem label="Gender" value={patient.gender} />
                    <DetailItem label="Birth Date" value={patient.birthDate} />
                    <DetailItem label="Job" value={patient.job} />
                    <DetailItem label="Address" value={patient.address} />
                </div>
            </div>

            {patient.medicalHistory && (
                 <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                    <h4 className="text-sm font-medium text-red-800 mb-1">Medical History</h4>
                    <p className="text-sm text-red-900 whitespace-pre-wrap">{patient.medicalHistory}</p>
                </div>
            )}
            
            {patient.notes && (
                 <div className="p-3 bg-slate-50 border rounded-md">
                    <h4 className="text-sm font-medium text-slate-500 mb-1">Notes</h4>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{patient.notes}</p>
                </div>
            )}
           

            <div>
                <h3 className="text-lg font-semibold text-slate-700 mb-3 border-b pb-2">Procedures</h3>
                <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                    {patient.procedures.length > 0 ? patient.procedures.map(proc => (
                        <div key={proc.id} className="p-3 bg-white border rounded-lg shadow-sm">
                            <p className="font-bold text-blue-600">{proc.name}</p>
                            <div className="mt-2 pl-2 border-l-2 border-slate-200 space-y-2 text-sm">
                                {proc.teeth && proc.teeth.length > 0 && <DetailItem label="Teeth" value={proc.teeth.join(', ')} />}
                                {proc.orthoType && <DetailItem label="Ortho Type" value={proc.orthoType} />}
                                {proc.implants && proc.implants.length > 0 && (
                                    <DetailItem label="Implants">
                                        <ul className="space-y-1 mt-1">
                                            {proc.implants.map(imp => (
                                                <li key={imp.id} className="text-slate-600 p-2 bg-slate-50 rounded-md">
                                                    {imp.company} - {imp.size} at {imp.location}
                                                </li>
                                            ))}
                                        </ul>
                                    </DetailItem>
                                )}
                            </div>
                        </div>
                    )) : <p className="text-slate-500">No procedures listed for this case.</p>}
                </div>
            </div>
             <div className="flex justify-end pt-4">
                <button onClick={onClose} className="px-5 py-2 bg-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-300 transition-colors">
                    Close
                </button>
            </div>
        </div>
    </Modal>
  );
};

export default PatientDetailModal;