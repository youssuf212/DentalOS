import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import api from '../services/api';
import type { Patient, Appointment } from '../types';
import { googleCalendarService } from '../services/googleCalendarService';

interface AddAppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAppointmentAdded: () => void;
  initialDate?: Date | null;
}

const AddAppointmentModal: React.FC<AddAppointmentModalProps> = ({ isOpen, onClose, onAppointmentAdded, initialDate }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [procedure, setProcedure] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      api.getPatients().then(setPatients);
      const dateToSet = initialDate || new Date();
      
      // Correctly format the date to YYYY-MM-DD in the local timezone
      const year = dateToSet.getFullYear();
      const month = String(dateToSet.getMonth() + 1).padStart(2, '0');
      const day = String(dateToSet.getDate()).padStart(2, '0');
      setDate(`${year}-${month}-${day}`);
      
      // Reset form fields when opening
      setSelectedPatientId('');
      setProcedure('');
      setError('');
    }
  }, [isOpen, initialDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !procedure || !date) {
        setError('All fields are required.');
        return;
    }
    setError('');
    setLoading(true);

    // FIX: Patient ID is a UUID string, not a number. Comparing strings directly.
    const selectedPatient = patients.find(p => p.id === selectedPatientId);
    if (!selectedPatient) {
        setError('Selected patient not found.');
        setLoading(false);
        return;
    }

    const newAppointmentData: Omit<Appointment, 'id' | 'status'> = {
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      procedure,
      // Ensure the date string is parsed as local time, not UTC
      // FIX: Convert the created Date object to an ISO string to match the 'Appointment' type.
      date: new Date(`${date}T00:00:00`).toISOString(),
    };

    try {
      const newAppointment = await api.addAppointment(newAppointmentData);
      googleCalendarService.syncAppointment(newAppointment); // Sync with Google Calendar
      onAppointmentAdded(); // Refresh the calendar view
      onClose();
    } catch (err) {
      setError('Failed to create appointment.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <h3 className="text-xl font-bold text-slate-800 mb-4">Add New Appointment</h3>

        {error && <div className="p-3 bg-red-100 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

        <div>
          <label htmlFor="patient-select" className="block text-sm font-medium text-slate-600 mb-1">
            Patient
          </label>
          <select
            id="patient-select"
            value={selectedPatientId}
            onChange={e => setSelectedPatientId(e.target.value)}
            className="w-full p-2 border border-slate-300 rounded-lg"
            required
          >
            <option value="" disabled>Select a patient</option>
            {patients.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="procedure-input" className="block text-sm font-medium text-slate-600 mb-1">
            Procedure
          </label>
          <input
            id="procedure-input"
            type="text"
            value={procedure}
            onChange={e => setProcedure(e.target.value)}
            placeholder="e.g. Crown Fitting"
            className="w-full p-2 border border-slate-300 rounded-lg"
            required
          />
        </div>

        <div>
          <label htmlFor="date-input" className="block text-sm font-medium text-slate-600 mb-1">
            Date
          </label>
          <input
            id="date-input"
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full p-2 border border-slate-300 rounded-lg"
            required
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-300">
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Appointment'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AddAppointmentModal;