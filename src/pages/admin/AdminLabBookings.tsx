import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FlaskConical,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Home,
  Building2,
  Eye,
  X,
  RefreshCw,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  realLabService,
  DiagnosticLab,
  LabBookingItem,
} from '../../services/realLabService';
import { useToast } from '../../context/ToastContext';
import { Pagination } from '../../components/common/Pagination';
import { SUPPORTING_LAB_TESTS } from '../../data/supportingKeys';
import { formatCountdown, formatDateDDMMYYYY } from '../../utils/appointmentUtils';

interface AdminLabBookingsProps {
  isPendingOnly?: boolean;
}

export const AdminLabBookings: React.FC<AdminLabBookingsProps> = ({ isPendingOnly = false }) => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [bookings, setBookings] = useState<LabBookingItem[]>([]);
  const [labs, setLabs] = useState<DiagnosticLab[]>([]);
  const [counts, setCounts] = useState({
    total_count: 0,
    pending_count: 0,
    confirmed_count: 0,
    completed_count: 0,
    cancelled_count: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(
    isPendingOnly ? 'pending' : searchParams.get('status') || 'all'
  );
  const [labFilter, setLabFilter] = useState<string>(searchParams.get('lab_id') || 'all');
  const [testFilter, setTestFilter] = useState<string>('all');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  // Modals & Action loading
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [viewBooking, setViewBooking] = useState<LabBookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<LabBookingItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Tick live countdown every second
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [bookingsRes, labsRes] = await Promise.all([
        realLabService.getAdminLabBookings(),
        realLabService.getAdminLabs().catch(() => ({ results: [] as DiagnosticLab[] })),
      ]);
      setBookings(bookingsRes.results || []);
      setCounts({
        total_count: bookingsRes.total_count ?? (bookingsRes.results || []).length,
        pending_count: bookingsRes.pending_count ?? 0,
        confirmed_count: bookingsRes.confirmed_count ?? 0,
        completed_count: bookingsRes.completed_count ?? 0,
        cancelled_count: bookingsRes.cancelled_count ?? 0,
      });
      setLabs(labsRes.results || []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load lab bookings.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const allTestsList = useMemo(() => {
    const set = new Set<string>(SUPPORTING_LAB_TESTS);
    bookings.forEach((b) => (b.selected_tests || []).forEach((t) => set.add(t)));
    return Array.from(set);
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (labFilter !== 'all' && b.lab_id !== labFilter) return false;
      if (collectionFilter !== 'all' && b.collection_type !== collectionFilter) return false;
      if (testFilter !== 'all' && !(b.selected_tests || []).some((t) => t.toLowerCase() === testFilter.toLowerCase())) {
        return false;
      }
      if (dateFrom && b.date < dateFrom) return false;
      if (dateTo && b.date > dateTo) return false;
      if (!q) return true;
      return (
        b.patient_name.toLowerCase().includes(q) ||
        (b.patient_phone || '').toLowerCase().includes(q) ||
        (b.patient_email || '').toLowerCase().includes(q) ||
        b.lab_name.toLowerCase().includes(q) ||
        (b.lab_location || '').toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        (b.selected_tests || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [bookings, searchQuery, statusFilter, labFilter, testFilter, collectionFilter, dateFrom, dateTo]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, labFilter, testFilter, collectionFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
  const pagedBookings = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredBookings.slice(start, start + PAGE_SIZE);
  }, [filteredBookings, currentPage]);

  const handleStatusChange = async (
    booking: LabBookingItem,
    nextStatus: 'confirmed' | 'completed' | 'cancelled',
    reason?: string
  ) => {
    setUpdatingId(booking.id);
    try {
      const res = await realLabService.updateLabBookingStatus(booking.id, nextStatus, reason);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? res.booking : b)));
      setCounts({
        total_count: res.total_count,
        pending_count: res.pending_count,
        confirmed_count: res.confirmed_count,
        completed_count: res.completed_count,
        cancelled_count: res.cancelled_count,
      });
      showToast(`Lab booking marked as ${nextStatus}.`, nextStatus === 'cancelled' ? 'info' : 'success');
      if (viewBooking?.id === booking.id) {
        setViewBooking(res.booking);
      }
    } catch (err: any) {
      showToast(err?.data?.message || err?.message || 'Failed to update status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setLabFilter('all');
    setTestFilter('all');
    setCollectionFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'confirmed':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-[#E2EBF0] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F6F8] border border-[#CDEBF0] flex items-center justify-center shrink-0">
            <FlaskConical className="w-6 h-6 text-[#0E7490]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">Lab Bookings Registry</h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                  counts.pending_count > 0
                    ? 'bg-amber-50 text-amber-700 border-amber-300'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {counts.pending_count} Pending
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Review all lab test requests, live countdown timers, confirm visits, and filter across all labs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl bg-[#2DA7B5] hover:bg-[#23929F] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Status Filter Summary Cards (Live Pending Countdown) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { key: 'all', label: 'All Bookings', count: counts.total_count, color: 'text-slate-900 border-[#E2EBF0]' },
          { key: 'pending', label: 'Pending', count: counts.pending_count, color: 'text-amber-600 border-amber-200' },
          { key: 'confirmed', label: 'Confirmed', count: counts.confirmed_count, color: 'text-sky-600 border-sky-200' },
          { key: 'completed', label: 'Completed', count: counts.completed_count, color: 'text-emerald-600 border-emerald-200' },
          { key: 'cancelled', label: 'Cancelled', count: counts.cancelled_count, color: 'text-rose-600 border-rose-200' },
        ].map((card) => {
          const active = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatusFilter(card.key)}
              className={`text-left p-4 rounded-2xl bg-white border transition-all cursor-pointer shadow-2xs ${
                active ? 'ring-2 ring-[#2DA7B5] border-[#2DA7B5]' : card.color
              }`}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                {card.label}
              </span>
              <span className={`text-2xl font-black mt-1 block ${card.color.split(' ')[0]}`}>
                {card.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Full Filter Controls */}
      <div className="bg-white rounded-2xl border border-[#E2EBF0] p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search patient, phone, lab, test, ID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
          />
        </div>

        <select
          value={labFilter}
          onChange={(e) => setLabFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
        >
          <option value="all">Lab: All Labs</option>
          {labs.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>

        <select
          value={testFilter}
          onChange={(e) => setTestFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
        >
          <option value="all">Test: All Categories</option>
          {allTestsList.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <select
          value={collectionFilter}
          onChange={(e) => setCollectionFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
        >
          <option value="all">Collection: All Types</option>
          <option value="walk_in">Lab Visit (Walk-In)</option>
          <option value="home_collection">Home Sample Collection</option>
        </select>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="Date From"
            className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            title="Date To"
            className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
          />
        </div>
      </div>

      {/* Bookings List */}
      <div className="bg-white rounded-3xl border border-[#E2EBF0] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#2DA7B5] mx-auto mb-3" />
            <p className="text-xs font-semibold text-slate-500">Loading lab bookings...</p>
          </div>
        ) : pagedBookings.length === 0 ? (
          <div className="py-16 text-center px-4">
            <FlaskConical className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-700">No lab bookings match your filters</p>
            <p className="text-xs text-slate-500 mt-1">Try resetting filters or wait for new patient lab bookings.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pagedBookings.map((b) => {
              const countdown =
                b.status === 'pending' || b.status === 'confirmed'
                  ? formatCountdown({ date: b.date, timeSlot: b.time_slot } as any, now, false)
                  : '';
              const isBusy = updatingId === b.id;

              return (
                <div
                  key={b.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-slate-900">{b.patient_name}</span>
                      {b.dependent_name && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Dependent
                        </span>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${getStatusBadge(b.status)}`}>
                        {b.status}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          b.collection_type === 'home_collection'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {b.collection_type === 'home_collection' ? (
                          <Home className="w-3 h-3" />
                        ) : (
                          <Building2 className="w-3 h-3" />
                        )}
                        <span>{b.collection_type === 'home_collection' ? 'Home Collection' : 'Lab Visit'}</span>
                      </span>
                      {countdown && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          {countdown}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-bold text-[#0E7490]">
                        <FlaskConical className="w-3.5 h-3.5" />
                        {b.lab_name}
                      </span>
                      {b.lab_location && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <MapPin className="w-3.5 h-3.5" />
                          {b.lab_location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatDateDDMMYYYY(b.date)} • {b.time_slot}
                      </span>
                      {b.patient_phone && (
                        <span className="inline-flex items-center gap-1" dir="ltr">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {b.patient_phone}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(b.selected_tests || []).map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-[#E8F6F8] text-[#0E7490] border border-[#CDEBF0]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewBooking(b)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {b.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(b, 'confirmed')}
                        className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirm</span>
                      </button>
                    )}

                    {(b.status === 'pending' || b.status === 'confirmed') && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(b, 'completed')}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setCancelTarget(b);
                            setCancelReason('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredBookings.length > 0 && (
          <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
            <span className="text-xs font-semibold text-slate-500">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredBookings.length)} of{' '}
              {filteredBookings.length} booking{filteredBookings.length !== 1 ? 's' : ''}
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              scrollToTop={80}
            />
          </div>
        )}
      </div>

      {/* VIEW BOOKING MODAL */}
      {viewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Lab Booking Details</h3>
                <p className="text-[11px] font-mono text-slate-400">ID: {viewBooking.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewBooking(null)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-400 font-bold block">Patient</span>
                  <span className="font-bold text-slate-900">{viewBooking.patient_name}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Status</span>
                  <span className="font-bold capitalize text-slate-900">{viewBooking.status}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Phone</span>
                  <span className="font-semibold text-slate-800" dir="ltr">{viewBooking.patient_phone || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Email</span>
                  <span className="font-semibold text-slate-800 truncate block">{viewBooking.patient_email || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Lab</span>
                  <span className="font-bold text-[#0E7490]">{viewBooking.lab_name}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Date & Slot</span>
                  <span className="font-bold text-slate-900">{formatDateDDMMYYYY(viewBooking.date)} • {viewBooking.time_slot}</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-1.5">Booked Lab Tests</span>
                <div className="flex flex-wrap gap-1.5">
                  {(viewBooking.selected_tests || []).map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-1 rounded-lg bg-[#E8F6F8] text-[#0E7490] border border-[#CDEBF0] font-semibold"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {viewBooking.notes && (
                <div>
                  <span className="font-bold text-slate-700 block mb-1">Patient Notes</span>
                  <p className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">{viewBooking.notes}</p>
                </div>
              )}

              {viewBooking.cancel_reason && (
                <div>
                  <span className="font-bold text-rose-700 block mb-1">Cancellation Reason</span>
                  <p className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">{viewBooking.cancel_reason}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CANCEL REASON MODAL */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <XCircle className="w-6 h-6" />
              <h3 className="text-base font-black text-slate-900">Cancel Lab Booking</h3>
            </div>
            <p className="text-xs text-slate-600">
              Cancel lab booking for <strong>{cancelTarget.patient_name}</strong> at{' '}
              <strong>{cancelTarget.lab_name}</strong>?
            </p>
            <textarea
              rows={3}
              placeholder="Optional reason for cancellation..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={updatingId === cancelTarget.id}
                onClick={async () => {
                  await handleStatusChange(cancelTarget, 'cancelled', cancelReason.trim() || 'Cancelled by administrator');
                  setCancelTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
