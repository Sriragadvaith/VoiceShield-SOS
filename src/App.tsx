import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';

import { LanguagePage } from '@/pages/LanguagePage';
import { HomeDashboardPage } from '@/pages/HomeDashboardPage';
import { VoiceAssistantPage } from '@/pages/VoiceAssistantPage';
import { EmergencySosPage } from '@/pages/EmergencySosPage';
import { HospitalsPage } from '@/pages/HospitalsPage';
import { AmbulancePage } from '@/pages/AmbulancePage';
import { CommunicationPage } from '@/pages/CommunicationPage';
import { ContactsPage } from '@/pages/ContactsPage';
import { LocationPage } from '@/pages/LocationPage';
import { EmergencyResponsePage } from '@/pages/EmergencyResponsePage';
import { IncidentHistoryPage } from '@/pages/IncidentHistoryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { DemoCentrePage } from '@/pages/DemoCentrePage';

export default function App() {
  const { hasSelectedLanguage, initializeApp } = useVoiceShieldStore();

  useEffect(() => {
    initializeApp();
  }, []);

  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route
            path="/"
            element={<Navigate to={hasSelectedLanguage ? '/dashboard' : '/language'} replace />}
          />
          <Route path="/language" element={<LanguagePage />} />
          <Route path="/dashboard" element={<HomeDashboardPage />} />
          <Route path="/voice" element={<VoiceAssistantPage />} />
          <Route path="/emergency" element={<EmergencySosPage />} />
          <Route path="/hospitals" element={<HospitalsPage />} />
          <Route path="/ambulance" element={<AmbulancePage />} />
          <Route path="/communication" element={<CommunicationPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/location" element={<LocationPage />} />
          <Route path="/response" element={<EmergencyResponsePage />} />
          <Route path="/history" element={<IncidentHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/demo" element={<DemoCentrePage />} />

          {/* Legacy routes redirected cleanly */}
          <Route path="/tracking" element={<Navigate to="/response" replace />} />
          <Route path="/drone" element={<Navigate to="/response" replace />} />
          <Route path="/admin" element={<Navigate to="/response" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
