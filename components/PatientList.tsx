
import React, { useState, useEffect } from 'react';
import Card from './Card';
import PatientDetailModal from './PatientDetailModal';
import api from '../services/api';
import type { Patient } from '../types';

interface PatientListProps {
  onEditPatient: (id: string) => void;
}

const PatientList: React.FC<PatientListProps> = ({ onEditPatient }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const fetchPatients = () => {
    setLoading(true);
    api.getPatients().then(data => {
      setPatients(data);
      setLoading(false);
    });
  }

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleView = (patient: Patient) => {
    setSelectedPatient(patient);
    setIsViewModalOpen(true);
  };

  const handleDelete = async (patientId: string) => {
    if (window.confirm('Are you sure you want to delete this patient case? This action cannot be undone.')) {
      try {
        await api.deletePatient(patientId);
        setPatients(prevPatients => prevPatients.filter(p => p.id !== patientId));
        alert('Patient deleted successfully.');
      } catch (error) {
        console.error("Failed to delete patient", error);
        alert('Failed to delete patient.');
      }
    }
  };

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.phone.includes(searchTerm)
  );
  
  const getProcedureSummary = (patient: Patient) => {
    if (!patient.procedures || patient.procedures.length === 0) return 'N/A';
    return patient.procedures.map(p => p.name).join(', ');
  }
  
  const getImplantCount = (patient: Patient) => {
    return patient.procedures.reduce((count, proc) => {
        return count + (proc.implants ? proc.implants.length : 0);
    }, 0);
  }

  return (
    <>
      <Card>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Patients</h2>
          <input 
            type="search"
            placeholder="Search by name or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full max-w-sm p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-3 font-semibold text-slate-600">Name</th>
                <th className="p-3 font-semibold text-slate-600">Phone</th>
                <th className="p-3 font-semibold text-slate-600">Procedures</th>
                <th className="p-3 font-semibold text-slate-600 text-center">Implants</th>
                <th className="p-3 font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center p-4">Loading patients...</td></tr>
              ) : filteredPatients.length > 0 ? (
                filteredPatients.map(patient => (
                <tr key={patient.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                  <td className="p-3 font-medium text-slate-800">{patient.name}</td>
                  <td className="p-3 text-slate-600">{patient.phone}</td>
                  <td className="p-3 text-slate-600">{getProcedureSummary(patient)}</td>
                  <td className="p-3 text-center text-slate-600">{getImplantCount(patient)}</td>
                  <td className="p-3 space-x-2">
                    <button onClick={() => handleView(patient)} className="text-xs font-semibold bg-blue-100 text-blue-800 px-3 py-1 rounded-md hover:bg-blue-200 transition-colors">View</button>
                    <button onClick={() => onEditPatient(patient.id)} className="text-xs font-semibold bg-green-100 text-green-800 px-3 py-1 rounded-md hover:bg-green-200 transition-colors">Edit</button>
                    <button onClick={() => handleDelete(patient.id)} className="text-xs font-semibold bg-red-100 text-red-800 px-3 py-1 rounded-md hover:bg-red-200 transition-colors">Delete</button>
                  </td>
                </tr>
              ))
              ) : (
                  <tr><td colSpan={5} className="text-center p-4 text-slate-500">No patients found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      <PatientDetailModal 
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        patient={selectedPatient}
      />
    </>
  );
};

export default PatientList;