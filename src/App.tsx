import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminAuthProvider } from './context/AdminContext'
import { AuthProvider } from './context/AuthContext'
import { ContentProvider } from './context/ContentContext'
import { CurrencyProvider } from './context/CurrencyContext'
import './i18n'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'

const AdminCards = lazy(() => import('./pages/admin/AdminCards').then((m) => ({ default: m.AdminCards })))
const AdminContact = lazy(() => import('./pages/admin/AdminContact').then((m) => ({ default: m.AdminContact })))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })))
const AdminInvestments = lazy(() => import('./pages/admin/AdminInvestments').then((m) => ({ default: m.AdminInvestments })))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin').then((m) => ({ default: m.AdminLogin })))
const AdminMembers = lazy(() => import('./pages/admin/AdminMembers').then((m) => ({ default: m.AdminMembers })))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts').then((m) => ({ default: m.AdminProducts })))
const AdminRates = lazy(() => import('./pages/admin/AdminRates').then((m) => ({ default: m.AdminRates })))
const AdminTransactions = lazy(() => import('./pages/admin/AdminTransactions').then((m) => ({ default: m.AdminTransactions })))
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })))
const Accessibility = lazy(() => import('./pages/Accessibility').then((m) => ({ default: m.Accessibility })))
const Business = lazy(() => import('./pages/Business').then((m) => ({ default: m.Business })))
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })))
const Currencies = lazy(() => import('./pages/Currencies').then((m) => ({ default: m.Currencies })))
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const Disclosures = lazy(() => import('./pages/Disclosures').then((m) => ({ default: m.Disclosures })))
const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })))
const InvestmentClass = lazy(() => import('./pages/InvestmentClass').then((m) => ({ default: m.InvestmentClass })))
const Investments = lazy(() => import('./pages/Investments').then((m) => ({ default: m.Investments })))
const Loans = lazy(() => import('./pages/Loans').then((m) => ({ default: m.Loans })))
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })))
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })))
const Personal = lazy(() => import('./pages/Personal').then((m) => ({ default: m.Personal })))
const Privacy = lazy(() => import('./pages/Privacy').then((m) => ({ default: m.Privacy })))
const Register = lazy(() => import('./pages/Register').then((m) => ({ default: m.Register })))
const Terms = lazy(() => import('./pages/Terms').then((m) => ({ default: m.Terms })))
const Wealth = lazy(() => import('./pages/Wealth').then((m) => ({ default: m.Wealth })))

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center px-6 py-16 text-sm font-medium text-brand-600">
      Loading…
    </div>
  )
}

export default function App() {
  return (
    <CurrencyProvider>
      <AuthProvider>
        <ContentProvider>
          <AdminAuthProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteFallback />}>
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
