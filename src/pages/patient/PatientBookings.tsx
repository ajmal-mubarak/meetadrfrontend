import { formatDoctorName } from '../../utils/doctorUtils';
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Calendar,
  Clock,
  MapPin,
  Search,
  Plus,
  Star,
  RefreshCw,
  CheckCircle2,
  X,
  FileText,
  ExternalLink,
  Building2,
  AlertCircle,
  CalendarCheck2,
  CalendarX2,
  Filter,
  FlaskConical,
  Home,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from '../../i18n';
import { realBookingService } from '../../services/realBookingService';
import { realLabService, LabBookingItem } from '../../services/realLabService';
import { Appointment } from '../../types';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CancelModal } from '../../components/common/CancelModal';
import { AppointmentReviewModal } from '../../components/common/AppointmentReviewModal';
import { getAppointmentTimestamp, formatCountdown, formatDateDDMMYYYY } from '../../utils/appointmentUtils';

// ─── Main PatientBookings Component ─────────────────────────────────────────
export const PatientBookings: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { t, translateSpecialty, isRTL, isArabic } = useTranslation();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [labBookings, setLabBookings] = useState<LabBookingItem[]>([]);
  const [bookingCategory, setBookingCategory] = useState<'doctors' | 'labs'>('doctors');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [search, setSearch] = useState<string>('');
  const [now, setNow] = useState<number>(Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingAppt, setCancellingAppt] = useState<Appointment | null>(null);
  const [reviewModalState, setReviewModalState] = useState<{
    appointment: Appointment;
    initialTarget: 'doctor' | 'facility';
  } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [data, labData] = await Promise.all([
        realBookingService.getMyAppointments(),
        realLabService.getMyLabBookings().catch(() => [] as LabBookingItem[]),
      ]);
      setAppointments(data);
      setLabBookings(labData);
    } catch (err: any) {
      // If user is not authenticated or backend returns error, show empty list gracefully
      console.error('Failed to load appointments:', err);
      setAppointments([]);
      setLabBookings([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [user]);

  // Real-time ticker for countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCancelConfirm = async (reason: string) => {
    if (!cancellingAppt) return;
    try {
      await realBookingService.cancelAppointment(cancellingAppt.id, reason);
      showToast(isArabic ? 'تم إلغاء الموعد بنجاح.' : 'Appointment successfully cancelled.', 'info');
      setCancellingAppt(null);
      loadData();
    } catch (err: any) {
      showToast(err.message || (isArabic ? 'فشل إلغاء الموعد' : 'Failed to cancel appointment'), 'error');
    }
  };

  const handleOpenReview = (appt: Appointment, target: 'doctor' | 'facility' = 'doctor') => {
    setReviewModalState({ appointment: appt, initialTarget: target });
  };

  const handleReviewSubmit = async (target: 'doctor' | 'facility', rating: number, comment: string) => {
    if (!reviewModalState) return;
    const { appointment } = reviewModalState;
    try {
      if (target === 'doctor') {
        await realBookingService.submitDoctorReview(appointment.id, rating, comment);
        showToast(
          isArabic
            ? `تم إرسال تقييم الطبيب (${rating}★) للدكتور ${appointment.doctorName}. شكراً لك!`
            : `${rating}★ doctor review submitted for ${appointment.doctorName}. Thank you!`,
          'success'
        );
      } else {
        await realBookingService.submitFacilityReview(appointment.id, rating, comment);
        const facility = appointment.facilityName || appointment.hospitalName || 'the facility';
        showToast(
          isArabic
            ? `تم إرسال تقييم المنشأة (${rating}★). شكراً لك!`
            : `${rating}★ facility review submitted for ${facility}. Thank you!`,
          'success'
        );
      }
      setReviewModalState(null);
      // Refresh to pick up updated reviews from backend
      loadData();
    } catch (err: any) {
      showToast(err.message || 'Failed to submit review. Please try again.', 'error');
    }
  };

  // Counts
  const counts = useMemo(() => {
    return {
      all: appointments.length,
      pending: appointments.filter((a) => a.status === 'pending').length,
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled').length,
    };
  }, [appointments]);

  const filtered = useMemo(() => {
    return appointments
      .filter((a) => {
        if (filterStatus !== 'all' && a.status !== filterStatus) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            a.doctorName.toLowerCase().includes(q) ||
            a.specialty.toLowerCase().includes(q) ||
            a.facilityName.toLowerCase().includes(q) ||
            a.id.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const aIsConfirmed = a.status === 'confirmed';
        const bIsConfirmed = b.status === 'confirmed';
        if (aIsConfirmed && bIsConfirmed) {
          return getAppointmentTimestamp(a) - getAppointmentTimestamp(b);
        }
        if (aIsConfirmed) return -1;
        if (bIsConfirmed) return 1;
        return getAppointmentTimestamp(b) - getAppointmentTimestamp(a);
      });
  }, [appointments, filterStatus, search]);

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ── 0. PAGE TITLE & CALL TO ACTION ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E2EBF0]">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <Calendar className="w-6 h-6 text-[#2DA7B5]" />
              <span>{isArabic ? 'حجوزاتي الطبية' : 'My Bookings'}</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {isArabic
                ? 'إدارة ومتابعة مواعيد استشاراتك الطبية وحالتها المباشرة'
                : 'Track, manage, and view your upcoming and past consultation bookings'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
            <Link
              to="/labs"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#E8F6F8] text-[#0E7490] border border-[#CDEBF0] rounded-xl text-xs font-bold transition-all shadow-2xs active:scale-95"
            >
              <FlaskConical className="w-4 h-4" />
              <span>{isArabic ? 'حجز فحص مخبري' : 'Book Lab Test'}</span>
            </Link>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2DA7B5] hover:bg-[#23929F] text-white rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{isArabic ? 'حجز استشارة جديدة' : 'Book New Consultation'}</span>
            </Link>
          </div>
        </div>

        {/* Category Switcher: Doctor Consultations vs Lab Test Bookings */}
        <div className="inline-flex rounded-2xl bg-white border border-[#E2EBF0] p-1.5 gap-1.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setBookingCategory('doctors')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              bookingCategory === 'doctors'
                ? 'bg-[#2DA7B5] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{isArabic ? 'استشارات الأطباء' : 'Doctor Consultations'}</span>
            <span className="text-[10px] opacity-80">({appointments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setBookingCategory('labs')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              bookingCategory === 'labs'
                ? 'bg-[#2DA7B5] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>{isArabic ? 'فحوصات المختبر' : 'Lab Test Bookings'}</span>
            <span className="text-[10px] opacity-80">({labBookings.length})</span>
          </button>
        </div>

        {bookingCategory === 'labs' ? (
          <div className="space-y-4">
            {isLoading ? (
              <div className="bg-white rounded-3xl border border-[#E2EBF0] p-16 text-center shadow-xs">
                <div className="w-10 h-10 border-3 border-[#2DA7B5] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-xs font-bold text-slate-500">Loading lab bookings...</p>
              </div>
            ) : labBookings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#E2EBF0] p-12 text-center shadow-xs space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#E8F6F8] text-[#0E7490] flex items-center justify-center mx-auto border border-[#CDEBF0]">
                  <FlaskConical className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {isArabic ? 'لا توجد حجوزات مختبر بعد' : 'No Lab Bookings Yet'}
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {isArabic
                    ? 'تصفح المختبرات المعتمدة واحجز فحوصات الدم والأشعة والباقات الصحية بسهولة.'
                    : 'Browse accredited labs to book blood tests, screenings, or health packages.'}
                </p>
                <Link
                  to="/labs"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2DA7B5] hover:bg-[#23929F] text-white rounded-xl text-xs font-bold shadow-xs"
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>{isArabic ? 'استعرض المختبرات' : 'Browse Labs & Tests'}</span>
                </Link>
              </div>
            ) : (
              labBookings.map((lb) => {
                const countdown =
                  lb.status === 'pending' || lb.status === 'confirmed'
                    ? formatCountdown({ date: lb.date, timeSlot: lb.time_slot } as any, now, isArabic)
                    : '';
                return (
                  <div
                    key={lb.id}
                    className="bg-white rounded-3xl border border-[#E2EBF0] p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-slate-900">{lb.lab_name}</span>
                        <StatusBadge status={lb.status} />
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E8F6F8] text-[#0E7490] border border-[#CDEBF0]">
                          {lb.collection_type === 'home_collection' ? (
                            <Home className="w-3 h-3" />
                          ) : (
                            <Building2 className="w-3 h-3" />
                          )}
                          <span>
                            {lb.collection_type === 'home_collection'
                              ? (isArabic ? 'سحب منزلي' : 'Home Collection')
                              : (isArabic ? 'زيارة المختبر' : 'Lab Visit')}
                          </span>
                        </span>
                        {countdown && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" />
                            {countdown}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        {lb.lab_location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#2DA7B5]" />
                            {lb.lab_location}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatDateDDMMYYYY(lb.date)} • {lb.time_slot}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(lb.selected_tests || []).map((tName) => (
                          <span
                            key={tName}
                            className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-50 text-slate-700 border border-slate-200"
                          >
                            {tName}
                          </span>
                        ))}
                      </div>
                    </div>

                    {(lb.status === 'pending' || lb.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await realLabService.cancelMyLabBooking(lb.id, 'Cancelled by patient');
                            showToast(isArabic ? 'تم إلغاء حجز المختبر.' : 'Lab booking cancelled.', 'info');
                            loadData();
                          } catch (err: any) {
                            showToast(err?.message || 'Could not cancel lab booking.', 'error');
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold shrink-0 self-start md:self-auto cursor-pointer"
                      >
                        {isArabic ? 'إلغاء الحجز' : 'Cancel Booking'}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
        <>

        {/* ── 1. METRICS OVERVIEW ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`p-4 rounded-2xl border transition-all text-left rtl:text-right cursor-pointer ${
            filterStatus === 'all'
              ? 'bg-white border-[#2DA7B5] ring-2 ring-[#2DA7B5]/20 shadow-xs'
              : 'bg-white border-[#E2EBF0] hover:border-[#2DA7B5]'
          }`}
        >
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{t('patientBookings.totalBookings')}</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{counts.all}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('confirmed')}
          className={`p-4 rounded-2xl border transition-all text-left rtl:text-right cursor-pointer ${
            filterStatus === 'confirmed'
              ? 'bg-white border-[#2DA7B5] ring-2 ring-[#2DA7B5]/20 shadow-xs'
              : 'bg-white border-[#E2EBF0] hover:border-[#2DA7B5]'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">{t('patientBookings.upcomingVisits')}</p>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-1">{counts.confirmed}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('completed')}
          className={`p-4 rounded-2xl border transition-all text-left rtl:text-right cursor-pointer ${
            filterStatus === 'completed'
              ? 'bg-white border-[#2DA7B5] ring-2 ring-[#2DA7B5]/20 shadow-xs'
              : 'bg-white border-[#E2EBF0] hover:border-[#2DA7B5]'
          }`}
        >
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('patientBookings.completed')}</p>
          <p className="text-2xl font-black text-slate-700 mt-1">{counts.completed}</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('cancelled')}
          className={`p-4 rounded-2xl border transition-all text-left rtl:text-right cursor-pointer ${
            filterStatus === 'cancelled'
              ? 'bg-white border-[#2DA7B5] ring-2 ring-[#2DA7B5]/20 shadow-xs'
              : 'bg-white border-[#E2EBF0] hover:border-[#2DA7B5]'
          }`}
        >
          <p className="text-[11px] font-bold text-rose-500 uppercase tracking-wider">{t('patientBookings.cancelled')}</p>
          <p className="text-2xl font-black text-rose-600 mt-1">{counts.cancelled}</p>
        </button>
      </div>

      {/* ── 3. FILTER TABS & SEARCH BAR ── */}
      <div className="bg-white rounded-2xl border border-[#E2EBF0] p-4 shadow-xs flex flex-col sm:flex-row gap-3.5 items-center justify-between">
        {/* Status Filter Tabs */}
        <div className="flex rounded-xl bg-[#F8FAFC] border border-[#E2EBF0] p-1 w-full sm:w-auto text-xs font-semibold gap-1">
          {([
            { id: 'all', label: t('patientBookings.allTab'), count: counts.all },
            { id: 'pending', label: isArabic ? 'قيد الانتظار' : 'Pending', count: counts.pending },
            { id: 'confirmed', label: t('patientBookings.confirmedTab'), count: counts.confirmed },
            { id: 'completed', label: t('patientBookings.completedTab'), count: counts.completed },
            { id: 'cancelled', label: t('patientBookings.cancelledTab'), count: counts.cancelled },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer text-xs ${
                filterStatus === tab.id
                  ? 'bg-[#2DA7B5] text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label} <span className="opacity-70 text-[10px]">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('patientBookings.searchPlaceholder')}
            className="w-full pl-9 rtl:pl-3.5 rtl:pr-9 pr-3.5 py-2.5 text-xs bg-[#F8FAFC] border border-[#E2EBF0] rounded-xl focus:bg-white focus:border-[#2DA7B5] focus:ring-1 focus:ring-[#2DA7B5] focus:outline-none transition-all font-medium"
          />
        </div>
      </div>

      {/* ── 4. APPOINTMENTS LIST ── */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-[#E2EBF0] p-16 text-center shadow-xs">
          <div className="w-10 h-10 border-3 border-[#2DA7B5] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">{t('patientBookings.loading')}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2EBF0] p-12 text-center shadow-xs space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#F8FAFC] text-slate-400 flex items-center justify-center mx-auto border border-[#E2EBF0]">
            <Calendar className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{t('patientBookings.noBookings')}</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search.trim()
              ? t('patientBookings.noBookingsMatch', { query: search })
              : t('patientBookings.noCategoryBookings')}
          </p>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2DA7B5] hover:bg-[#23929F] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{t('patientPortal.findDoctorBtn')}</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((appt) => {
            const isDoctorReviewed = Boolean(
              appt.isDoctorReviewed ||
              (appt.doctorReview && appt.doctorReview.rating) ||
              (appt.review && appt.review.rating)
            );
            const isFacilityReviewed = Boolean(
              appt.isFacilityReviewed ||
              (appt.facilityReview && appt.facilityReview.rating)
            );
            const isPending = appt.status?.toLowerCase() === 'pending';
            const isConfirmed = appt.status?.toLowerCase() === 'confirmed';
            const isCancelled = appt.status?.toLowerCase() === 'cancelled';
            const isCompleted = appt.status?.toLowerCase() === 'completed';

            return (
              <div
                key={appt.id}
                className="bg-white rounded-3xl border border-[#E2EBF0] hover:border-[#2DA7B5] p-5 sm:p-6 shadow-xs hover:shadow-sm transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  {/* Left Column: Date ticket stub + Doctor info */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 flex-1">
                    {/* Ticket Date Badge */}
                    <div className="flex sm:flex-col items-center justify-center bg-[#F8FAFC] border border-[#E2EBF0] rounded-2xl px-4 py-3 sm:w-36 text-center shrink-0">
                      <Calendar className="w-4 h-4 text-[#2DA7B5] mb-1 hidden sm:block mx-auto" />
                      <span className="text-sm font-black text-slate-900 tracking-tight whitespace-nowrap">
                        {formatDateDDMMYYYY(appt.date)}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#0E7490] sm:mt-1 ml-2 sm:ml-0 rtl:mr-2 rtl:ml-0 bg-[#E8F6F8] px-2 py-0.5 rounded-md whitespace-nowrap border border-[#CDEBF0]">
                        {appt.timeSlot} <span className="text-[10px] font-normal opacity-75">UAE</span>
                      </span>
                    </div>

                    {/* Doctor Details */}
                    <div className="flex items-start gap-3.5">
                      <img
                        src={appt.doctorPhoto || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150'}
                        alt={appt.doctorName}
                        className="w-14 h-14 rounded-2xl object-cover border border-[#E2EBF0] shrink-0 shadow-xs"
                        referrerPolicy="no-referrer"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-mono font-bold text-slate-500 bg-[#F8FAFC] border border-[#E2EBF0] px-2 py-0.5 rounded-md">
                            #{appt.id ? (appt.id.startsWith('MD') ? appt.id : `MD${appt.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`) : 'MD000000'}
                          </span>
                          <StatusBadge status={appt.status} />
                          {isPending && (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full animate-pulse">
                              {isArabic ? 'بانتظار تأكيد المستشفى' : 'Awaiting Hospital Confirmation'}
                            </span>
                          )}
                          {isConfirmed && (
                            <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{formatCountdown(appt, now, isArabic)}</span>
                            </span>
                          )}
                          {isConfirmed && (
                            <span className="text-[10px] font-bold text-[#0E7490] bg-[#E8F6F8] border border-[#CDEBF0] px-2 py-0.5 rounded-full">
                              {t('patientPortal.inPersonVisit')}
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-black text-slate-900 leading-snug">
                          {appt.doctorName}
                        </h3>

                        <p className="text-xs font-bold text-[#0E7490]">
                          {translateSpecialty(appt.specialty)}
                        </p>

                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{appt.facilityName || appt.hospitalName || 'American Hospital Dubai'}</span>
                        </p>

                        {/* Billing / Insurance Snapshot */}
                        <div className="flex items-center gap-1.5 pt-1 text-xs">
                          {appt.billingType === 'insurance' && appt.insuranceProvider ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>{appt.insuranceProvider} {appt.insuranceNumber ? `#${appt.insuranceNumber}` : ''} • {appt.insuranceNetworkStatus === 'in_network' ? (isArabic ? 'معتمد' : 'In-Network') : (isArabic ? 'خارج الشبكة' : 'Out-of-Network')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              <Building2 className="w-3 h-3 text-slate-500 shrink-0" />
                              <span>{isArabic ? 'الدفع في الاستقبال' : 'Pay at Hospital Reception'}</span>
                            </span>
                          )}
                        </div>

                        {isCancelled && appt.cancelReason && (
                          <div className="flex items-center gap-1.5 text-xs text-rose-600 bg-rose-50 border border-rose-200/60 px-3 py-1 rounded-xl mt-1.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{t('patientPortal.cancelledReason', { reason: appt.cancelReason })}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Actions */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                    {/* Google Maps Directions */}
                    <a
                      href={`https://maps.google.com/maps?q=${encodeURIComponent(appt.facilityName || 'American Hospital Dubai')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl border border-[#E2EBF0] text-xs font-bold text-slate-700 hover:bg-[#F8FAFC] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>{t('patientPortal.directions')}</span>
                    </a>

                    {/* Prescription download — ONLY for completed visits */}
                    {isCompleted && (
                      <button
                        type="button"
                        onClick={() => showToast(isArabic ? 'الوصفة الطبية جاهزة للاستلام من صيدلية المركز الطبي.' : 'Prescription is ready for pickup at clinic pharmacy.', 'info')}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2EBF0] bg-[#F8FAFC] text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>{t('patientPortal.prescription')}</span>
                      </button>
                    )}

                    {/* Rate Doctor & Rate Facility — ONLY for completed visits */}
                    {isCompleted && (
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* 1. Doctor Review */}
                        {!isDoctorReviewed ? (
                          <button
                            type="button"
                            onClick={() => handleOpenReview(appt, 'doctor')}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
                          >
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{t('patientPortal.rateDoctor')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenReview(appt, 'doctor')}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 shadow-2xs hover:bg-emerald-100/70 transition-colors cursor-pointer"
                            title="Click to view doctor review"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{t('patientPortal.doctorReviewedBadge')}</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold ml-0.5">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>{appt.doctorReview?.rating || appt.review?.rating || 5}</span>
                            </span>
                          </button>
                        )}

                        {/* 2. Facility Review */}
                        {!isFacilityReviewed ? (
                          <button
                            type="button"
                            onClick={() => handleOpenReview(appt, 'facility')}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-xs font-bold text-[#0E7490] hover:bg-cyan-100 transition-colors cursor-pointer"
                          >
                            <Building2 className="w-3.5 h-3.5 text-[#0E7490]" />
                            <span>{t('patientPortal.rateHospital')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenReview(appt, 'facility')}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 shadow-2xs hover:bg-emerald-100/70 transition-colors cursor-pointer"
                            title="Click to view hospital review"
                          >
                            <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{t('patientPortal.facilityReviewedBadge')}</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold ml-0.5">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>{appt.facilityReview?.rating || 5}</span>
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Rebook on Cancelled */}
                    {isCancelled && (
                      <Link
                        to={`/book/doctor/${appt.doctorId}`}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2DA7B5] hover:bg-[#23929F] text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{t('patientPortal.rebook')}</span>
                      </Link>
                    )}

                    {/* Reschedule */}
                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => navigate(`/book/doctor/${appt.doctorId}?reschedule=${appt.id}`)}
                        className="px-3.5 py-2 rounded-xl border border-[#E2EBF0] text-xs font-bold text-slate-700 hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        {t('patientPortal.reschedule')}
                      </button>
                    )}


                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </>
      )}

      {/* ── 5. MODALS ── */}
      {cancellingAppt && (
        <CancelModal
          appointment={cancellingAppt}
          onClose={() => setCancellingAppt(null)}
          onConfirm={handleCancelConfirm}
        />
      )}

      {reviewModalState && (
        <AppointmentReviewModal
          appointment={reviewModalState.appointment}
          initialTarget={reviewModalState.initialTarget}
          onClose={() => setReviewModalState(null)}
          onSubmit={handleReviewSubmit}
        />
      )}
      </div>
    </div>
  );
};
