import React, { useState, useEffect } from 'react';
import Card from './Card';
import api from '../services/api';
import type { Appointment, AppointmentStatus } from '../types';
import AppointmentDetailModal from './AppointmentDetailModal';
import AddAppointmentModal from './AddAppointmentModal';
import { googleCalendarService } from '../services/googleCalendarService';

const CalendarView: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newAppointmentDate, setNewAppointmentDate] = useState<Date | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const fetchAppointments = () => {
    setLoading(true);
    api.getAppointments().then(data => {
      setAppointments(data);
      setLoading(false);
    }).catch(error => {
        console.error("Failed to fetch appointments:", error);
        setLoading(false);
    });
  }

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleAppointmentClick = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsDetailModalOpen(true);
  };
  
  const handleAddAppointmentClick = (date?: Date) => {
    setNewAppointmentDate(date || new Date());
    setIsAddModalOpen(true);
  };

  const handleStatusUpdate = async (appointmentId: string, status: AppointmentStatus) => {
    try {
      const updatedAppointment = await api.updateAppointmentStatus(appointmentId, status);
      googleCalendarService.syncAppointment(updatedAppointment); // Sync with Google Calendar
      
      // Update local state without full refetch
      setAppointments(prevApps => prevApps.map(app => app.id === appointmentId ? updatedAppointment : app));
      
      setIsDetailModalOpen(false);
    } catch (error) {
      console.error("Failed to update appointment status", error);
      alert("An error occurred while updating the status.");
    }
  }

  const changeMonth = (delta: number) => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate);
      newDate.setMonth(newDate.getMonth() + delta);
      return newDate;
    });
  };
  
  const getStatusColor = (status: AppointmentStatus) => {
    switch(status) {
        case 'Completed': return 'bg-green-100 text-green-800 hover:bg-green-200';
        case 'Scheduled':
        default: return 'bg-cyan-100 text-cyan-800 hover:bg-cyan-200';
    }
  }

  // --- Drag and Drop Handlers ---
  const handleDragStart = (e: React.DragEvent<HTMLButtonElement>, appointmentId: string) => {
    e.dataTransfer.setData("appointmentId", appointmentId);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const target = (e.target as HTMLElement).closest('[data-date]');
    if (target) {
        setDragOverDate(target.getAttribute('data-date'));
    }
  };

  const handleDragLeave = () => {
      setDragOverDate(null);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverDate(null);
    const appointmentId = e.dataTransfer.getData("appointmentId");
    const targetDayElement = (e.target as HTMLElement).closest('[data-date]');
    
    if (targetDayElement && appointmentId) {
      const newDateStr = targetDayElement.getAttribute('data-date');
      if (newDateStr) {
        const originalAppointments = [...appointments];
        const appointmentToMove = originalAppointments.find(app => app.id === appointmentId);

        if (!appointmentToMove) {
          console.error("Appointment to move not found");
          return;
        }

        const newDate = new Date(`${newDateStr}T00:00:00`);
        const originalTime = new Date(appointmentToMove.date);
        newDate.setHours(originalTime.getHours(), originalTime.getMinutes(), originalTime.getSeconds(), originalTime.getMilliseconds());

        // Optimistic UI update
        const updatedAppointments = appointments.map(app => 
          app.id === appointmentId ? { ...app, date: newDate.toISOString() } : app
        );
        setAppointments(updatedAppointments);

        try {
          const updatedAppointment = await api.updateAppointmentDate(appointmentId, newDate);
          googleCalendarService.syncAppointment(updatedAppointment); // Sync with Google Calendar
        } catch (error) {
          console.error("Failed to reschedule appointment", error);
          alert("Failed to reschedule. Reverting change.");
          setAppointments(originalAppointments); // Revert on failure
        }
      }
    }
  };


  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
        days.push(<div key={`empty-${i}`} className="border-r border-b p-2"></div>);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
        const today = new Date();
        const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
        const dayDate = new Date(year, month, day);
        const dayDateString = dayDate.toISOString().split('T')[0];

        const dayAppointments = appointments.filter(app => {
            const appDate = new Date(app.date);
            return appDate.getFullYear() === year && appDate.getMonth() === month && appDate.getDate() === day;
        });

        days.push(
            <div 
              key={day} 
              data-date={dayDateString}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => handleAddAppointmentClick(dayDate)}
              className={`border-r border-b p-2 min-h-[120px] flex flex-col transition-colors duration-200 cursor-pointer ${dragOverDate === dayDateString ? 'bg-blue-100' : 'hover:bg-slate-50/50'}`}
            >
                <div 
                    className={`font-semibold self-start flex items-center justify-center rounded-full w-7 h-7 transition-colors ${isToday ? 'bg-blue-500 text-white' : 'text-slate-700'}`}
                >
                    {day}
                </div>
                <div className="flex-grow mt-1 space-y-1 overflow-y-auto">
                    {dayAppointments.map(app => (
                        <button 
                            key={app.id} 
                            onClick={(e) => {
                                e.stopPropagation();
                                handleAppointmentClick(app);
                            }}
                            draggable="true"
                            onDragStart={(e) => handleDragStart(e, app.id)}
                            className={`w-full text-left text-xs p-1.5 rounded-md transition-all truncate cursor-grab active:cursor-grabbing ${getStatusColor(app.status)}`}
                        >
                            <p className="font-semibold">{app.patientName}</p>
                            <p>{app.procedure}</p>
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-4">
                <button onClick={() => changeMonth(-1)} className="px-4 py-2 bg-slate-200 rounded-lg hover:bg-slate-300 transition-colors">&lt; Prev</button>
                <h3 className="text-xl font-bold text-slate-700">
                    {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h3>
                <button onClick={() => changeMonth(1)} className="px-4 py-2 bg-slate-200 rounded-lg hover:bg-slate-300 transition-colors">Next &gt;</button>
            </div>
            <div className="grid grid-cols-7 border-t border-l">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="p-2 text-center font-bold text-slate-600 border-r border-b bg-slate-50">{day}</div>
                ))}
                {days}
            </div>
        </div>
    );
  };

  const renderListView = () => {
    const upcomingAppointments = appointments.filter(app => new Date(app.date) >= new Date());
    return (
    <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
        <h3 className="font-semibold text-slate-700 mb-3">Upcoming Appointments</h3>
        {loading ? (
            <p className="text-slate-500">Loading appointments...</p>
        ) : upcomingAppointments.length > 0 ? (
            <ul className="space-y-3">
            {upcomingAppointments.map(app => {
                const appDate = new Date(app.date);
                return (
                <li key={app.id} onClick={() => handleAppointmentClick(app)} className={`flex items-center p-3 bg-white rounded-md shadow-sm border border-slate-200 cursor-pointer hover:shadow-md transition-shadow`}>
                <div className="flex-shrink-0 w-16 text-center">
                    <div className="text-sm font-bold text-blue-600">{appDate.toLocaleString('default', { month: 'short' }).toUpperCase()}</div>
                    <div className="text-2xl font-bold text-slate-700">{appDate.getDate()}</div>
                </div>
                <div className="border-l border-slate-200 pl-4 ml-4 flex-grow">
                    <p className="font-semibold text-slate-800">{app.patientName}</p>
                    <p className="text-sm text-slate-500">{app.procedure}</p>
                </div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${getStatusColor(app.status)}`}>
                    {app.status}
                </span>
                </li>
            )})}
            </ul>
        ) : (
            <p className="text-slate-500">No upcoming appointments.</p>
        )}
    </div>
  )};

  return (
    <>
      <Card>
        <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
            <h2 className="text-2xl font-bold text-slate-800">Appointments Calendar</h2>
            <div className="flex items-center space-x-4">
                <button
                    onClick={() => handleAddAppointmentClick()}
                    className="px-4 py-2 text-sm font-semibold text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors shadow-sm"
                >
                    + Add Appointment
                </button>
                <div className="flex items-center space-x-2 p-1 bg-slate-200 rounded-lg">
                    <button 
                        onClick={() => setViewMode('calendar')}
                        className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${viewMode === 'calendar' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
                    >
                        Calendar
                    </button>
                    <button 
                        onClick={() => setViewMode('list')}
                        className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
                    >
                        List
                    </button>
                </div>
            </div>
        </div>
        
        {loading && <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div></div>}
        {!loading && viewMode === 'calendar' && renderCalendar()}
        {!loading && viewMode === 'list' && renderListView()}
      </Card>

      <AppointmentDetailModal 
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        appointment={selectedAppointment}
        onStatusUpdate={handleStatusUpdate}
      />
      
      <AddAppointmentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAppointmentAdded={fetchAppointments}
        initialDate={newAppointmentDate}
      />
    </>
  );
};

export default CalendarView;