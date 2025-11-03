import type { Appointment } from '../types';
import api from './api';

// These should be stored as environment variables and not be hardcoded.
const GOOGLE_CLIENT_ID = '409841003119-u7lk5m3sp754gbqgb8e3k78hrlpusret.apps.googleusercontent.com';
const GOOGLE_API_KEY = 'AIzaSyD0Eezj39vXimaQHiUOlcHTBlvaVf8awFE';
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest';
const SCOPES = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar';

const CALENDAR_NAME = 'Dental OS Appointments';

declare global {
    interface Window {
        gapi: any;
        google: any;
    }
}

class GoogleCalendarService {
    private gapi: any;
    private google: any;
    private tokenClient: any;
    private dentalCalendarId: string | null = null;
    
    private initializationPromise: Promise<void> | null = null;

    private initialize(): Promise<void> {
        if (this.initializationPromise) {
            return this.initializationPromise;
        }

        this.initializationPromise = new Promise(async (resolve, reject) => {
            try {
                // 1. Wait for Google API scripts to be loaded on the window
                await new Promise<void>((resolveScript, rejectScript) => {
                    let attempts = 0;
                    const checkScripts = () => {
                        if (window.gapi && window.google) {
                            this.gapi = window.gapi;
                            this.google = window.google;
                            resolveScript();
                        } else if (attempts > 50) { // 5-second timeout
                            rejectScript(new Error("Google API scripts failed to load."));
                        } else {
                            attempts++;
                            setTimeout(checkScripts, 100);
                        }
                    };
                    checkScripts();
                });

                // 2. Initialize GAPI client for API calls
                await new Promise<void>((resolveGapi, rejectGapi) => {
                    this.gapi.load('client', async () => {
                        try {
                            await this.gapi.client.init({
                                apiKey: GOOGLE_API_KEY,
                                discoveryDocs: [DISCOVERY_DOC],
                            });
                            resolveGapi();
                        } catch (error) {
                            console.error("Error initializing gapi client", error);
                            rejectGapi(error);
                        }
                    });
                });

                // 3. Initialize GIS client for authentication
                this.tokenClient = this.google.accounts.oauth2.initTokenClient({
                    client_id: GOOGLE_CLIENT_ID,
                    scope: SCOPES,
                    callback: '', // Callback is handled by the promise wrapper in signIn
                });

                resolve();
            } catch (error) {
                // If initialization fails, reset the promise to allow retries
                this.initializationPromise = null;
                reject(error);
            }
        });

        return this.initializationPromise;
    }

    async isUserSignedIn(): Promise<boolean> {
        await this.initialize();
        return this.gapi.client.getToken() !== null;
    }
    
    async signIn(): Promise<void> {
        await this.initialize();
        
        return new Promise((resolve, reject) => {
            if (!this.tokenClient) {
                return reject("Token client not initialized");
            }

            // Await user consent and token
            this.tokenClient.callback = (resp: any) => {
                if (resp.error) {
                    return reject(resp);
                }
                this.gapi.client.setToken(resp);
                resolve();
            };

            if (this.gapi.client.getToken() === null) {
                // Prompt the user to select an account and grant access
                this.tokenClient.requestAccessToken({ prompt: 'consent' });
            } else {
                // Skip display of account chooser and grant button for returning users
                this.tokenClient.requestAccessToken({ prompt: '' });
            }
        });
    }

    async signOut() {
        await this.initialize();
        const token = this.gapi.client.getToken();
        if (token !== null) {
            this.google.accounts.oauth2.revoke(token.access_token, () => {
                this.gapi.client.setToken(null);
                this.dentalCalendarId = null;
            });
        }
    }

    private async findOrCreateDentalCalendar(): Promise<string> {
        if (this.dentalCalendarId) return this.dentalCalendarId;

        // Check if calendar already exists
        const response = await this.gapi.client.calendar.calendarList.list();
        const existingCalendar = response.result.items.find((cal: any) => cal.summary === CALENDAR_NAME);
        
        if (existingCalendar) {
            this.dentalCalendarId = existingCalendar.id;
            return existingCalendar.id;
        }

        // Create the calendar if it doesn't exist
        const createResponse = await this.gapi.client.calendar.calendars.insert({
            summary: CALENDAR_NAME,
        });
        
        this.dentalCalendarId = createResponse.result.id;
        return createResponse.result.id;
    }
    
    async syncAppointment(appointment: Appointment) {
        await this.initialize();
        if (! (await this.isUserSignedIn())) {
            console.log("Not signed into Google, skipping sync.");
            return;
        }

        const calendarId = await this.findOrCreateDentalCalendar();
        
        const event = {
            summary: `${appointment.patientName} - ${appointment.procedure}`,
            description: `Appointment for ${appointment.patientName}.\nProcedure: ${appointment.procedure}.\nStatus: ${appointment.status}.`,
            start: { dateTime: new Date(appointment.date).toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
            end: { dateTime: new Date(new Date(appointment.date).getTime() + 60 * 60 * 1000).toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }, // Assume 1 hour duration
            extendedProperties: {
                private: {
                    appointmentId: appointment.id,
                }
            }
        };

        // Check if an event for this appointment already exists
        const existingEvents = await this.gapi.client.calendar.events.list({
            calendarId: calendarId,
            privateExtendedProperty: `appointmentId=${appointment.id}`
        });

        if (existingEvents.result.items.length > 0) {
            // Update existing event
            const eventId = existingEvents.result.items[0].id;
            await this.gapi.client.calendar.events.update({
                calendarId: calendarId,
                eventId: eventId,
                resource: event
            });
            console.log("Google Calendar event updated:", appointment.id);
        } else {
            // Create new event
            await this.gapi.client.calendar.events.insert({
                calendarId: calendarId,
                resource: event
            });
             console.log("Google Calendar event created:", appointment.id);
        }
    }

    async syncAllAppointments() {
        await this.initialize();
        if (!(await this.isUserSignedIn())) {
            await this.signIn();
        }
        
        const appointments = await api.getAppointments();
        for (const appointment of appointments) {
            try {
                await this.syncAppointment(appointment);
            } catch (error) {
                console.error(`Failed to sync appointment ${appointment.id}:`, error);
            }
        }
    }
}

export const googleCalendarService = new GoogleCalendarService();