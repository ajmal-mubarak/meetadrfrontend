import React from 'react';
import { Link } from 'react-router-dom';
import { Home, RotateCw, Stethoscope } from 'lucide-react';
import { useTranslation } from '../../i18n';

export const NotFoundPage: React.FC = () => {
  const { isArabic } = useTranslation();

  return (
    <div className="min-h-[75vh] bg-[#F4F7F9] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-[#E2EBF0] shadow-sm p-8 sm:p-10 text-center relative overflow-hidden">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#E8F6F8] border border-[#CDEBF0] flex items-center justify-center mb-5">
          <Stethoscope className="w-7 h-7 text-[#0E7490]" />
        </div>

        <span className="inline-block px-3 py-1 rounded-full bg-[#E8F6F8] border border-[#CDEBF0] text-[#0E7490] text-xs font-extrabold tracking-wider uppercase mb-3">
          404 • {isArabic ? 'الصفحة غير موجودة' : 'Page Not Found'}
        </span>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-3">
          {isArabic ? 'عذرًا، تعذر العثور على هذه الصفحة' : "Sorry, we couldn't find that page"}
        </h1>

        <p className="text-sm text-slate-600 leading-relaxed mb-8">
          {isArabic
            ? 'قد يكون الرابط غير صحيح أو تم نقل الصفحة. يمكنك العودة إلى الصفحة الرئيسية أو إعادة تحميل الصفحة.'
            : 'The link may be outdated or unavailable. Return to the MeetAdr home page or reload to try again.'}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#2DA7B5] hover:bg-[#23929F] text-white text-sm font-bold shadow-xs transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>{isArabic ? 'العودة إلى الرئيسية' : 'Back to Home'}</span>
          </Link>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#CBD5E1] text-sm font-bold transition-colors cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
            <span>{isArabic ? 'إعادة تحميل' : 'Reload Page'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
