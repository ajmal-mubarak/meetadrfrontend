import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FlaskConical,
  Search,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  MapPin,
  Phone,
  Clock,
  X,
  AlertTriangle,
  Filter,
  Calendar,
  Home,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { realLabService, DiagnosticLab } from '../../services/realLabService';
import { useToast } from '../../context/ToastContext';
import { ImageUpload } from '../../components/common/ImageUpload';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { SearchableMultiSelect } from '../../components/common/SearchableMultiSelect';
import { Pagination } from '../../components/common/Pagination';
import {
  SUPPORTING_COUNTRIES,
  SUPPORTING_EMIRATES,
  SUPPORTING_DIAL_CODES,
  SUPPORTING_INSURANCES,
  SUPPORTING_LAB_TESTS,
} from '../../data/supportingKeys';
import {
  sanitizePhoneNumber,
  validatePhoneNumber,
  getPhoneRule,
  splitPhoneNumber,
  sanitizeCoordinate,
  validateCoordinates,
} from '../../utils/phoneValidation';
import { WEEK_DAYS } from '../../constants/schedule';

const DEFAULT_LAB_SLOTS = [
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '14:00 - 15:00',
  '16:00 - 17:00',
  '18:00 - 19:00',
];

const emptyFormState = () => ({
  name: '',
  name_ar: '',
  photo: '',
  logo: '',
  country: 'UAE',
  emirate: 'Dubai',
  area: '',
  address: '',
  latitude: '',
  longitude: '',
  google_maps_url: '',
  phone_dial_code: '+971',
  phone: '',
  operating_hours: '07:00 - 22:00',
  website: '',
  about: '',
  tests: [] as string[],
  insurance_plans: [] as string[],
  home_collection_available: true,
  available_days: [...WEEK_DAYS],
  standard_slots: [...DEFAULT_LAB_SLOTS],
});

export const AdminLabsManage: React.FC = () => {
  const { showToast } = useToast();

  const [labs, setLabs] = useState<DiagnosticLab[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Deactivated'>('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [testFilter, setTestFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 12;

  // Create / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLab, setEditingLab] = useState<DiagnosticLab | null>(null);
  const [formState, setFormState] = useState(emptyFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation Modal
  const [labToDelete, setLabToDelete] = useState<DiagnosticLab | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadLabs = async () => {
    setIsLoading(true);
    try {
      const res = await realLabService.getAdminLabs();
      setLabs(res.results || []);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load labs.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLabs();
  }, []);

  const uniqueLocations = useMemo(() => {
    const locs = Array.from(new Set(labs.map((l) => l.emirate || l.location).filter(Boolean)));
    return locs.sort();
  }, [labs]);

  const uniqueTests = useMemo(() => {
    const set = new Set<string>(SUPPORTING_LAB_TESTS);
    labs.forEach((l) => (l.tests || []).forEach((t) => set.add(t)));
    return Array.from(set);
  }, [labs]);

  const filteredLabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return labs.filter((lab) => {
      if (statusFilter !== 'all' && lab.status !== statusFilter) return false;
      if (
        locationFilter !== 'all' &&
        (lab.emirate || '').toLowerCase() !== locationFilter.toLowerCase() &&
        !(lab.location || '').toLowerCase().includes(locationFilter.toLowerCase())
      ) {
        return false;
      }
      if (testFilter !== 'all' && !(lab.tests || []).some((t) => t.toLowerCase() === testFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        lab.name.toLowerCase().includes(q) ||
        (lab.location || '').toLowerCase().includes(q) ||
        (lab.address || '').toLowerCase().includes(q) ||
        (lab.tests || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [labs, searchQuery, statusFilter, locationFilter, testFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, locationFilter, testFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLabs.length / PAGE_SIZE));
  const pagedLabs = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredLabs.slice(start, start + PAGE_SIZE);
  }, [filteredLabs, currentPage]);

  const stats = useMemo(() => {
    const total = labs.length;
    const active = labs.filter((l) => l.status === 'Active').length;
    const deactivated = labs.filter((l) => l.status === 'Deactivated').length;
    const pendingBookings = labs.reduce((acc, l) => acc + (l.pending_bookings_count || 0), 0);
    return { total, active, deactivated, pendingBookings };
  }, [labs]);

  const openCreateModal = () => {
    setEditingLab(null);
    setFormState(emptyFormState());
    setIsModalOpen(true);
  };

  const openEditModal = (lab: DiagnosticLab) => {
    const parsedPhone = splitPhoneNumber(lab.phone || '', lab.phone_dial_code || '+971');
    setEditingLab(lab);
    setFormState({
      name: lab.name || '',
      name_ar: lab.name_ar || '',
      photo: lab.photo || '',
      logo: lab.logo || '',
      country: lab.country || 'UAE',
      emirate: lab.emirate || lab.location?.split(' - ')[0] || 'Dubai',
      area: lab.area || '',
      address: lab.address || '',
      latitude: lab.latitude !== null && lab.latitude !== undefined ? String(lab.latitude) : '',
      longitude: lab.longitude !== null && lab.longitude !== undefined ? String(lab.longitude) : '',
      google_maps_url: lab.google_maps_url || '',
      phone_dial_code: parsedPhone.dialCode || lab.phone_dial_code || '+971',
      phone: parsedPhone.localNumber || '',
      operating_hours: lab.operating_hours || '07:00 - 22:00',
      website: lab.website || '',
      about: lab.about || '',
      tests: Array.isArray(lab.tests) ? lab.tests : [],
      insurance_plans: lab.insurance_plans
        ? lab.insurance_plans.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      home_collection_available: Boolean(lab.home_collection_available),
      available_days: lab.available_days?.length ? lab.available_days : [...WEEK_DAYS],
      standard_slots: lab.standard_slots?.length ? lab.standard_slots : [...DEFAULT_LAB_SLOTS],
    });
    setIsModalOpen(true);
  };

  const handleSaveLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) {
      showToast('Lab Name is required.', 'error');
      return;
    }
    if (formState.tests.length === 0) {
      showToast('Please select at least one lab test or add a custom test.', 'error');
      return;
    }
    if (formState.phone.trim()) {
      const pErr = validatePhoneNumber(formState.phone, formState.phone_dial_code);
      if (pErr) {
        showToast(pErr, 'error');
        return;
      }
    }
    if (formState.latitude.trim() || formState.longitude.trim()) {
      const coordErr = validateCoordinates(formState.latitude, formState.longitude);
      if (coordErr) {
        showToast(coordErr, 'error');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const cleanPhone = formState.phone.trim()
        ? `${formState.phone_dial_code} ${formState.phone.trim()}`
        : '';

      const payload = {
        name: formState.name.trim(),
        name_ar: formState.name_ar.trim() || undefined,
        photo: formState.photo.trim() || '',
        logo: formState.logo.trim() || '',
        country: formState.country.trim() || 'UAE',
        emirate: formState.emirate.trim() || 'Dubai',
        area: formState.area.trim(),
        address: formState.address.trim(),
        latitude: formState.latitude.trim() ? Number(formState.latitude.trim()) : null,
        longitude: formState.longitude.trim() ? Number(formState.longitude.trim()) : null,
        google_maps_url: formState.google_maps_url.trim(),
        phone_dial_code: formState.phone_dial_code,
        phone: cleanPhone,
        operating_hours: formState.operating_hours.trim() || '07:00 - 22:00',
        website: formState.website.trim(),
        about: formState.about.trim(),
        tests: formState.tests,
        insurance_plans: formState.insurance_plans.join(', '),
        home_collection_available: formState.home_collection_available,
        available_days: formState.available_days,
        standard_slots: formState.standard_slots,
      };

      if (editingLab) {
        await realLabService.updateLab(editingLab.id, payload);
        showToast(`Lab '${formState.name.trim()}' updated successfully.`, 'success');
      } else {
        await realLabService.createLab(payload);
        showToast(`Lab '${formState.name.trim()}' created successfully.`, 'success');
      }
      setIsModalOpen(false);
      setEditingLab(null);
      await loadLabs();
    } catch (err: any) {
      showToast(err?.data?.error || err?.message || 'Failed to save lab.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (lab: DiagnosticLab) => {
    const nextStatus = lab.status === 'Active' ? 'Deactivated' : 'Active';
    try {
      await realLabService.toggleLabStatus(lab.id, nextStatus);
      showToast(`${lab.name} is now ${nextStatus}.`, nextStatus === 'Active' ? 'success' : 'info');
      await loadLabs();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update lab status.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!labToDelete) return;
    setIsDeleting(true);
    try {
      await realLabService.deleteLab(labToDelete.id);
      showToast(`Deleted '${labToDelete.name}' successfully.`, 'info');
      setLabToDelete(null);
      await loadLabs();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete lab.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleDay = (day: string) => {
    setFormState((prev) => {
      const exists = prev.available_days.includes(day);
      const next = exists ? prev.available_days.filter((d) => d !== day) : [...prev.available_days, day];
      return { ...prev, available_days: next.length > 0 ? next : [day] };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-[#E2EBF0] p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F6F8] border border-[#CDEBF0] flex items-center justify-center shrink-0">
            <FlaskConical className="w-6 h-6 text-[#0E7490]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">Labs Management</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Create, edit, activate/deactivate, and manage accredited labs and test categories
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/lab-bookings"
            className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-2 transition-colors"
          >
            <Calendar className="w-4 h-4" />
            <span>Lab Bookings</span>
            {stats.pendingBookings > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black">
                {stats.pendingBookings} Pending
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-[#2DA7B5] hover:bg-[#23929F] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lab</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E2EBF0] p-4 shadow-2xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Labs</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2EBF0] p-4 shadow-2xs">
          <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Active Labs</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{stats.active}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2EBF0] p-4 shadow-2xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Deactivated Labs</p>
          <p className="text-2xl font-black text-slate-600 mt-1">{stats.deactivated}</p>
        </div>
        <Link
          to="/admin/lab-bookings?status=pending"
          className="bg-white rounded-2xl border border-amber-200 hover:border-amber-300 p-4 shadow-2xs transition-colors"
        >
          <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">Pending Lab Bookings</p>
          <p className="text-2xl font-black text-amber-600 mt-1">{stats.pendingBookings}</p>
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#E2EBF0] p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lab name, location, test..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
        >
          <option value="all">Status: All</option>
          <option value="Active">Active Only</option>
          <option value="Deactivated">Deactivated Only</option>
        </select>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
        >
          <option value="all">Location: All Emirates</option>
          {uniqueLocations.map((loc) => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
        </select>

        <select
          value={testFilter}
          onChange={(e) => setTestFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
        >
          <option value="all">Test Category: All Tests</option>
          {uniqueTests.map((tst) => (
            <option key={tst} value={tst}>{tst}</option>
          ))}
        </select>
      </div>

      {/* Labs List */}
      <div className="bg-white rounded-3xl border border-[#E2EBF0] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#2DA7B5] mx-auto mb-3" />
            <p className="text-xs font-semibold text-slate-500">Loading labs...</p>
          </div>
        ) : pagedLabs.length === 0 ? (
          <div className="py-16 text-center px-4">
            <FlaskConical className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-700">No labs found</p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Click "Add Lab" to create your first lab with location, image, and test categories.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-[#2DA7B5] hover:bg-[#23929F] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lab</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pagedLabs.map((lab) => {
              const tests = lab.tests || [];
              return (
                <div
                  key={lab.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {lab.photo ? (
                      <img
                        src={lab.photo}
                        alt={lab.name}
                        className="w-16 h-16 rounded-2xl object-cover border border-[#E2EBF0] shrink-0 bg-slate-100"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-[#E8F6F8] border border-[#CDEBF0] flex items-center justify-center shrink-0">
                        <FlaskConical className="w-7 h-7 text-[#0E7490]" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                          {lab.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            lab.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {lab.status === 'Active' ? (
                            <CheckCircle className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          <span>{lab.status}</span>
                        </span>
                        {lab.home_collection_available && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                            <Home className="w-2.5 h-2.5" />
                            Home Collection
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#2DA7B5]" />
                          <span className="font-semibold text-slate-700">{lab.location}</span>
                          {lab.address ? <span className="truncate max-w-[240px]">• {lab.address}</span> : null}
                        </span>
                        {lab.phone && (
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{lab.phone}</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{lab.operating_hours}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {tests.slice(0, 4).map((tst) => (
                          <span
                            key={tst}
                            className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-[#E8F6F8] text-[#0E7490] border border-[#CDEBF0]"
                          >
                            {tst}
                          </span>
                        ))}
                        {tests.length > 4 && (
                          <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-600">
                            +{tests.length - 4} more tests
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/admin/lab-bookings?lab_id=${lab.id}`}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#0E7490]" />
                      <span>{lab.bookings_count || 0} Bookings</span>
                      {(lab.pending_bookings_count || 0) > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-black">
                          {lab.pending_bookings_count}
                        </span>
                      )}
                    </Link>

                    <button
                      type="button"
                      onClick={() => openEditModal(lab)}
                      className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 cursor-pointer transition-colors"
                      title="Edit Lab"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(lab)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                        lab.status === 'Active'
                          ? 'bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200 hover:border-rose-200'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {lab.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setLabToDelete(lab)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer transition-colors"
                      title="Delete Lab"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredLabs.length > 0 && (
          <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
            <span className="text-xs font-semibold text-slate-500">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredLabs.length)} of{' '}
              {filteredLabs.length} lab{filteredLabs.length !== 1 ? 's' : ''}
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

      {/* CREATE / EDIT LAB MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-100 p-6 space-y-5 my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E8F6F8] text-[#0E7490] flex items-center justify-center">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {editingLab ? 'Edit Lab' : 'Add Lab'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure lab name, UAE location, lab image, and supported test categories + custom tests
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLab} className="space-y-4 text-xs">
              {/* Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lab Name (English) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Al Borg Diagnostics - Dubai"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lab Name (Arabic - Optional)</label>
                  <input
                    type="text"
                    dir="rtl"
                    placeholder="e.g. مختبر البرج للتشخيص"
                    value={formState.name_ar}
                    onChange={(e) => setFormState({ ...formState, name_ar: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                  />
                </div>
              </div>

              {/* Tests Multi-select + Custom Add-On */}
              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2EBF0]">
                <SearchableMultiSelect
                  label="Lab Tests & Categories *"
                  sublabel="Select multiple test categories or type any custom test name to add"
                  placeholder="Search tests (e.g. Blood Tests, Thyroid Tests) or type custom test..."
                  options={SUPPORTING_LAB_TESTS}
                  selected={formState.tests}
                  onChange={(vals) => setFormState({ ...formState, tests: vals })}
                  allowCustom={true}
                  customAddLabel="Add Custom Test"
                  customInputPlaceholder="Enter custom test name..."
                  customHintText="Press Enter to add custom test"
                />
              </div>

              {/* Location (same as Hospital form) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <SearchableSelect
                    label="Country *"
                    value={formState.country}
                    onChange={(val) => setFormState({ ...formState, country: val })}
                    options={SUPPORTING_COUNTRIES.map((c) => ({ value: c, label: c }))}
                    placeholder="Select country"
                    allowCustom
                  />
                </div>
                <div>
                  <SearchableSelect
                    label="Emirates / Province *"
                    value={formState.emirate}
                    onChange={(val) => setFormState({ ...formState, emirate: val })}
                    options={SUPPORTING_EMIRATES.map((e) => ({ value: e, label: e }))}
                    placeholder="Select emirate"
                    allowCustom
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Area / Sub-district</label>
                  <input
                    type="text"
                    placeholder="e.g. Al Mankhool / Barsha"
                    value={formState.area}
                    onChange={(e) => setFormState({ ...formState, area: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Street Address</label>
                <input
                  type="text"
                  placeholder="e.g. Healthcare City, Building 12, Ground Floor"
                  value={formState.address}
                  onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                />
              </div>

              {/* Coordinates & Maps URL */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Latitude (-90 to 90)</label>
                  <input
                    type="text"
                    placeholder="e.g. 25.2048"
                    value={formState.latitude}
                    onChange={(e) => setFormState({ ...formState, latitude: sanitizeCoordinate(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Longitude (-180 to 180)</label>
                  <input
                    type="text"
                    placeholder="e.g. 55.2708"
                    value={formState.longitude}
                    onChange={(e) => setFormState({ ...formState, longitude: sanitizeCoordinate(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Google Maps URL</label>
                  <input
                    type="url"
                    placeholder="https://maps.google.com/..."
                    value={formState.google_maps_url}
                    onChange={(e) => setFormState({ ...formState, google_maps_url: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                  />
                </div>
              </div>

              {/* Phone & Hours */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <SearchableSelect
                    label={`Country Code (${formState.phone_dial_code || '+971'})`}
                    value={formState.phone_dial_code}
                    onChange={(val) =>
                      setFormState({
                        ...formState,
                        phone_dial_code: val,
                        phone: formState.phone ? sanitizePhoneNumber(formState.phone, val) : '',
                      })
                    }
                    options={SUPPORTING_DIAL_CODES.map((d) => ({ value: d.code, label: d.label }))}
                    placeholder="Select code"
                    allowCustom
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">Lab Contact Number</label>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Max {getPhoneRule(formState.phone_dial_code).maxLength}
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder={`e.g. ${getPhoneRule(formState.phone_dial_code).example}`}
                    value={formState.phone}
                    maxLength={getPhoneRule(formState.phone_dial_code).maxLength + 1}
                    onChange={(e) =>
                      setFormState({ ...formState, phone: sanitizePhoneNumber(e.target.value, formState.phone_dial_code) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Operating Hours</label>
                  <input
                    type="text"
                    placeholder="e.g. 07:00 - 22:00"
                    value={formState.operating_hours}
                    onChange={(e) => setFormState({ ...formState, operating_hours: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] font-semibold"
                  />
                </div>
              </div>

              {/* Lab Image & Logo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lab Image</label>
                  <ImageUpload
                    value={formState.photo}
                    onChange={(url) => setFormState({ ...formState, photo: url })}
                    placeholder="Upload lab image"
                    aspectRatio="wide"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lab Logo (Optional)</label>
                  <ImageUpload
                    value={formState.logo}
                    onChange={(url) => setFormState({ ...formState, logo: url })}
                    placeholder="Upload lab logo"
                    aspectRatio="square"
                  />
                </div>
              </div>

              {/* Home Collection & Working Days */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start pt-1">
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.home_collection_available}
                    onChange={(e) =>
                      setFormState({ ...formState, home_collection_available: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#2DA7B5]"
                  />
                  <div>
                    <span className="font-bold text-slate-800 block">Home Sample Collection Available</span>
                    <span className="text-[11px] text-slate-500">
                      Allows patients to choose Home Sample Collection during booking
                    </span>
                  </div>
                </label>

                <div>
                  <span className="block font-bold text-slate-700 mb-1.5">Active Booking Days</span>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEK_DAYS.map((day) => {
                      const active = formState.available_days.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#2DA7B5] text-white border-[#2DA7B5]'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {day.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Insurance & About */}
              <div>
                <SearchableMultiSelect
                  label="Accepted Insurances (Optional)"
                  sublabel="Select health insurance networks accepted by this lab"
                  placeholder="Search insurance providers..."
                  options={SUPPORTING_INSURANCES}
                  selected={formState.insurance_plans}
                  onChange={(vals) => setFormState({ ...formState, insurance_plans: vals })}
                  allowCustom
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">About Lab</label>
                <textarea
                  rows={2}
                  placeholder="Overview of lab equipment, certifications, turnaround times..."
                  value={formState.about}
                  onChange={(e) => setFormState({ ...formState, about: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#2DA7B5] hover:bg-[#23929F] text-white font-bold rounded-xl shadow-xs disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : editingLab ? 'Save Changes' : 'Create Lab'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {labToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Delete Lab?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <strong>{labToDelete.name}</strong>?
              {(labToDelete.bookings_count || 0) > 0 && (
                <> This will also remove its <strong>{labToDelete.bookings_count}</strong> lab booking record(s).</>
              )}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLabToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Lab'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
