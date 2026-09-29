/* Main App Component - Handles routing (using react-router-dom), query client and other providers */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/context/AuthContext'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/ProtectedRoute'
import Layout from './components/Layout'

// Pages
import Index from './pages/Index'
import Login from './pages/Login'
import Signup from './pages/Signup'
import OrdersList from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import NewOrder from './pages/NewOrder'
import BikeModelsPage from './pages/BikeModels'
import DefectsPage from './pages/Defects'
import Workstations from './pages/Workstations'
import Inventory from './pages/Inventory'
import Reports from './pages/Reports'
import ProductionSimulationPage from './pages/Simulation'
import Settings from './pages/Settings'
import PresentationPage from './pages/Presentation'
import WorkInstructionsPage from './pages/WorkInstructions'
import NotFound from './pages/NotFound'

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Routes>
          {/* Public-only authentication routes */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Route>

          {/* Protected routes wrapped in Layout */}
          <Route element={<ProtectedRoute />}>
            {/* Fullscreen clean presentation mode without Layout sidebar/topbar */}
            <Route path="/presentation" element={<PresentationPage />} />

            <Route element={<Layout />}>
              <Route path="/" element={<Index />} />
              <Route path="/work-instructions" element={<WorkInstructionsPage />} />
              <Route path="/orders" element={<OrdersList />} />
              <Route path="/orders/new" element={<NewOrder />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
              <Route path="/bike-models" element={<BikeModelsPage />} />
              <Route path="/defects" element={<DefectsPage />} />
              <Route path="/workstations" element={<Workstations />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/simulation" element={<ProductionSimulationPage />} />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowedRoles={['supervisor', 'team_lead']}>
                    <Settings />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
