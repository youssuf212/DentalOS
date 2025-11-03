
import React, { useState, useEffect } from 'react';
import Card from './Card';
import api from '../services/api';
import type { Employee } from '../types';

const Employees: React.FC = () => {
  const [approved, setApproved] = useState<Employee[]>([]);
  const [pending, setPending] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'approved' | 'pending'>('approved');

  const fetchData = async () => {
      setLoading(true);
      try {
          const [approvedData, pendingData] = await Promise.all([
              api.getEmployees('approved'),
              api.getEmployees('pending')
          ]);
          setApproved(approvedData);
          setPending(pendingData);
      } catch (error) {
          console.error("Failed to fetch employees", error);
      } finally {
          setLoading(false);
      }
  };

  useEffect(() => {
    fetchData();
  }, []);
  
  const handleApprove = async (id: string) => {
    await api.approveEmployee(id);
    fetchData(); // Refresh the lists
  };

  const EmployeeRow: React.FC<{ employee: Employee }> = ({ employee }) => (
    <tr className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
      <td className="p-3">
        <div className="flex items-center space-x-3">
          <img src={employee.profilePic || `https://i.pravatar.cc/150?u=${employee.id}`} alt={employee.name} className="w-10 h-10 rounded-full object-cover" />
          <div>
            <p className="font-medium text-slate-800">{employee.name}</p>
            <p className="text-sm text-slate-500">{employee.email}</p>
          </div>
        </div>
      </td>
      <td className="p-3 text-slate-600">{employee.phone}</td>
      <td className="p-3 text-center text-slate-600 font-semibold">{employee.cases}</td>
      <td className="p-3 text-center text-blue-600 font-semibold">{employee.monthlyPoints}</td>
      <td className="p-3 text-center text-indigo-600 font-semibold">{employee.totalPoints}</td>
      {activeTab === 'pending' && (
        <td className="p-3 text-right">
          <button onClick={() => handleApprove(employee.id as string)} className="text-xs font-semibold bg-green-100 text-green-800 px-3 py-1 rounded-md hover:bg-green-200 transition-colors">Approve</button>
        </td>
      )}
    </tr>
  );

  const renderTable = (data: Employee[]) => (
     <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-100">
            <tr>
              <th className="p-3 font-semibold text-slate-600">Employee</th>
              <th className="p-3 font-semibold text-slate-600">Phone</th>
              <th className="p-3 font-semibold text-slate-600 text-center">Cases</th>
              <th className="p-3 font-semibold text-slate-600 text-center">Monthly Points</th>
              <th className="p-3 font-semibold text-slate-600 text-center">Total Points</th>
              {activeTab === 'pending' && <th className="p-3 font-semibold text-slate-600 text-right">Action</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
                <tr><td colSpan={6} className="text-center p-4">Loading...</td></tr>
            ) : data.length > 0 ? (
                data.map(employee => <EmployeeRow key={employee.id} employee={employee} />)
            ) : (
                <tr><td colSpan={6} className="text-center p-4 text-slate-500">No employees found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
  );

  return (
    <Card>
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Employee Management</h2>
      <div className="border-b border-slate-200 mb-4">
        <nav className="-mb-px flex space-x-6">
          <button 
            onClick={() => setActiveTab('approved')}
            className={`py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'approved' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}
          >
            Approved ({approved.length})
          </button>
           <button 
            onClick={() => setActiveTab('pending')}
            className={`py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'pending' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}
          >
            Pending Approval ({pending.length})
          </button>
        </nav>
      </div>
      
      {activeTab === 'approved' ? renderTable(approved) : renderTable(pending)}
    </Card>
  );
};

export default Employees;