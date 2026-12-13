import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FlaskConical,
  MapPin,
  Phone,
  Clock,
  Search,
  Home,
  Building2,
  Calendar,
  X,
  Check,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { realLabService, DiagnosticLab } from '../../services/realLabService';
import { patientService } from '../../services/patientService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from '../../i18n';
import { SUPPORTING_LAB_TESTS } from '../../data/supportingKeys';
import { EMIRATES, getAreasForLocation, matchesLocation } from '../../data/mockSpecialties';
import { CustomDropdown, DropdownOption } from '../../components/common/CustomDropdown';
import { ExpandablePillList } from '../../components/common/ExpandablePillList';
import { Pagination } from '../../components/common/Pagination';

export const LabList: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { t, translateLocation, isArabic } = useTranslation();
  const navigate = useNavigate();

  const [labs, setLabs] = useState<DiagnosticLab[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [testFilter, setTestFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 9;

  // Booking Modal State
  const [bookingLab, setBookingLab] = useState<DiagnosticLab | null>(null);
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [collectionType, setCollectionType] = useState<'walk_in' | 'home_collection'>('walk_in');
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [bookingSlot, setBookingSlot] = useState('09:00 - 10:00');
  const [patientPhone, setPatientPhone] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [dependents, setDependents] = useState<Array<{ id: string; name: string }>>([]);
  const [dependentId, setDependentId] = useState<string>('');
  const [isSubmittingBook, setIsSubmittingBook] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setIsLoading(true);
      try {
        const res = await realLabService.getPublicLabs();
        if (active) setLabs(res || []);
      } catch {
        if (active) setLabs([]);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const allTests = useMemo(() => {
    const set = new Set<string>(SUPPORTING_LAB_TESTS);
    labs.forEach((l) => (l.tests || []).forEach((tst) => set.add(tst)));
    return Array.from(set);
  }, [labs]);

  const locationOptions: DropdownOption[] = useMemo(() => [
    { value: 'All', label: t('hospitals.allLocations') || (isArabic ? 'كل المواقع' : 'All Locations') },
    ...EMIRATES.map((l) => ({
      value: l,
      label: translateLocation(l),
      icon: <MapPin className="w-3.5 h-3.5 text-[#2DA7B5]" />,
    })),
  ], [t, translateLocation, isArabic]);

  const areaOptions: DropdownOption[] = useMemo(() => {
    const list = getAreasForLocation(locationFilter, labs);
    return [
      { value: 'All', label: t('hospitals.allAreas') || (isArabic ? 'كافة المناطق' : 'All Areas') },
      ...list.map((a) => ({
        value: a,
        label: translateLocation(a),
        icon: <MapPin className="w-3.5 h-3.5 text-[#2DA7B5]" />,
      })),
    ];
  }, [locationFilter, labs, isArabic, t, translateLocation]);

  const testOptions: DropdownOption[] = useMemo(() => [
    { value: 'All', label: isArabic ? 'كل الفحوصات' : 'All Tests' },
    ...allTests.map((tst) => ({
      value: tst,
      label: tst,
      icon: <FlaskConical className="w-3.5 h-3.5 text-[#2DA7B5]" />,
    })),
  ], [allTests, isArabic]);

  const handleLocationChange = (val: string) => {
    setLocationFilter(val);
    setAreaFilter('All');
  };

  const filteredLabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return labs.filter((lab) => {
      const labLocText = `${lab.emirate || ''} ${lab.location || ''}`;
      if (locationFilter !== 'All' && !matchesLocation(labLocText, locationFilter)) {
        return false;
      }
      if (areaFilter !== 'All') {
        const labAreaText = `${lab.location || ''} ${lab.area || ''} ${lab.address || ''}`;
        if (!matchesLocation(labAreaText, areaFilter)) {
          return false;
        }
      }
      if (
        testFilter !== 'All' &&
        !(lab.tests || []).some((tst) => tst.toLowerCase() === testFilter.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        lab.name.toLowerCase().includes(q) ||
        (lab.name_ar || '').toLowerCase().includes(q) ||
        (lab.location || '').toLowerCase().includes(q) ||
        (lab.area || '').toLowerCase().includes(q) ||
        (lab.address || '').toLowerCase().includes(q) ||
        (lab.tests || []).some((tst) => tst.toLowerCase().includes(q))
      );
    });
  }, [labs, searchQuery, locationFilter, areaFilter, testFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, locationFilter, areaFilter, testFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLabs.length / ITEMS_PER_PAGE));
  const pagedLabs = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredLabs.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredLabs, currentPage]);

  const openBookModal = async (lab: DiagnosticLab) => {
    if (!isAuthenticated) {
      showToast(isArabic ? 'يرجى تسجيل الدخول لحجز فحص مخبري.' : 'Please sign in to book a lab test.', 'info');
      navigate('/login?redirect=/labs');
      return;
    }
    setBookingLab(lab);
    setSelectedTests(lab.tests?.length ? [lab.tests[0]] : []);
    setCollectionType(lab.home_collection_available ? 'walk_in' : 'walk_in');
    setBookingDate(new Date().toISOString().split('T')[0]);
    setBookingSlot(lab.standard_slots?.[0] || '09:00 - 10:00');
    setPatientPhone(user?.phone || '');
    setBookingNotes('');
    setDependentId('');
    try {
      const deps = await patientService.getDependents();
      setDependents((deps || []).map((d) => ({ id: d.id, name: d.name })));
    } catch {
      setDependents([]);
    }
  };

  const toggleSelectedTest = (testName: string) => {
    setSelectedTests((prev) =>
      prev.includes(testName) ? prev.filter((t) => t !== testName) : [...prev, testName]
    );
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingLab) return;
    if (selectedTests.length === 0) {
      showToast(isArabic ? 'يرجى اختيار فحص واحد على الأقل.' : 'Please select at least one test.', 'error');
      return;
    }

    setIsSubmittingBook(true);
    try {
      await realLabService.bookLabTest(bookingLab.id, {
        selected_tests: selectedTests,
        date: bookingDate,
        time_slot: bookingSlot,
        collection_type: collectionType,
        dependent_id: dependentId || null,
        patient_phone: patientPhone.trim() || undefined,
        notes: bookingNotes.trim() || undefined,
      });
      showToast(
        isArabic
          ? `تم إرسال طلب حجز المختبر لدى ${bookingLab.name} بنجاح!`
          : `Lab booking request submitted for ${bookingLab.name}!`,
        'success'
      );
      setBookingLab(null);
    } catch (err: any) {
      showToast(err?.data?.message || err?.message || 'Failed to submit lab booking.', 'error');
    } finally {
      setIsSubmittingBook(false);
    }
  };

  return (
    <div className="bg-[#F4F7F9] min-h-screen py-10 selection:bg-teal-100 selection:text-slate-800 text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header — matching HospitalList structure */}
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8F6F8] text-[#0E7490] text-xs font-semibold rounded-full mb-2 border border-[#CDEBF0]">
            <FlaskConical className="w-3.5 h-3.5 text-[#2DA7B5]" />
            <span>{isArabic ? 'المختبرات والفحوصات الطبية المعتمدة' : 'Accredited Labs & Tests'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {isArabic ? 'حجز فحص' : 'Book Test'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl">
            {isArabic
              ? 'ابحث عن أقرب مختبر طبي معتمد واختر الفحوصات المطلوبة مع خيار سحب العينة من المنزل أو زيارة المختبر.'
              : 'Find accredited UAE laboratories, select multiple tests or packages, and book walk-in or home sample collection.'}
          </p>
        </div>

        {/* Filters — matching HospitalList structure */}
        <div className="bg-white p-4 rounded-3xl border border-[#E2EBF0] shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 relative min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isArabic ? 'ابحث باسم المختبر أو الفحص أو المنطقة...' : 'Search lab name, test, or area...'}
              className="w-full pl-10 rtl:pl-3 rtl:pr-10 pr-3 py-2.5 sm:py-3 text-xs sm:text-sm font-medium border border-[#CBD5E1] rounded-2xl text-slate-900 focus:outline-hidden focus:border-[#0D5C54] bg-[#F8FAFC] focus:bg-white placeholder:text-slate-400 transition-colors shadow-2xs"
            />
          </div>

          <div className="w-full md:w-48 min-w-0">
            <CustomDropdown
              value={locationFilter}
              onChange={handleLocationChange}
              options={locationOptions}
              placeholder={isArabic ? 'كل المواقع' : 'All Locations'}
              icon={<MapPin className="w-4 h-4 text-[#0D5C54]" />}
              buttonClassName="rounded-2xl border-[#CBD5E1] py-2.5 sm:py-3 text-xs sm:text-sm font-semibold"
            />
          </div>

          <div className="w-full md:w-48 min-w-0">
            <CustomDropdown
              value={areaFilter}
              onChange={setAreaFilter}
              options={areaOptions}
              placeholder={isArabic ? 'كافة المناطق' : 'All Areas'}
              icon={<MapPin className="w-4 h-4 text-[#2DA7B5]" />}
              buttonClassName="rounded-2xl border-[#CBD5E1] py-2.5 sm:py-3 text-xs sm:text-sm font-semibold"
            />
          </div>

          <div className="w-full md:w-52 min-w-0">
            <CustomDropdown
              value={testFilter}
              onChange={setTestFilter}
              options={testOptions}
              placeholder={isArabic ? 'كل الفحوصات' : 'All Tests'}
              icon={<FlaskConical className="w-4 h-4 text-[#0E7490]" />}
              buttonClassName="rounded-2xl border-[#CBD5E1] py-2.5 sm:py-3 text-xs sm:text-sm font-semibold"
            />
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="py-20 text-center bg-white rounded-3xl border border-[#E2EBF0] shadow-sm p-12">
            <div className="w-9 h-9 border-3 border-[#2DA7B5] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-500">
              {isArabic ? 'جاري تحميل المختبرات...' : 'Loading labs...'}
            </p>
          </div>
        ) : pagedLabs.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-[#E2EBF0] shadow-sm text-center max-w-md mx-auto space-y-3">
            <FlaskConical className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">
              {isArabic ? 'لا توجد مختبرات مطابقة' : 'No Labs Found'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isArabic ? 'جرّب تعديل خيارات البحث أو الفلترة.' : 'Try adjusting your search or filter criteria.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setLocationFilter('All');
                setAreaFilter('All');
                setTestFilter('All');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 bg-[#2DA7B5] hover:bg-[#23929F] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
            >
              {t('hospitals.resetFilters') || (isArabic ? 'إعادة ضبط الفلاتر' : 'Reset Filters')}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pagedLabs.map((lab) => (
                <div
                  key={lab.id}
                  className="bg-white rounded-3xl border border-[#E2EBF0] overflow-hidden shadow-xs hover:shadow-md hover:border-[#2DA7B5] transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 bg-[#E8F6F8]">
                      {lab.photo ? (
                        <img
                          src={lab.photo}
                          alt={lab.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FlaskConical className="w-12 h-12 text-[#2DA7B5]" />
                        </div>
                      )}
                      {lab.home_collection_available && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-[#0E7490] border border-[#CDEBF0] shadow-xs">
                          <Home className="w-3 h-3" />
                          <span>{isArabic ? 'سحب منزلي متاح' : 'Home Collection'}</span>
                        </span>
                      )}
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-start gap-3">
                        {lab.logo && (
                          <img
                            src={lab.logo}
                            alt={lab.name}
                            className="w-10 h-10 rounded-xl object-contain border border-[#E2EBF0] bg-white p-1 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <div className="min-w-0">
                          <h2 className="text-base font-black text-slate-900 leading-snug">
                            {isArabic && lab.name_ar ? lab.name_ar : lab.name}
                          </h2>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-[#2DA7B5] shrink-0" />
                            <span className="truncate">{lab.location}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {lab.operating_hours}
                        </span>
                        {lab.phone && (
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            {lab.phone}
                          </span>
                        )}
                        {lab.google_maps_url && (
                          <a
                            href={lab.google_maps_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#0E7490] font-bold hover:underline"
                          >
                            <span>Maps</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                          {isArabic ? 'الفحوصات المتوفرة' : 'Available Lab Tests'}
                        </span>
                        <ExpandablePillList collapsedMaxHeight={72} className="flex flex-wrap gap-1.5" isArabic={isArabic}>
                          {(lab.tests || []).map((tst) => (
                            <span
                              key={tst}
                              className="px-2.5 py-1 rounded-lg text-[11px] leading-4 font-semibold bg-[#E8F6F8] text-[#0E7490] border border-[#CDEBF0]"
                            >
                              {tst}
                            </span>
                          ))}
                        </ExpandablePillList>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2">
                    <button
                      type="button"
                      onClick={() => openBookModal(lab)}
                      className="w-full py-2.5 rounded-xl bg-[#2DA7B5] hover:bg-[#23929F] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>{isArabic ? 'احجز فحص مخبري' : 'Book Lab Test'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredLabs.length > ITEMS_PER_PAGE && (
              <div className="bg-white rounded-2xl border border-[#E2EBF0] p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredLabs.length)} of{' '}
                  {filteredLabs.length} labs
                </span>
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  isArabic={isArabic}
                  scrollToTop={120}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* BOOK LAB TEST MODAL */}
      {bookingLab && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl border border-slate-100 space-y-5 my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0E7490]">
                  {isArabic ? 'حجز فحص مخبري' : 'Lab Test Booking'}
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">{bookingLab.name}</h3>
                <p className="text-xs text-slate-500">{bookingLab.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setBookingLab(null)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitBooking} className="space-y-4 text-xs">
              {/* Select 1+ tests */}
              <div>
                <label className="block font-bold text-slate-700 mb-2">
                  {isArabic ? 'اختر الفحوصات المطلوبة *' : 'Select Test(s) *'}
                </label>
                <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  {(bookingLab.tests || []).map((tst) => {
                    const checked = selectedTests.includes(tst);
                    return (
                      <button
                        key={tst}
                        type="button"
                        onClick={() => toggleSelectedTest(tst)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#2DA7B5] text-white border-[#2DA7B5]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                        <span>{tst}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collection Type */}
              <div>
                <label className="block font-bold text-slate-700 mb-2">
                  {isArabic ? 'طريقة أخذ العينة' : 'Sample Collection Method'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCollectionType('walk_in')}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                      collectionType === 'walk_in'
                        ? 'bg-[#E8F6F8] border-[#2DA7B5] text-[#0E7490] font-bold'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <Building2 className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="font-bold">{isArabic ? 'زيارة المختبر' : 'Visit Lab (Walk-In)'}</div>
                      <div className="text-[10px] opacity-75">{isArabic ? 'في مقر المختبر' : 'Sample taken at facility'}</div>
                    </div>
                  </button>

                  {bookingLab.home_collection_available && (
                    <button
                      type="button"
                      onClick={() => setCollectionType('home_collection')}
                      className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                        collectionType === 'home_collection'
                          ? 'bg-[#E8F6F8] border-[#2DA7B5] text-[#0E7490] font-bold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <Home className="w-4 h-4 shrink-0" />
                      <div>
                        <div className="font-bold">{isArabic ? 'سحب منزلي' : 'Home Sample Collection'}</div>
                        <div className="text-[10px] opacity-75">{isArabic ? 'فني يزورك بالمنزل' : 'Technician visits your address'}</div>
                      </div>
                    </button>
                  )}
                </div>
              </div>

              {/* Date & Slot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {isArabic ? 'تاريخ الموعد *' : 'Preferred Date *'}
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {isArabic ? 'الفترة الزمنية *' : 'Preferred Time Slot *'}
                  </label>
                  <select
                    value={bookingSlot}
                    onChange={(e) => setBookingSlot(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
                  >
                    {(bookingLab.standard_slots || []).map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Patient Phone & Dependent */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {dependents.length > 0 && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {isArabic ? 'الحجز لـ' : 'Booking For'}
                    </label>
                    <select
                      value={dependentId}
                      onChange={(e) => setDependentId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
                    >
                      <option value="">{user?.name || 'Myself'}</option>
                      {dependents.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className={dependents.length > 0 ? '' : 'sm:col-span-2'}>
                  <label className="block font-bold text-slate-700 mb-1">
                    {isArabic ? 'رقم الهاتف للتواصل' : 'Contact Phone'}
                  </label>
                  <input
                    type="text"
                    placeholder="+971 50 000 0000"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-[#2DA7B5]"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isArabic ? 'ملاحظات إضافية (اختياري)' : 'Additional Notes (Optional)'}
                </label>
                <textarea
                  rows={2}
                  placeholder={isArabic ? 'الصيام، العنوان للسحب المنزلي...' : 'Fasting preference, home collection address details...'}
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2DA7B5] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setBookingLab(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  {isArabic ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBook}
                  className="px-5 py-2.5 rounded-xl bg-[#2DA7B5] hover:bg-[#23929F] text-white font-bold shadow-xs disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmittingBook && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isSubmittingBook ? 'Submitting...' : isArabic ? 'تأكيد طلب الحجز' : 'Confirm Lab Booking'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
