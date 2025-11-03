
import React, { useState, useContext } from 'react';
import { AuthContext } from './contexts/AuthContext';
import type { View } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import PatientList from './components/PatientList';
import PatientForm from './components/PatientForm';
import CalendarView from './components/CalendarView';
import Settings from './components/Settings';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import Employees from './components/Employees';


function App() {
  const { currentUser } = useContext(AuthContext);
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);

  const handleEditPatient = (id: string) => {
    setEditingPatientId(id);
    setActiveView('addPatient');
  };

  const handleFinishEditing = () => {
    setEditingPatientId(null);
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard setActiveView={setActiveView} />;
      case 'appointments':
        return <CalendarView />;
      case 'patients':
        return <PatientList onEditPatient={handleEditPatient} />;
      case 'addPatient':
        return <PatientForm 
                  setActiveView={setActiveView} 
                  patientId={editingPatientId}
                  onFinishEditing={handleFinishEditing} 
                />;
      case 'employees':
        return <Employees />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard setActiveView={setActiveView} />;
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        {authView === 'login' 
          ? <LoginPage onSwitchToRegister={() => setAuthView('register')} /> 
          : <RegisterPage onSwitchToLogin={() => setAuthView('login')} />
        }
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-cyan-50 via-blue-50 to-slate-100 opacity-50 z-0"></div>
      
      <Sidebar activeView={activeView} setActiveView={setActiveView} />

      <main className="flex-1 lg:ml-64 relative z-10">
        <Header />
        <div className="p-4 md:p-8 animate-fadeInUp">
          {renderView()}
        </div>
      </main>
    </div>
  );
}

export default App;