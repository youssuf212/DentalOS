import React, { useContext } from 'react';
import { ICONS } from '../constants';
import type { View, Role } from '../types';
import { AuthContext } from '../contexts/AuthContext';

interface SidebarProps {
  activeView: View;
  setActiveView: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView }) => {
  const { currentUser, logout } = useContext(AuthContext);

  // FIX: Changed JSX.Element to React.ReactNode to resolve namespace error.
  const navItems: { id: View; label: string; icon: React.ReactNode; roles: Role[] }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: ICONS.dashboard, roles: ['admin', 'employee'] },
    { id: 'appointments', label: 'Appointments', icon: ICONS.appointments, roles: ['admin', 'employee'] },
    { id: 'patients', label: 'Patients', icon: ICONS.patients, roles: ['admin', 'employee'] },
    { id: 'addPatient', label: 'Add Patient', icon: ICONS.addPatient, roles: ['admin', 'employee'] },
    { id: 'employees', label: 'Employees', icon: ICONS.employees, roles: ['admin'] },
    { id: 'settings', label: 'Settings', icon: ICONS.settings, roles: ['admin', 'employee'] },
  ];

  return (
    <aside className="fixed top-0 left-0 w-64 h-full bg-white/80 backdrop-blur-lg border-r border-slate-200/50 shadow-sm z-20 hidden lg:flex flex-col">
      {/* Logo */}
      <div className="flex items-center justify-center h-20 border-b border-slate-200/50">
        <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-lg shadow-md mr-3"></div>
        <h1 className="text-xl font-bold text-slate-800">Dental OS</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navItems.map((item) => (
          item.roles.includes(currentUser!.role) && (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ease-in-out
                ${activeView === item.id 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/40' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }`}
            >
              {item.icon}
              <span className="ml-3">{item.label}</span>
            </button>
          )
        ))}
      </nav>

      {/* Footer / Logout */}
      <div className="px-4 py-6 border-t border-slate-200/50">
        <button 
          onClick={logout}
          className="w-full flex items-center px-4 py-3 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-colors duration-200"
        >
          {ICONS.logout}
          <span className="ml-3">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;