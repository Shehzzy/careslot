import { Routes, Route } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, Stethoscope, CalendarCog, Home as HomeIcon } from 'lucide-react';
import SiteLayout from './components/layout/SiteLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import Logo from './components/Logo';
import Home from './pages/Home';
import Doctors from './pages/Doctors';
import DoctorProfile from './pages/DoctorProfile';
import MyAppointments from './pages/patient/MyAppointments';
import Account from './pages/Account';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';
import DoctorToday from './pages/doctor/Today';
import DoctorSettings from './pages/doctor/Settings';
import AdminDashboard from './pages/admin/Dashboard';
import AdminAppointments from './pages/admin/Appointments';
import AdminDoctors from './pages/admin/Doctors';

const doctorNav = [
  { to: '/doctor', label: 'My schedule', icon: CalendarDays, end: true },
  { to: '/doctor/availability', label: 'Availability', icon: CalendarCog },
  { to: '/', label: 'Public site', icon: HomeIcon, end: true },
];
const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/', label: 'Public site', icon: HomeIcon, end: true },
];

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="doctors" element={<Doctors />} />
          <Route path="doctors/:id" element={<DoctorProfile />} />
          <Route path="appointments" element={<ProtectedRoute roles={['patient']}><MyAppointments /></ProtectedRoute>} />
          <Route path="account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="doctor" element={<ProtectedRoute roles={['doctor']}><DashboardLayout nav={doctorNav} brand={<Logo light />} /></ProtectedRoute>}>
          <Route index element={<DoctorToday />} />
          <Route path="availability" element={<DoctorSettings />} />
        </Route>
        <Route path="admin" element={<ProtectedRoute roles={['admin']}><DashboardLayout nav={adminNav} brand={<Logo light />} /></ProtectedRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="doctors" element={<AdminDoctors />} />
        </Route>
      </Routes>
    </>
  );
}
