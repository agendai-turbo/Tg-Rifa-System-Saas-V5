import { Routes, Route, Navigate } from 'react-router-dom'
import { HomePage }        from '@/pages/HomePage'
import { RafflePage }      from '@/pages/RafflePage'
import { LoginPage }       from '@/pages/admin/LoginPage'
import { DashboardPage }   from '@/pages/admin/DashboardPage'
import { RafflesPage }     from '@/pages/admin/RafflesPage'
import { SettingsPage }    from '@/pages/admin/SettingsPage'
import { CRMPage }         from '@/pages/admin/CRMPage'
import { OperatorPage }    from '@/pages/admin/OperatorPage'
import { FinancialPage }   from '@/pages/admin/FinancialPage'
import { DefaultersPage }  from '@/pages/admin/DefaultersPage'
import { LogsPage }        from '@/pages/admin/LogsPage'
import { ProtectedRoute }  from '@/components/auth/ProtectedRoute'
import { InstallPrompt }   from '@/components/ui/InstallPrompt'
import { useSettingsContext } from '@/context/SettingsContext'
import { useLogoFavicon }  from '@/hooks/useLogoFavicon'

import { SuperAdminDashboardPage } from '@/pages/superadmin/SuperAdminDashboardPage'

function AppShell() {
  const { settings } = useSettingsContext()

  // Atualiza favicon + title dinamicamente com base nas settings da empresa
  useLogoFavicon({
    logoUrl:     settings.logo_url,
    companyName: settings.company_name,
  })

  return (
    <>
      <Routes>
        {/* Public */}
        <Route path="/"          element={<HomePage />} />
        <Route path="/rifa/:id"  element={<RafflePage />} />

        {/* SuperAdmin */}
        <Route path="/superadmin/dashboard" element={<ProtectedRoute><SuperAdminDashboardPage /></ProtectedRoute>} />
        <Route path="/superadmin"           element={<Navigate to="/superadmin/dashboard" replace />} />

        {/* Admin */}
        <Route path="/admin/login"        element={<LoginPage />} />
        <Route path="/admin/dashboard"    element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/admin/raffles"      element={<ProtectedRoute><RafflesPage /></ProtectedRoute>} />
        <Route path="/admin/operator"     element={<ProtectedRoute><OperatorPage /></ProtectedRoute>} />
        <Route path="/admin/crm"          element={<ProtectedRoute><CRMPage /></ProtectedRoute>} />
        <Route path="/admin/defaulters"   element={<ProtectedRoute><DefaultersPage /></ProtectedRoute>} />
        <Route path="/admin/financial"    element={<ProtectedRoute><FinancialPage /></ProtectedRoute>} />
        <Route path="/admin/logs"         element={<ProtectedRoute><LogsPage /></ProtectedRoute>} />
        <Route path="/admin/settings"     element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="*"      element={<Navigate to="/" replace />} />
      </Routes>

      {/* PWA install prompt */}
      <InstallPrompt />
    </>
  )
}

export default function App() {
  return <AppShell />
}
