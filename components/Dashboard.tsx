import React, { useState, useEffect } from 'react';
import StatCard from './StatCard';
import Card from './Card';
import api from '../services/api';
import type { DashboardStats, View, Appointment, Employee } from '../types';

interface DashboardProps {
  setActiveView: (view: View) => void;
}

// Inlined PieChart component
interface PieChartProps {
  data: { label: string; value: number; color: string }[];
  title: string;
}

const PieChart: React.FC<PieChartProps> = ({ data, title }) => {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <Card className="h-full flex flex-col">
        <h3 className="font-bold text-lg text-slate-600 mb-4">{title}</h3>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-500">No data available.</p>
        </div>
      </Card>
    );
  }

  let cumulativePercentage = 0;
  const gradientStops = data.map(item => {
    const percentage = (item.value / total) * 100;
    const stop = `${item.color} ${cumulativePercentage}% ${cumulativePercentage + percentage}%`;
    cumulativePercentage += percentage;
    return stop;
  }).join(', ');

  return (
    <Card className="h-full flex flex-col">
      <h3 className="font-bold text-lg text-slate-600 mb-4">{title}</h3>
      <div className="flex-grow flex flex-col md:flex-row items-center justify-center gap-6">
        <div 
          className="w-32 h-32 rounded-full flex-shrink-0" 
          style={{ background: `conic-gradient(${gradientStops})` }}
          role="img"
          aria-label={`Pie chart showing ${title}`}
        ></div>
        <div className="space-y-2">
          {data.map(item => (
            <div key={item.label} className="flex items-center text-sm">
              <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }}></span>
              <span className="text-slate-600 truncate max-w-[100px]">{item.label}:</span>
              <span className="font-semibold ml-1 text-slate-700">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

// Inlined EmployeePerformance component
interface EmployeePerformanceProps {
  employees: Employee[];
}

const EmployeePerformance: React.FC<EmployeePerformanceProps> = ({ employees }) => {
  const maxMonthlyPoints = Math.max(...employees.map(e => e.monthlyPoints), 1); // Avoid division by zero

  return (
    <Card className="h-full">
      <h3 className="font-bold text-lg text-slate-600 mb-4">Employee Performance</h3>
      <div className="space-y-4">
        {employees.length > 0 ? employees.map(employee => (
          <div key={employee.id}>
            <div className="flex justify-between items-center mb-1 text-sm">
              <p className="font-medium text-slate-700">{employee.name}</p>
              <p className="text-slate-500">
                <span className="font-bold text-indigo-500">{employee.monthlyPoints}</span> monthly / {employee.totalPoints} total
              </p>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-indigo-400 to-purple-500 h-2 rounded-full transition-all duration-500" 
                style={{ width: `${(employee.monthlyPoints / maxMonthlyPoints) * 100}%` }}
              ></div>
            </div>
          </div>
        )) : <p className="text-slate-500">No employee data available.</p>}
      </div>
    </Card>
  );
};


const Dashboard: React.FC<DashboardProps> = ({ setActiveView }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
        try {
            const [statsData, appointmentsData, employeesData] = await Promise.all([
                api.getDashboardStats(),
                api.getAppointments(),
                // FIX: Provided the required 'approved' status argument to getEmployees.
                api.getEmployees('approved')
            ]);
            setStats(statsData);
            setAppointments(appointmentsData);
            setEmployees(employeesData);
        } catch (error) {
            console.error("Failed to fetch dashboard data", error);
        } finally {
            setLoading(false);
        }
    };
    fetchData();
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  
  const procedureCounts = appointments.reduce((acc, app) => {
      const procedure = app.procedure || 'Unspecified';
      acc[procedure] = (acc[procedure] || 0) + 1;
      return acc;
  }, {} as Record<string, number>);

  const PIE_CHART_COLORS = ['#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#fb923c'];

  const pieChartData = Object.entries(procedureCounts).map(([label, value], index) => ({
      label,
      value,
      color: PIE_CHART_COLORS[index % PIE_CHART_COLORS.length],
  }));

  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-bold text-slate-700">Dashboard</h2>
      
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Cases" 
          value={stats.cases} 
          colorClass="bg-cyan-100 text-cyan-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>}
        />
        <StatCard 
          title="Implants" 
          value={stats.implants} 
          colorClass="bg-blue-100 text-blue-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>}
        />
        <StatCard 
          title="Monthly Points" 
          value={stats.monthlyPoints} 
          colorClass="bg-indigo-100 text-indigo-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.539 1.118l-3.975-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.539-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>}
        />
        <StatCard 
          title="Total Points" 
          value={stats.totalPoints} 
          colorClass="bg-purple-100 text-purple-600"
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
        />
      </div>

      {/* Quick Actions & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 space-y-4">
          <h3 className="font-bold text-lg text-slate-600">Quick Actions</h3>
          <button onClick={() => setActiveView('addPatient')} className="w-full text-white font-bold py-3 px-4 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 transition-all duration-300 transform hover:scale-105 shadow-lg shadow-blue-500/20">
            Add New Patient
          </button>
          <button onClick={() => setActiveView('appointments')} className="w-full text-slate-700 font-bold py-3 px-4 rounded-lg bg-slate-200 hover:bg-slate-300 transition-colors duration-200">
            View Calendar
          </button>
        </Card>
        
        <div className="lg:col-span-1">
            <PieChart title="Appointments Breakdown" data={pieChartData} />
        </div>
        
        <div className="lg:col-span-1">
            <EmployeePerformance employees={employees} />
        </div>
        
      </div>

    </div>
  );
};

export default Dashboard;