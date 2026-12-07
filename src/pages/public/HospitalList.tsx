import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Building2, MapPin, Star, Phone, Clock, Search, ShieldCheck, Activity, ArrowRight, ChevronDown } from 'lucide-react';
import { realHospitalService } from '../../services/realFacilityService';
import { Hospital } from '../../types';
import { LOCATIONS, EMIRATES, AREAS, EMIRATE_AREAS, getAreasForLocation, matchesLocation } from '../../data/mockSpecialties';
import { UAE_EMIRATES } from '../../services/locationService';
import { useTranslation } from '../../i18n';
import { CustomDropdown, DropdownOption } from '../../components/common/CustomDropdown';
import { InsurancePicker } from '../../components/common/InsurancePicker';

export const HospitalList: React.FC = () => {
  const { t, translateSpecialty, translateLocation, isArabic, translateHospitalName, translateHospitalAbout } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const getUrlLocation = () => {
    const locParam = searchParams.get('location');
    const emParam = searchParams.get('emirate');
    const candidate = locParam || emParam;
    if (!candidate || candidate === 'All') return 'All';
    const found = UAE_EMIRATES.find(
      (e) => e.code.toLowerCase() === candidate.toLowerCase() || e.name.toLowerCase() === candidate.toLowerCase()
    );
    if (found) return found.name;
    const locMatch = LOCATIONS.find((l) => l.toLowerCase() === candidate.toLowerCase());
    if (locMatch) return locMatch;
    return candidate;
  };

  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || searchParams.get('q') || '');
  const [location, setLocation] = useState(getUrlLocation());
  const [insurance, setInsurance] = useState(searchParams.get('insurance') || '');
  const [area, setArea] = useState<string>(searchParams.get('area') || 'All');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;

  useEffect(() => {
    const qLoc = getUrlLocation();
    const qTerm = searchParams.get('search') || searchParams.get('q') || '';
    const qIns = searchParams.get('insurance') || '';
    const qArea = searchParams.get('area') || 'All';
    setLocation(qLoc);
    setSearch(qTerm);
    setInsurance(qIns);
    setArea(qArea);
    setCurrentPage(1);
  }, [searchParams]);

  const allHospitalPlans = useMemo(() => {
    const set = new Set<string>();
    hospitals.forEach((h) => {
      if (h.insurancePlans) {
        h.insurancePlans.split(',').forEach((p) => {
          const t = p.trim();
          if (t) set.add(t);
        });
      }
    });
    return Array.from(set);
  }, [hospitals]);

  const updateInsurance = (newIns: string) => {
    setInsurance(newIns);
    const params = new URLSearchParams(searchParams);
    if (newIns && newIns.trim()) {
      params.set('insurance', newIns.trim());
    } else {
      params.delete('insurance');
    }
    setSearchParams(params);
  };

  const updateLocation = (newLoc: string) => {
    setLocation(newLoc);
    setArea('All');
    const params = new URLSearchParams(searchParams);
    params.delete('area');
    if (newLoc && newLoc !== 'All') {
      params.set('location', newLoc);
      const em = UAE_EMIRATES.find((e) => e.name.toLowerCase() === newLoc.toLowerCase());
      if (em) params.set('emirate', em.code);
    } else {
      params.delete('location');
      params.delete('emirate');
    }
    setSearchParams(params);
  };

  const updateArea = (newArea: string) => {
    setArea(newArea);
    const params = new URLSearchParams(searchParams);
    if (newArea && newArea !== 'All') {
      params.set('area', newArea);
    } else {
      params.delete('area');
    }
    setSearchParams(params);
  };

  const locationOptions: DropdownOption[] = useMemo(() => [
    { value: 'All', label: t('hospitals.allLocations') },
    ...EMIRATES.map((l) => ({
      value: l,
      label: translateLocation(l),
      icon: <MapPin className="w-3.5 h-3.5 text-[#2DA7B5]" />,
    })),
  ], [t, translateLocation]);

  const areaOptions: DropdownOption[] = useMemo(() => {
    const list = getAreasForLocation(location, hospitals);
    return [
      { value: 'All', label: t('hospitals.allAreas') || (isArabic ? 'كافة المناطق' : 'All Areas') },
      ...list.map((a) => ({
        value: a,
        label: translateLocation(a),
        icon: <MapPin className="w-3.5 h-3.5 text-[#2DA7B5]" />,
      })),
    ];
  }, [location, hospitals, isArabic, t, translateLocation]);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const data = await realHospitalService.getAllHospitals();
        setHospitals(data || []);
      } catch {
        setHospitals([]);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const filtered = hospitals.filter((h) => {
    if (!matchesLocation(h.location, location)) return false;
    if (area && area !== 'All') {
      const hLoc = `${h.location} ${h.area || ''}`;
      if (!matchesLocation(hLoc, area)) return false;
    }
    if (insurance && (!h.insurancePlans || !h.insurancePlans.toLowerCase().includes(insurance.toLowerCase()))) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const localizedName = isArabic ? (h.nameAr || translateHospitalName(h.name, h.id)).toLowerCase() : '';
      return (
        h.name.toLowerCase().includes(q) ||
        localizedName.includes(q) ||
        h.location.toLowerCase().includes(q) ||
        h.specialties.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="bg-[#F4F7F9] min-h-screen py-10 selection:bg-teal-100 selection:text-slate-800 text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E8F6F8] text-[#0E7490] text-xs font-semibold rounded-full mb-2 border border-[#CDEBF0]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2DA7B5]" />
            <span>{t('hospitals.partnerBadge')}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {t('hospitals.pageTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl">
            {t('hospitals.pageDesc')}
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-3xl border border-[#E2EBF0] shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 relative min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('hospitals.searchPlaceholder')}
              className="w-full pl-10 rtl:pl-3 rtl:pr-10 pr-3 py-2.5 sm:py-3 text-xs sm:text-sm font-medium border border-[#CBD5E1] rounded-2xl text-slate-900 focus:outline-hidden focus:border-[#0D5C54] bg-[#F8FAFC] focus:bg-white placeholder:text-slate-400 transition-colors shadow-2xs"
            />
          </div>

          <div className="w-full md:w-52 min-w-0">
            <CustomDropdown
              value={location}
              onChange={(val) => updateLocation(val)}
              options={locationOptions}
              placeholder={t('hospitals.allLocations')}
              icon={<MapPin className="w-4 h-4 text-[#0D5C54]" />}
              buttonClassName="rounded-2xl border-[#CBD5E1] py-2.5 sm:py-3 text-xs sm:text-sm font-semibold"
            />
          </div>

          <div className="w-full md:w-52 min-w-0">
            <CustomDropdown
              value={area}
              onChange={(val) => updateArea(val)}
              options={areaOptions}
              placeholder={t('hospitals.allAreas') || (isArabic ? 'كافة المناطق' : 'All Areas')}
              icon={<MapPin className="w-4 h-4 text-[#2DA7B5]" />}
              buttonClassName="rounded-2xl border-[#CBD5E1] py-2.5 sm:py-3 text-xs sm:text-sm font-semibold"
            />
          </div>

          <div className="flex items-center shrink-0">
            <InsurancePicker
              allHospitalPlans={allHospitalPlans}
              selected={insurance}
              onSelect={(val) => updateInsurance(val)}
              isArabic={isArabic}
              buttonClassName="rounded-2xl border-[#CBD5E1] py-2.5 sm:py-3 font-semibold text-xs sm:text-sm bg-[#F8FAFC] hover:bg-white"
            />
          </div>
        </div>

        {/* Hospital Cards Grid */}
        {isLoading ? (
          <div className="py-20 text-center bg-white rounded-3xl border border-[#E2EBF0] shadow-sm p-12">
            <div className="w-9 h-9 border-3 border-[#2DA7B5] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-500">{t('hospitals.loadingFacilities')}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-[#E2EBF0] shadow-sm text-center max-w-md mx-auto space-y-3">
            <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">{t('hospitals.noFacilitiesFound')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t('hospitals.noFacilitiesDesc')}</p>
            <button
              onClick={() => {
                setLocation('All');
                setSearch('');
              }}
              className="px-5 py-2.5 bg-[#2DA7B5] hover:bg-[#23929F] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
            >
              {t('hospitals.resetFilters')}
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered
                .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
                .map((hosp, idx) => (
                <motion.div
                  key={hosp.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.03 }}
                  className="bg-white rounded-3xl border border-[#E2EBF0] overflow-hidden hover:border-[#2DA7B5] hover:shadow-md transition-all flex flex-col justify-between group shadow-xs"
                >
                  <div>
                    <div className="relative aspect-16/9 bg-slate-100 overflow-hidden">
                      <img
                        src={hosp.photo}
                        alt={hosp.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=600';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      {hosp.logo && (
                        <div className="absolute bottom-2.5 left-2.5 rtl:left-auto rtl:right-2.5 bg-white/95 backdrop-blur-md p-1.5 rounded-xl border border-[#E2EBF0] shadow-xs max-w-[110px]">
                          <img
                            src={hosp.logo}
                            alt={`${hosp.name} logo`}
                            className="h-6 w-auto max-w-[96px] object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                      {hosp.emergencyAvailable && (
                        <span className="absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 bg-white/95 backdrop-blur-md text-rose-600 text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 border border-rose-200 shadow-xs">
                          <Activity className="w-3 h-3 text-rose-500" />
                          {t('hospitals.emergency247')}
                        </span>
                      )}
                      {hosp.rating > 0 && hosp.reviewCount > 0 && (
                        <div className="absolute top-2.5 right-2.5 rtl:right-auto rtl:left-2.5 bg-white/95 backdrop-blur-md px-2.5 py-0.5 rounded-lg text-xs font-bold text-slate-800 flex items-center gap-1 border border-[#E2EBF0] shadow-xs">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span>{Number(hosp.rating).toFixed(1)}</span>
                          <span className="text-slate-400 font-normal text-[10px]">({hosp.reviewCount})</span>
                        </div>
                      )}
                    </div>

                    <div className="p-5 space-y-2.5">
                      <h3 className="text-base font-bold text-slate-900 leading-snug group-hover:text-[#2DA7B5] transition-colors">
                        {isArabic ? hosp.nameAr || translateHospitalName(hosp.name, hosp.id) : hosp.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{translateLocation(hosp.location)}</span>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {isArabic ? hosp.aboutAr || translateHospitalAbout(hosp.about, hosp.id) : hosp.about}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {hosp.specialties.slice(0, 4).map((spec) => (
                          <span
                            key={spec}
                            className="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#F8FAFC] border border-[#E2EBF0] text-slate-700"
                          >
                            {translateSpecialty(spec)}
                          </span>
                        ))}
                        {hosp.specialties.length > 4 && (
                          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-lg bg-slate-100 border border-[#E2EBF0] text-slate-500">
                            {t('hospitals.moreSpecialties', { count: hosp.specialties.length - 4 })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <div className="flex items-center justify-between border-t border-[#E2EBF0] pt-3 text-xs">
                      <span className="text-slate-500 font-semibold">{t('hospitals.doctorsCount', { count: hosp.doctorCount })}</span>
                      <Link
                        to={`/hospitals/${hosp.id}`}
                        className="px-4 py-2 font-bold bg-[#2DA7B5] hover:bg-[#23929F] text-white rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer text-xs"
                      >
                        <span>{t('hospitals.viewDoctors')}</span>
                        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Pagination Controls */}
            {filtered.length > ITEMS_PER_PAGE && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#E2EBF0]">
                <p className="text-xs text-slate-500">
                  {isArabic
                    ? `عرض ${(currentPage - 1) * ITEMS_PER_PAGE + 1} إلى ${Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} من أصل ${filtered.length} مستشفى`
                    : `Showing ${(currentPage - 1) * ITEMS_PER_PAGE + 1} to ${Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of ${filtered.length} hospitals`}
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 200, behavior: 'smooth' });
                    }}
                    disabled={currentPage === 1}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer"
                  >
                    {isArabic ? 'السابق' : 'Previous'}
                  </button>

                  {Array.from({ length: Math.ceil(filtered.length / ITEMS_PER_PAGE) }).map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => {
                          setCurrentPage(pageNum);
                          window.scrollTo({ top: 200, behavior: 'smooth' });
                        }}
                        className={`w-9 h-9 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentPage === pageNum
                            ? 'bg-[#2DA7B5] text-white shadow-xs font-black'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((p) => Math.min(Math.ceil(filtered.length / ITEMS_PER_PAGE), p + 1));
                      window.scrollTo({ top: 200, behavior: 'smooth' });
                    }}
                    disabled={currentPage === Math.ceil(filtered.length / ITEMS_PER_PAGE)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer"
                  >
                    {isArabic ? 'التالي' : 'Next'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
