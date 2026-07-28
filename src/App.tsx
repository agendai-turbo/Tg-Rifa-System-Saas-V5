import { Routes, Route, Navigate } from 'react-router-dom'
import { HomePage }                from '@/pages/HomePage'
import { RafflePage }              from '@/pages/RafflePage'
import { LoginPage }               from '@/pages/admin/LoginPage'
import { DashboardPage }           from '@/pages/admin/DashboardPage'
import { RafflesPage }             from '@/pages/admin/RafflesPage'
import { SettingsPage }            from '@/pages/admin/SettingsPage'
import { CRMPage }                 from '@/pages/admin/CRMPage'
import { AffiliatesPage }          from '@/pages/admin/AffiliatesPage'
import { OperatorPage }            from '@/pages/admin/OperatorPage'
import { FinancialPage }           from '@/pages/admin/FinancialPage'
import { DefaultersPage }          from '@/pages/admin/DefaultersPage'
import { LogsPage }                from '@/pages/admin/LogsPage'
import { AffiliateRedirectPage }   from '@/pages/AffiliateRedirectPage'
import { ProtectedRoute }          from '@/components/auth/ProtectedRoute'
import { InstallPrompt }           from '@/components/ui/InstallPrompt'
import { useSettingsContext }      from '@/context/SettingsContext'
import { useLogoFavicon }          from '@/hooks/useLogoFavicon'

import { AffiliateAuthProvider }   from '@/context/AffiliateAuthContext'
import { AffiliateLoginPage }      from '@/pages/affiliate/AffiliateLoginPage'
import { AffiliateDashboardPage }  from '@/pages/affiliate/AffiliateDashboardPage'

import { SuperAdminDashboardPage } from '@/pages/superadmin/SuperAdminDashboardPage'
import { SuperAdminSettingsPage }  from '@/pages/superadmin/SuperAdminSettingsPage'
import { SuperAdminLoginPage }     from '@/pages/superadmin/SuperAdminLoginPage'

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
        {/* Public Landing Page & Affiliate Links */}
        <Route path="/"                            element={<HomePage />} />
        <Route path="/rifa/:id"                    element={<RafflePage />} />
        <Route path="/:slug/rifa/:id"              element={<RafflePage />} />
        <Route path="/a/:affiliateSlug"            element={<AffiliateRedirectPage />} />
        <Route path="/:slug/a/:affiliateSlug"      element={<AffiliateRedirectPage />} />

        {/* Affiliate Portal Exclusivo */}
        <Route path="/portal/afiliado"                    element={<AffiliateLoginPage />} />
        <Route path="/portal/afiliado/dashboard"          element={<AffiliateDashboardPage />} />
        <Route path="/afiliado/login"                     element={<AffiliateLoginPage />} />
        <Route path="/admin/afiliado"                     element={<AffiliateLoginPage />} />
        <Route path="/:slug/portal/afiliado"              element={<AffiliateLoginPage />} />
        <Route path="/:slug/portal/afiliado/dashboard"    element={<AffiliateDashboardPage />} />
        <Route path="/:slug/afiliado/login"               element={<AffiliateLoginPage />} />
        <Route path="/:slug/admin/afiliado"               element={<AffiliateLoginPage />} />

        {/* SuperAdmin Master Routes */}
        <Route path="/superadmin/login"     element={<SuperAdminLoginPage />} />
        <Route path="/superadmin/dashboard" element={<ProtectedRoute requireSuperAdmin><SuperAdminDashboardPage /></ProtectedRoute>} />
        <Route path="/superadmin/settings"  element={<ProtectedRoute requireSuperAdmin><SuperAdminSettingsPage /></ProtectedRoute>} />
        <Route path="/superadmin"           element={<SuperAdminLoginPage />} />

        {/* Admin Routes Standard */}
        <Route path="/admin/login"        element={<LoginPage />} />
        <Route path="/admin/dashboard"    element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/admin/raffles"      element={<ProtectedRoute><RafflesPage /></ProtectedRoute>} />
        <Route path="/admin/operator"     element={<ProtectedRoute><OperatorPage /></ProtectedRoute>} />
        <Route path="/admin/crm"          element={<ProtectedRoute><CRMPage /></ProtectedRoute>} />
        <Route path="/admin/affiliates"   element={<ProtectedRoute><AffiliatesPage /></ProtectedRoute>} />
        <Route path="/admin/defaulters"   element={<ProtectedRoute><DefaultersPage /></ProtectedRoute>} />
        <Route path="/admin/financial"    element={<ProtectedRoute><FinancialPage /></ProtectedRoute>} />
        <Route path="/admin/logs"         element={<ProtectedRoute><LogsPage /></ProtectedRoute>} />
        <Route path="/admin/settings"     element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/admin"              element={<Navigate to="/admin/dashboard" replace />} />

        {/* Tenant Dynamic Routes (e.g. /:slug/admin/dashboard) */}
        <Route path="/:slug/admin/login"      element={<LoginPage />} />
        <Route path="/:slug/admin/dashboard"  element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/raffles"    element={<ProtectedRoute><RafflesPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/operator"   element={<ProtectedRoute><OperatorPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/crm"        element={<ProtectedRoute><CRMPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/affiliates" element={<ProtectedRoute><AffiliatesPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/defaulters" element={<ProtectedRoute><DefaultersPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/financial"  element={<ProtectedRoute><FinancialPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/logs"       element={<ProtectedRoute><LogsPage /></ProtectedRoute>} />
        <Route path="/:slug/admin/settings"   element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/:slug/admin"            element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />

        {/* Fallback Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* PWA install prompt */}
      <InstallPrompt />
    </>
  )
}

export default function App() {
  return (
    <AffiliateAuthProvider>
      <AppShell />
    </AffiliateAuthProvider>
  )
}
