import api from './api';
import type { Patient, Appointment } from '../types';

// FIX: Changed NodeJS.Timeout to number, which is the correct return type for setInterval in browser environments.
let dataStorageInterval: number | null = null;

// This object holds the state of the webhooks. In a real app, this would be in a DB.
export const webhooks = {
    dataStorageUrl: '',
    whatsappUrl: '',

    updateUrls: (urls: { dataStorage: string; whatsapp: string; }) => {
        webhooks.dataStorageUrl = urls.dataStorage;
        webhooks.whatsappUrl = urls.whatsapp;
    },
    
    // Updated to send a real POST request with fetch
    _post: async (url: string, data: object): Promise<boolean> => {
        if (!url) {
            console.warn("Webhook URL not set. Data not sent.", { data });
            return false;
        }
        try {
            console.log(`[WEBHOOK] Sending POST request to ${url}`);
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                console.error(`[WEBHOOK] Error: Received status ${response.status} from ${url}`, {
                    statusText: response.statusText,
                });
                return false;
            }

            console.log(`[WEBHOOK] Successfully sent data to ${url}`);
            return true;
        } catch (error) {
            console.error(`[WEBHOOK] Network error or invalid URL for POST request to ${url}:`, error);
            return false;
        }
    },

    sendDataStorageUpdate: async (): Promise<boolean> => {
        const allData = await api.getAllData();
        return await webhooks._post(webhooks.dataStorageUrl, allData);
    },

    sendWhatsappMessage: (patient: Patient) => {
        const payload = {
            to: patient.phone,
            message: `Welcome, ${patient.name}! Your case has been created with the following procedures: ${patient.procedures.map(p => p.name).join(', ')}. We will contact you shortly regarding your appointments.`
        };
        // Fire-and-forget is fine for these
        webhooks._post(webhooks.whatsappUrl, payload);
    },

    sendAppointmentWebhook: (appointment: Appointment) => {
        // This function is being deprecated in favor of direct GCal API integration.
        // It's kept here to prevent breaking changes if other parts of the app call it,
        // but it will no longer be used for Google Calendar.
        console.warn("sendAppointmentWebhook is deprecated.");
    },
};

export const startDataStorageWebhook = () => {
    if (webhooks.dataStorageUrl && !dataStorageInterval) {
        dataStorageInterval = setInterval(() => {
            webhooks.sendDataStorageUpdate();
        }, 60000); // 1 minute
        console.log('[WEBHOOK] Data storage webhook interval started.');
    }
};

export const stopDataStorageWebhook = () => {
    if (dataStorageInterval) {
        clearInterval(dataStorageInterval);
        dataStorageInterval = null;
        console.log('[WEBHOOK] Data storage webhook interval stopped.');
    }
};