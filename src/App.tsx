import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

// Scroll to top on every route change
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
};
import { LanguageProvider, useTranslation } from './i18n';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LocationProvider } from './context/LocationContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Header } from './components/layouts/Header';
import { Footer } from './components/layouts/Footer';
import { ProtectedRoute } from './components/layouts/ProtectedRoute';
import { DashboardLayout } from './components/layouts/DashboardLayout';
import { PatientLayout } from './components/layouts/PatientLayout';

// Public Pages
import { Home } from './pages/public/Home';
import { SearchPage } from './pages/public/SearchPage';
import { DoctorList } from './pages/public/DoctorList';
import { DoctorDetails } from './pages/public/DoctorDetails';
import { HospitalList } from './pages/public/HospitalList';
import { HospitalDetails } from './pages/public/HospitalDetails';
import { ClinicList } from './pages/public/ClinicList';
import { ClinicDetails } from './pages/public/ClinicDetails';
import { SpecialtiesPage } from './pages/public/SpecialtiesPage';
import { ConditionsPage } from './pages/public/ConditionsPage';
import { LabList } from './pages/public/LabList';
import { NotFoundPage } from './pages/public/NotFoundPage';

import { JoinProviderPage } from './pages/public/JoinProviderPage';
import {
  AboutPage,
  ServicesPage,
  PartnersPage,
  ContactPage,
  FaqPage,
  HelpPage,
  PrivacyPage,
  TermsPage,
  AccessibilityPage,
  CareersPage,
  ReferPage,
} from './pages/public/StaticPages';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ProviderSetupPage } from './pages/auth/ProviderSetupPage';

// Booking Page
import { BookingPage } from './pages/booking/BookingPage';

// Patient Portal
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { PatientBookings } from './pages/patient/PatientBookings';
import { PatientProfile } from './pages/patient/PatientProfile';

// Doctor Portal
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { DoctorBookings } from './pages/doctor/DoctorBookings';
import { DoctorSchedule } from './pages/doctor/DoctorSchedule';
import { DoctorPatients } from './pages/doctor/DoctorPatients';

// Hospital Portal
import { HospitalDashboard } from './pages/hospital/HospitalDashboard';
import { HospitalDoctors } from './pages/hospital/HospitalDoctors';
import { HospitalDepartments } from './pages/hospital/HospitalDepartments';
import { HospitalSettings } from './pages/hospital/HospitalSettings';

// Admin Portal
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminDoctors } from './pages/admin/AdminDoctors';
import { AdminHospitalsVerification } from './pages/admin/AdminHospitalsVerification';
import { AdminDoctorsManage } from './pages/admin/AdminDoctorsManage';
import { AdminHospitalsManage } from './pages/admin/AdminHospitalsManage';
import { AdminLabsManage } from './pages/admin/AdminLabsManage';
import { AdminLabBookings } from './pages/admin/AdminLabBookings';
import { AdminPatients } from './pages/admin/AdminPatients';
import { AdminProviders } from './pages/admin/AdminProviders';
import { AdminBookings } from './pages/admin/AdminBookings';
import { AdminRequests } from './pages/admin/AdminRequests';
import { AdminReports } from './pages/admin/AdminReports';
import { AdminPhotoManage } from './pages/admin/AdminPhotoManage';

// Public Layout Wrapper with Header and Footer
const PublicLayout: React.FC = () => {
  const { user } = useAuth();
  const { isArabic } = useTranslation();
  const isNonPatientStaff = user && user.role !== 'patient';

  const getDashboardPath = (role: string) => {
    if (role === 'doctor') return '/doctor/dashboard';
    if (role === 'hospital') return '/hospital/dashboard';
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'subadmin') return '/subadmin/bookings';
    return '/';
  };

  const getRoleName = (role: string) => {
    if (role === 'doctor') return isArabic ? 'الطبيب' : 'Doctor';
    if (role === 'hospital') return isArabic ? 'المستشفى' : 'Hospital';
    if (role === 'admin') return isArabic ? 'الإدارة' : 'Admin';
    if (role === 'subadmin') return isArabic ? 'مشرف العمليات' : 'Operations Sub-Admin';
    return role;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F9] text-slate-900 selection:bg-teal-100 selection:text-slate-800 font-sans overflow-x-clip w-full max-w-full">
      {/* If an admin, hospital, or doctor visits the public site, show site in guest view mode with a return bar */}
      {isNonPatientStaff && (
        <div className="bg-[#050D11] text-slate-300 text-xs px-4 py-2 flex items-center justify-between border-b border-teal-500/20 z-50">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            <span className="font-medium">
              {isArabic
                ? `تصفح الموقع العام كزائر (${getRoleName(user.role)}) · الحجز متاح للمرضى فقط`
                : `Browsing public website as Guest (${getRoleName(user.role)}) · Viewing mode (bookings reserved for patients)`}
            </span>
          </div>
          <Link
            to={getDashboardPath(user.role)}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold text-[11px] transition-colors shadow-xs shadow-teal-500/20"
          >
            <span>{isArabic ? 'العودة إلى لوحة التحكم' : `Back to ${getRoleName(user.role)} Portal`}</span>
          </Link>
        </div>
      )}
      <Header />
      <main className="flex-1 overflow-x-clip w-full max-w-full">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <LocationProvider>
              <BrowserRouter>
              <ScrollToTop />
              <Routes>
                {/* PUBLIC & MARKETING ROUTES */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/doctors" element={<DoctorList />} />
                  <Route path="/doctors/:id" element={<DoctorDetails />} />
                  <Route path="/hospitals" element={<HospitalList />} />
                  <Route path="/hospitals/:id" element={<HospitalDetails />} />
                  <Route path="/clinics" element={<ClinicList />} />
                  <Route path="/clinics/:id" element={<ClinicDetails />} />
                  <Route path="/labs" element={<LabList />} />
                  <Route path="/specialties" element={<SpecialtiesPage />} />
                  <Route path="/conditions" element={<ConditionsPage />} />
                  <Route path="/diseases" element={<Navigate to="/conditions" replace />} />
                  <Route path="/waitlist" element={<Navigate to="/" replace />} />
                  <Route path="/join" element={<JoinProviderPage />} />
                  <Route path="/become-a-partner" element={<JoinProviderPage />} />
                  <Route path="/provider-register" element={<JoinProviderPage />} />

                  {/* Informational & Legal */}
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/partners" element={<PartnersPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/help" element={<HelpPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/accessibility" element={<AccessibilityPage />} />
                  <Route path="/careers" element={<CareersPage />} />
                  <Route path="/refer" element={<ReferPage />} />

                  {/* Booking Flow */}
                  <Route path="/book" element={<BookingPage />} />
                  <Route path="/book/doctor/:doctorId" element={<BookingPage />} />

                  {/* Dedicated My Bookings Page (Single booking page outside dashboard tabs) */}
                  <Route
                    path="/my-bookings"
                    element={
                      <ProtectedRoute allowedRoles={['patient']}>
                        <PatientBookings />
                      </ProtectedRoute>
                    }
                  />

                  {/* Auth Routes - With Header Navbar & Footer */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/patient/login" element={<LoginPage forcedRole="patient" />} />
                  <Route path="/doctor/login" element={<LoginPage forcedRole="doctor" />} />
                  <Route path="/hospital/login" element={<LoginPage forcedRole="hospital" />} />
                  <Route path="/admin/login" element={<LoginPage forcedRole="admin" />} />
                  <Route path="/provider-setup" element={<ProviderSetupPage />} />
                </Route>


                {/* PATIENT PORTAL */}
                <Route
                  path="/patient"
                  element={
                    <ProtectedRoute allowedRoles={['patient']}>
                      <PatientLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/patient/dashboard" replace />} />
                  <Route path="dashboard" element={<PatientDashboard />} />
                  <Route path="profile" element={<PatientProfile />} />
                  <Route path="bookings" element={<PatientBookings />} />
                </Route>

                {/* DOCTOR PORTAL */}
                <Route
                  path="/doctor"
                  element={
                    <ProtectedRoute allowedRoles={['doctor']}>
                      <DashboardLayout portalType="doctor" />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/doctor/dashboard" replace />} />
                  <Route path="dashboard" element={<DoctorDashboard />} />
                  <Route path="bookings" element={<DoctorBookings />} />
                  <Route path="schedule" element={<DoctorSchedule />} />
                  <Route path="patients" element={<DoctorPatients />} />
                </Route>

                {/* HOSPITAL / CLINIC PORTAL */}
                <Route
                  path="/hospital"
                  element={
                    <ProtectedRoute allowedRoles={['hospital']}>
                      <DashboardLayout portalType="hospital" />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/hospital/dashboard" replace />} />
                  <Route path="dashboard" element={<HospitalDashboard />} />
                  <Route path="doctors" element={<HospitalDoctors />} />
                  <Route path="departments" element={<HospitalDepartments />} />
                  <Route path="settings" element={<HospitalSettings />} />
                </Route>

                {/* ADMIN PORTAL */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <DashboardLayout portalType="admin" />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="doctors" element={<AdminDoctors />} />
                  <Route path="doctors-manage" element={<AdminDoctorsManage />} />
                  <Route path="hospitals" element={<AdminHospitalsManage />} />
                  <Route path="labs" element={<AdminLabsManage />} />
                  <Route path="lab-bookings" element={<AdminLabBookings />} />
                  <Route path="patients" element={<AdminPatients />} />
                  <Route path="providers" element={<AdminProviders />} />
                  <Route path="pending" element={<AdminBookings isPendingOnly={true} />} />
                  <Route path="bookings" element={<AdminBookings />} />
                  <Route path="lab-bookings" element={<AdminLabBookings />} />
                  <Route path="requests" element={<AdminRequests />} />
                  <Route path="reports" element={<AdminReports />} />
                  <Route path="photos" element={<AdminPhotoManage />} />
                  <Route path="photo-manage" element={<Navigate to="/admin/photos" replace />} />
                </Route>

                {/* SUBADMIN OPERATIONS PORTAL */}
                <Route
                  path="/subadmin"
                  element={
                    <ProtectedRoute allowedRoles={['subadmin', 'admin']}>
                      <DashboardLayout portalType="subadmin" />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/subadmin/bookings" replace />} />
                  <Route path="pending" element={<AdminBookings isPendingOnly={true} />} />
                  <Route path="bookings" element={<AdminBookings />} />
                  <Route path="lab-bookings" element={<AdminLabBookings />} />
                  <Route path="doctors" element={<AdminDoctors />} />
                  <Route path="providers" element={<AdminHospitalsVerification />} />
                  <Route path="hospitals" element={<AdminHospitalsVerification />} />
                  <Route path="reports" element={<AdminReports />} />
                  <Route path="photos" element={<AdminPhotoManage />} />
                  <Route path="photo-manage" element={<Navigate to="/subadmin/photos" replace />} />
                  <Route path="dashboard" element={<Navigate to="/subadmin/bookings" replace />} />
                </Route>

                {/* Fallback 404 Page */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
            </LocationProvider>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
