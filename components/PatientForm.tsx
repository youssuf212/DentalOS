import React, { useState, useEffect } from 'react';
import Card from './Card';
import Modal from './Modal';
import ToothSelector from './ToothSelector';
import api from '../services/api';
import type { Company, Implant, Procedure, ProcedureName, OrthoType, Patient, View } from '../types';

const ALL_PROCEDURES: ProcedureName[] = ['Implant', 'Crown', 'Endo Treatment', 'Ortho Treatment', 'CBCT', 'Extraction', 'Consultation', 'Suture Removal'];

interface PatientFormProps {
    setActiveView: (view: View) => void;
    patientId?: string | null;
    onFinishEditing: () => void;
}

const PatientForm: React.FC<PatientFormProps> = ({ setActiveView, patientId, onFinishEditing }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | ''>('');
  const [birthDate, setBirthDate] = useState('');
  const [job, setJob] = useState('');
  const [address, setAddress] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [notes, setNotes] = useState('');
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setName('');
    setPhone('');
    setGender('');
    setBirthDate('');
    setJob('');
    setAddress('');
    setMedicalHistory('');
    setNotes('');
    setProcedures([]);
  };

  useEffect(() => {
    api.getCompanies().then(setCompanies);
    
    if (patientId) {
      setIsLoading(true);
      api.getPatientById(patientId).then(patient => {
        if (patient) {
          setName(patient.name);
          setPhone(patient.phone);
          setGender(patient.gender);
          setBirthDate(patient.birthDate);
          setJob(patient.job);
          setAddress(patient.address);
          setMedicalHistory(patient.medicalHistory);
          setNotes(patient.notes || '');
          setProcedures(patient.procedures);
        }
        setIsLoading(false);
      });
    } else {
      resetForm();
    }
  }, [patientId]);

  const handleAddProcedure = () => {
    setProcedures([...procedures, { id: Date.now().toString(), name: 'Consultation' }]);
  };

  const handleProcedureChange = (index: number, field: keyof Procedure, value: any) => {
    const newProcedures = [...procedures];
    const procedure = newProcedures[index];
    
    (procedure as any)[field] = value;

    if (field === 'name') {
        // Reset details when type changes
        procedure.teeth = [];
        procedure.orthoType = undefined;
        procedure.implants = value === 'Implant' ? [] : undefined;
    }

    setProcedures(newProcedures);
  };
  
  const handleRemoveProcedure = (index: number) => {
    setProcedures(procedures.filter((_, i) => i !== index));
  };

  const handleImplantChange = (procIndex: number, implantIndex: number, field: keyof Implant, value: any) => {
      const newProcedures = [...procedures];
      const procedure = newProcedures[procIndex];
      if (procedure.implants) {
          if (field === 'company' && value === 'add_new') {
              setIsCompanyModalOpen(true);
              procedure.implants[implantIndex][field] = '';
          } else {
              procedure.implants[implantIndex][field] = value;
          }
          setProcedures(newProcedures);
      }
  };

  const handleAddImplant = (procIndex: number) => {
      const newProcedures = [...procedures];
      const procedure = newProcedures[procIndex];
      if (procedure.implants) {
        procedure.implants.push({ id: Date.now().toString(), company: '', size: '', location: '' });
        setProcedures(newProcedures);
      }
  };

  const handleRemoveImplant = (procIndex: number, implantIndex: number) => {
      const newProcedures = [...procedures];
      const procedure = newProcedures[procIndex];
      if (procedure.implants) {
        procedure.implants = procedure.implants.filter((_, i) => i !== implantIndex);
        setProcedures(newProcedures);
      }
  };

  const handleAddCompany = async () => {
    if (newCompanyName.trim()) {
      const newCompany = await api.addCompany(newCompanyName.trim());
      setCompanies([...companies, newCompany]);
      setNewCompanyName('');
      setIsCompanyModalOpen(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const patientData: Omit<Patient, 'id'> = { name, phone, gender, birthDate, job, address, medicalHistory, procedures, notes };
    
    if (patientId) {
      await api.updatePatient(patientId, patientData);
      alert('Patient case updated successfully!');
      onFinishEditing();
    } else {
      await api.addPatient(patientData);
      alert('Patient case saved successfully!');
    }
    setActiveView('patients');
  };
  
  if (isLoading) {
     return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const renderProcedureDetails = (procedure: Procedure, index: number) => {
    switch (procedure.name) {
      case 'Crown':
      case 'Endo Treatment':
      case 'Extraction':
        return (
          <div className="col-span-full">
            <label className="block text-sm font-medium text-slate-600 mb-2">Select Teeth</label>
            <ToothSelector 
              selectedTeeth={procedure.teeth || []}
              onSelectionChange={(newTeeth) => handleProcedureChange(index, 'teeth', newTeeth)}
            />
          </div>
        );
      case 'Ortho Treatment':
        return (
          <div className="col-span-full md:col-span-2">
            <label className="block text-sm font-medium text-slate-600 mb-1">Ortho Type</label>
            <select
                value={procedure.orthoType || ''}
                onChange={e => handleProcedureChange(index, 'orthoType', e.target.value as OrthoType)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Select type</option>
              <option value="Applying Braces">Applying Braces</option>
              <option value="Follow Up">Follow Up</option>
              <option value="Night Guard">Night Guard</option>
            </select>
          </div>
        );
      case 'Implant':
        return (
            <div className="space-y-3 col-span-full">
                 {procedure.implants?.map((implant, i) => (
                    <div key={implant.id} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end p-3 bg-white rounded-md border">
                        <select value={implant.company} onChange={e => handleImplantChange(index, i, 'company', e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg bg-white">
                        <option value="">Select Company</option>
                        {companies.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        <option value="add_new" className="font-bold text-blue-600">-- Add New Company --</option>
                        </select>
                        <input type="text" value={implant.size} onChange={e => handleImplantChange(index, i, 'size', e.target.value)} placeholder="Size (e.g. 4mm)" className="w-full p-2 border border-slate-300 rounded-lg" />
                        <input type="text" value={implant.location} onChange={e => handleImplantChange(index, i, 'location', e.target.value)} placeholder="Location (e.g. UR3)" className="w-full p-2 border border-slate-300 rounded-lg" />
                        <button type="button" onClick={() => handleRemoveImplant(index, i)} className="bg-red-100 text-red-700 px-3 py-2 rounded-lg hover:bg-red-200 transition-colors">Remove</button>
                    </div>
                 ))}
                 <button type="button" onClick={() => handleAddImplant(index)} className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-md hover:bg-blue-200 transition-colors">+ Add Implant</button>
            </div>
        );
      default:
        return null;
    }
  }

  return (
    <>
      <Card>
        <h2 className="text-2xl font-bold text-slate-800 mb-6">
          {patientId ? 'Edit Patient Case' : 'Add New Patient Case'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Patient Info */}
          <div className="p-4 border border-slate-200 rounded-lg">
            <h3 className="text-lg font-semibold text-slate-700 mb-4">Patient Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Patient Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" placeholder="e.g. Ali Hassan" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Phone Number</label>
                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" placeholder="e.g. 0100000001" required />
              </div>
               <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Gender</label>
                <select value={gender} onChange={e => setGender(e.target.value as 'Male' | 'Female')} className="w-full p-3 border border-slate-300 rounded-lg" required>
                    <option value="" disabled>Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Birth Date</label>
                <input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-600 mb-1">Job</label>
                <input type="text" value={job} onChange={e => setJob(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" placeholder="e.g. Software Engineer" required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-600 mb-1">Address</label>
                <textarea value={address} onChange={e => setAddress(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" rows={2} placeholder="e.g. 123 Freedom St, Cairo, Egypt" required></textarea>
              </div>
            <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-600 mb-1">Medical History</label>
                <textarea value={medicalHistory} onChange={e => setMedicalHistory(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" rows={3} placeholder="e.g. Allergic to penicillin, High blood pressure" required></textarea>
            </div>
            </div>
          </div>
          
          {/* Procedures Section */}
          <div className="space-y-4 p-4 border border-slate-200 rounded-lg">
             <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-slate-700">Procedures</h3>
                <button type="button" onClick={handleAddProcedure} className="text-sm bg-cyan-100 text-cyan-800 font-semibold px-3 py-1 rounded-md hover:bg-cyan-200 transition-colors">+ Add Procedure</button>
            </div>
            {procedures.map((procedure, index) => (
                <div key={procedure.id} className="p-4 bg-slate-50/70 rounded-lg border space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                        <div className="col-span-full md:col-span-1">
                            <label className="block text-sm font-medium text-slate-600 mb-1">Procedure</label>
                             <select 
                                value={procedure.name} 
                                onChange={e => handleProcedureChange(index, 'name', e.target.value as ProcedureName)} 
                                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                            >
                                {ALL_PROCEDURES.map(pName => <option key={pName} value={pName}>{pName}</option>)}
                            </select>
                        </div>
                         {renderProcedureDetails(procedure, index)}
                    </div>
                     <div className="text-right">
                        <button type="button" onClick={() => handleRemoveProcedure(index)} className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded-md hover:bg-red-200 transition-colors">Remove Procedure</button>
                    </div>
                </div>
            ))}
             {procedures.length > 0 && (
              <div className="flex justify-center pt-2">
                 <button type="button" onClick={handleAddProcedure} className="text-sm bg-cyan-100 text-cyan-800 font-semibold px-4 py-2 rounded-lg hover:bg-cyan-200 transition-colors">+ Add Another Procedure</button>
              </div>
            )}
          </div>

          <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Notes</label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg" rows={4} placeholder="Add any relevant notes here..."></textarea>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="text-white font-bold py-3 px-6 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 shadow-lg shadow-blue-500/30">
              {patientId ? 'Update Case' : 'Save Case'}
            </button>
          </div>
        </form>
      </Card>
      
      <Modal isOpen={isCompanyModalOpen} onClose={() => setIsCompanyModalOpen(false)}>
        <h3 className="text-lg font-bold mb-4">Add New Company</h3>
        <input 
          type="text"
          value={newCompanyName}
          onChange={e => setNewCompanyName(e.target.value)}
          placeholder="Company Name"
          className="w-full p-2 border border-slate-300 rounded-lg mb-4"
        />
        <div className="flex justify-end space-x-2">
          <button onClick={() => setIsCompanyModalOpen(false)} className="px-4 py-2 bg-slate-200 rounded-lg">Cancel</button>
          <button onClick={handleAddCompany} className="px-4 py-2 bg-blue-500 text-white rounded-lg">Add</button>
        </div>
      </Modal>
    </>
  );
};

export default PatientForm;