
import React, { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';

const Header: React.FC = () => {
  const { currentUser } = useContext(AuthContext);

  return (
    <header className="sticky top-0 bg-white/60 backdrop-blur-md z-10 p-4 sm:p-6 border-b border-slate-200/50">
      <div className="flex items-center justify-between">
        {/* Search Bar */}
        <div className="relative w-full max-w-xs">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </div>
          <input 
            type="text" 
            placeholder="Search..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition"
          />
        </div>
        
        {/* User Profile */}
        <div className="flex items-center space-x-4">
          <span className="hidden sm:block font-medium text-slate-700">{currentUser?.name}</span>
          <img 
            src={currentUser?.profilePic || `https://picsum.photos/seed/user/40/40`} 
            alt="User avatar" 
            className="w-10 h-10 rounded-full object-cover" 
          />
        </div>
      </div>
    </header>
  );
};

export default Header;
