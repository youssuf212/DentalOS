import React, { useState, useContext, useEffect } from 'react';
import Card from './Card';
import { AuthContext } from '../contexts/AuthContext';
import { webhooks, startDataStorageWebhook, stopDataStorageWebhook } from '../services/webhookService';
import { googleCalendarService } from '../services/googleCalendarService';

const Settings: React.FC = () => {
  const { currentUser, updateUser } = useContext(AuthContext);
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [profilePicPreview, setProfilePicPreview] = useState(currentUser?.profilePic);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [webhookUrls, setWebhookUrls] = useState({
      dataStorage: '',
      whatsapp: '',
  });
  const [isSyncing, setIsSyncing] = useState(false);

  // Google Calendar State
  const [isGCalConnected, setIsGCalConnected] = useState(false);
  const [isGCalSyncing, setIsGCalSyncing] = useState(false);

  useEffect(() => {
    // Load saved webhook URLs from our mock service state
    setWebhookUrls({
        dataStorage: webhooks.dataStorageUrl,
        whatsapp: webhooks.whatsappUrl,
    });

    // Check Google Calendar auth status. The service now self-initializes.
    const checkGCalStatus = async () => {
        const signedIn = await googleCalendarService.isUserSignedIn();
        setIsGCalConnected(signedIn);
    };
    checkGCalStatus();
  }, []);

  const handleProfilePicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          setProfilePic(file);
          setProfilePicPreview(URL.createObjectURL(file));
      }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
      e.preventDefault();
      // In a real app, you'd upload the file and get a URL.
      // Here we just update the preview URL.
      await updateUser({ profilePic: profilePicPreview });
      alert('Profile updated!');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
      e.preventDefault();
      if (newPassword !== confirmPassword) {
          alert("New passwords don't match!");
          return;
      }
      // In a real app, you'd verify the currentPassword on the backend.
      try {
        await updateUser({ password: newPassword });
        alert('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } catch (error) {
        alert('Failed to change password.');
      }
  };

  const handleWebhookSave = () => {
      webhooks.updateUrls(webhookUrls);
      
      // Stop any existing interval and start a new one if the URL is set
      stopDataStorageWebhook();
      if (webhookUrls.dataStorage) {
          startDataStorageWebhook();
      }
      
      alert('Webhook settings saved!');
  };

  const handleManualSync = async () => {
      setIsSyncing(true);
      const success = await webhooks.sendDataStorageUpdate();
      setIsSyncing(false);
      
      if (success) {
        alert('Manual sync successful! Your n8n workflow should have received the data.');
      } else {
        alert('Manual sync failed. Please check the browser console for errors and verify your webhook URL and n8n setup.');
      }
  };
  
  const handleGCalConnect = () => {
    googleCalendarService.signIn().then(() => {
        setIsGCalConnected(true);
        alert('Successfully connected to Google Calendar!');
    }).catch(err => {
        console.error("Google Sign-In Error", err);
        alert('Failed to connect to Google Calendar.');
    });
  };

  const handleGCalDisconnect = async () => {
    await googleCalendarService.signOut();
    setIsGCalConnected(false);
    alert('Disconnected from Google Calendar.');
  };

  const handleGCalManualSync = async () => {
    setIsGCalSyncing(true);
    try {
        await googleCalendarService.syncAllAppointments();
        alert('Full calendar sync successful!');
    } catch (error) {
        console.error("Full sync failed", error);
        alert('Calendar sync failed. Please check the browser console for details.');
    } finally {
        setIsGCalSyncing(false);
    }
  };

  return (
    <div className="space-y-8">
        <h2 className="text-3xl font-bold text-slate-800">Settings</h2>
        
        {/* Profile Settings */}
        <Card>
            <form onSubmit={handleProfileUpdate} className="space-y-6">
                <h3 className="text-xl font-bold text-slate-700 mb-2">Profile Settings</h3>
                <div className="flex items-center space-x-6">
                    <img src={profilePicPreview} alt="Profile preview" className="w-24 h-24 rounded-full object-cover" />
                    <div>
                        <label htmlFor="profile-pic-upload" className="cursor-pointer text-sm font-semibold bg-white border border-slate-300 rounded-md px-4 py-2 hover:bg-slate-50">
                            Change Picture
                        </label>
                        <input id="profile-pic-upload" type="file" className="hidden" accept="image/*" onChange={handleProfilePicChange} />
                        <p className="text-xs text-slate-500 mt-2">PNG, JPG, GIF up to 10MB.</p>
                    </div>
                </div>
                 <div className="flex justify-end pt-4">
                    <button type="submit" className="text-white font-bold py-2 px-5 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 transition-transform transform hover:scale-105">
                        Save Profile
                    </button>
                </div>
            </form>
        </Card>

        {/* Password Settings */}
        <Card>
            <form onSubmit={handlePasswordChange} className="space-y-4">
                <h3 className="text-xl font-bold text-slate-700 mb-2">Change Password</h3>
                <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Current Password</label>
                    <input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="••••••••••••" className="w-full max-w-md p-2 border border-slate-300 rounded-lg" required />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">New Password</label>
                    <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••••••" className="w-full max-w-md p-2 border border-slate-300 rounded-lg" required />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Confirm New Password</label>
                    <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••••••" className="w-full max-w-md p-2 border border-slate-300 rounded-lg" required />
                </div>
                <div className="flex justify-end pt-4">
                    <button type="submit" className="text-white font-bold py-2 px-5 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 transition-transform transform hover:scale-105">
                        Update Password
                    </button>
                </div>
            </form>
        </Card>

        {/* Integrations (Admin only) */}
        {currentUser?.role === 'admin' && (
             <Card>
                <div className="space-y-6">
                    <h3 className="text-xl font-bold text-slate-700 mb-2">Integrations</h3>
                    
                    {/* Google Calendar Integration */}
                    <div className="p-4 border rounded-lg bg-slate-50/50">
                        <h4 className="text-lg font-semibold text-slate-700 mb-2">Google Calendar</h4>
                        <p className="text-sm text-slate-500 mb-4">Connect your Google account to automatically sync appointments to a 'Dental OS Appointments' calendar.</p>
                        {isGCalConnected ? (
                            <div className="flex items-center space-x-4">
                               <button onClick={handleGCalManualSync} disabled={isGCalSyncing} className="text-sm font-semibold bg-green-100 text-green-700 px-4 py-2 rounded-md hover:bg-green-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                    {isGCalSyncing ? 'Syncing...' : 'Sync All Appointments'}
                                </button>
                                <button onClick={handleGCalDisconnect} className="text-sm font-semibold bg-red-100 text-red-700 px-4 py-2 rounded-md hover:bg-red-200 transition-colors">
                                    Disconnect
                                </button>
                            </div>
                        ) : (
                            <button onClick={handleGCalConnect} className="text-sm font-semibold bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-2">
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm0 1.5a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5ZM12 7.5a.75.75 0 0 1 .75.75v3.75h3.75a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1-.75-.75V8.25a.75.75 0 0 1 .75-.75Z" clipRule="evenodd"></path></svg>
                                <span>Connect Google Calendar</span>
                            </button>
                        )}
                    </div>
                    
                    {/* Webhook Settings */}
                    <div className="space-y-4">
                         <h4 className="text-lg font-semibold text-slate-700 mb-2 pt-4 border-t">Webhook Integrations (for n8n, etc.)</h4>
                        <div>
                            <div className="flex items-center justify-between">
                                <label className="block text-sm font-medium text-slate-600 mb-1">Data Storage Webhook URL</label>
                                <button onClick={handleManualSync} disabled={isSyncing || !webhookUrls.dataStorage} className="text-xs font-semibold bg-indigo-100 text-indigo-700 px-3 py-1 rounded-md hover:bg-indigo-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                    {isSyncing ? 'Syncing...' : 'Sync Now'}
                                </button>
                            </div>
                            <input type="url" placeholder="https://your-service.com/api/data-sync" value={webhookUrls.dataStorage} onChange={e => setWebhookUrls({...webhookUrls, dataStorage: e.target.value})} className="w-full p-2 border border-slate-300 rounded-lg" />
                            <p className="text-xs text-slate-500 mt-1">All application data will be sent to this URL every minute or with manual sync.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">WhatsApp Messages Webhook URL</label>
                            <input type="url" placeholder="https://your-service.com/api/whatsapp" value={webhookUrls.whatsapp} onChange={e => setWebhookUrls({...webhookUrls, whatsapp: e.target.value})} className="w-full p-2 border border-slate-300 rounded-lg" />
                             <p className="text-xs text-slate-500 mt-1">Sends new patient/appointment info for messaging.</p>
                        </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t">
                        <button onClick={handleWebhookSave} className="text-white font-bold py-2 px-5 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 transition-transform transform hover:scale-105">
                            Save Webhook Settings
                        </button>
                    </div>
                </div>
            </Card>
        )}
    </div>
  );
};

export default Settings;