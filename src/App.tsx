import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminAuthProvider } from './context/AdminContext'
import { AuthProvider } from './context/AuthContext'
import { ContentProvider } from './context/ContentContext'
import { CurrencyProvider } from './context/CurrencyContext'
import './i18n'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminCards } from './pages/admin/AdminCards'
import { AdminContact } from './pages/admin/AdminContact'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { AdminInvestments } from './pages/admin/AdminInvestments'
import { AdminLayout } from './pages/admin/AdminLayout'
import { AdminLogin } from './pages/admin/AdminLogin'
import { AdminMembers } from './pages/admin/AdminMembers'
import { AdminProducts } from './pages/admin/AdminProducts'
import { AdminRates } from './pages/admin/AdminRates'
import { AdminTransactions } from './pages/admin/AdminTransactions'
import { About } from './pages/About'
import { Accessibility } from './pages/Accessibility'
import { Business } from './pages/Business'
import { Contact } from './pages/Contact'
import { Currencies } from './pages/Currencies'
import { Dashboard } from './pages/Dashboard'
import { Disclosures } from './pages/Disclosures'
import { Home } from './pages/Home'
import { InvestmentClass } from './pages/InvestmentClass'
import { Investments } from './pages/Investments'
import { Loans } from './pages/Loans'
import { Login } from './pages/Login'
import { NotFound } from './pages/NotFound'
import { Personal } from './pages/Personal'
import { Privacy } from './pages/Privacy'
import { Register } from './pages/Register'
import { Terms } from './pages/Terms'
import { Wealth } from './pages/Wealth'

export default function App() {
  return (
    <CurrencyProvider>
      <AuthProvider>
        <ContentProvider>
          <AdminAuthProvider>
            <BrowserRouter>
              <Routes>
                <Route
                  path="dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="personal" element={<Personal />} />
                  <Route path="business" element={<Business />} />
                  <Route path="loans" element={<Loans />} />
                  <Route path="investments" element={<Investments />} />
                  <Route path="investments/:classSlug" element={<InvestmentClass />} />
                  <Route path="wealth" element={<Wealth />} />
                  <Route path="currencies" element={<Currencies />} />
                  <Route path="about" element={<About />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="login" element={<Login />} />
                  <Route path="register" element={<Register />} />
                  <Route path="privacy" element={<Privacy />} />
                  <Route path="terms" element={<Terms />} />
                  <Route path="accessibility" element={<Accessibility />} />
                  <Route path="disclosures" element={<Disclosures />} />
                  <Route path="*" element={<NotFound />} />
                </Route>

                <Route path="admin/login" element={<AdminLogin />} />
                <Route path="admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="content" element={<AdminContact />} />
                  <Route path="rates" element={<AdminRates />} />
                  <Route path="products" element={<AdminProducts />} />
                  <Route path="invest" element={<AdminInvestments />} />
                  <Route path="transactions" element={<AdminTransactions />} />
                  <Route path="cards" element={<AdminCards />} />
                  <Route path="members" element={<AdminMembers />} />
                </Route>
              </Routes>
              </Suspense>
            </BrowserRouter>
          </AdminAuthProvider>
        </ContentProvider>
      </AuthProvider>
    </CurrencyProvider>
  )
}
