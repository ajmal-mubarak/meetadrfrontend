import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileText,
  Info,
} from 'lucide-react';
import { getAccessToken, refreshAccessToken, getCsrfToken } from '../../services/api/apiClient';
import { buildApiUrl } from '../../config/api';
import { useToast } from '../../context/ToastContext';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  target: 'doctors' | 'hospitals';
  scope?: 'admin' | 'facility';
}

interface ImportResponse {
  success: boolean;
  total_records: number;
  imported: number;
  skipped?: number;
  message?: string;
  error?: string | null;
  errors: Array<{ record: number; name?: string; error: string; skipped?: boolean }>;
}

function uploadWithProgress(
  url: string,
  formData: FormData,
  token: string | null,
  onUploadPct: (pct: number) => void,
  timeoutMs = 180000
): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.withCredentials = true;
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader('Accept', 'application/json');
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    const csrf = getCsrfToken();
    if (csrf) {
      xhr.setRequestHeader('X-CSRFToken', csrf);
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onUploadPct(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      let parsed: any = null;
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parsed = { error: xhr.responseText || `Server returned status ${xhr.status}` };
      }
      resolve({ status: xhr.status, data: parsed });
    };

    xhr.onerror = () => {
      reject(new Error('Network connection failed. Please check your internet connection or try a smaller batch.'));
    };
    xhr.ontimeout = () => {
      reject(new Error('Upload timed out while waiting for the server. Please split into smaller batches and retry.'));
    };

    xhr.send(formData);
  });
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  target,
  scope = 'admin',
}) => {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPhase, setUploadPhase] = useState('');
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResponse | null>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const isDoctors = target === 'doctors';
  const title = isDoctors ? 'Bulk Import Doctors' : 'Bulk Import Healthcare Facilities';
  const templateName = isDoctors ? 'Sample_Bulk_Doctors_Empty.xlsx' : 'Sample_Bulk_Hospitals_Empty.xlsx';
  const endpoint =
    scope === 'facility' && isDoctors
      ? '/facility/doctors/import/'
      : isDoctors
      ? '/admin/import/doctors/'
      : '/admin/import/hospitals/';

  const downloadUrl = `/admin/import/template/${target}/?empty=true`;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      validateAndSetFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'xlsx' && ext !== 'csv') {
      showToast('Please select a valid .xlsx or .csv spreadsheet file.', 'error');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showToast('File size exceeds the 25 MB maximum limit.', 'error');
      return;
    }
    setSelectedFile(file);
    setResult(null);
    setNetworkError(null);
    setUploadProgress(0);
    setUploadPhase('');
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      showToast('Please choose an Excel or CSV file to import.', 'error');
      return;
    }

    setIsUploading(true);
    setNetworkError(null);
    setUploadProgress(5);
    setUploadPhase('Uploading spreadsheet...');

    try {
      const url = buildApiUrl(endpoint);
      const makeFormData = () => {
        const fd = new FormData();
        fd.append('file', selectedFile);
        return fd;
      };

      let token = getAccessToken();
      if (!token) {
        token = await refreshAccessToken();
      }

      const startProcessingTicker = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
          setUploadProgress((prev) => (prev < 94 ? Math.min(94, prev + 3) : prev));
        }, 450);
      };

      const onUploadPct = (pct: number) => {
        // Map file upload bytes to 5%..45%, then switch to server-processing phase
        const mapped = Math.min(45, 5 + Math.round(pct * 0.4));
        setUploadProgress(mapped);
        if (pct >= 100) {
          setUploadPhase(
            isDoctors
              ? 'Validating & importing doctors to database...'
              : 'Validating & importing facilities to database...'
          );
          startProcessingTicker();
        }
      };

      let resp = await uploadWithProgress(url, makeFormData(), token, onUploadPct);
      if (resp.status === 401) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          resp = await uploadWithProgress(url, makeFormData(), refreshed, onUploadPct);
        }
      }

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setUploadProgress(100);
      setUploadPhase('Completed!');

      const data = resp.data;

      // Render structured summary card inside the modal whenever backend returned counts/errors (even on 400)
      if (
        data &&
        typeof data === 'object' &&
        (typeof data.imported === 'number' || Array.isArray(data.errors))
      ) {
        const normalized: ImportResponse = {
          success: Boolean(data.success),
          total_records: data.total_records || 0,
          imported: data.imported || 0,
          skipped: data.skipped || 0,
          message: data.message || data.error || undefined,
          error: data.error || null,
          errors: Array.isArray(data.errors) ? data.errors : [],
        };
        setResult(normalized);

        if (normalized.imported > 0 && (normalized.skipped || 0) > 0) {
          showToast(
            normalized.message ||
              `Imported ${normalized.imported}, skipped ${normalized.skipped} existing duplicates.`,
            'success'
          );
          onSuccess();
        } else if (normalized.imported > 0) {
          showToast(
            normalized.message ||
              `Successfully imported ${normalized.imported} ${isDoctors ? 'doctor(s)' : 'facility/facilities'}!`,
            'success'
          );
          onSuccess();
        } else if ((normalized.skipped || 0) > 0) {
          showToast(
            normalized.message || 'All records already exist in database (skipped).',
            'info'
          );
        } else {
          showToast(normalized.message || 'No records could be imported. See details below.', 'error');
        }
        return;
      }

      const fallbackErr =
        (data && (data.error || data.detail || data.message)) ||
        `Server returned error status ${resp.status}.`;
      setNetworkError(fallbackErr);
      showToast(fallbackErr, 'error');
    } catch (err: any) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const msg = err?.message || 'Import failed due to a network error.';
      setNetworkError(msg);
      showToast(msg, 'error');
    } finally {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      // 1. First attempt direct static download from public templates
      const staticUrl = `/templates/${encodeURIComponent(templateName)}`;
      const res = await fetch(staticUrl);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', templateName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        showToast('Master template downloaded.', 'success');
        return;
      }

      // 2. Fallback to backend API endpoint
      const backendUrl = buildApiUrl(downloadUrl);
      const apiRes = await fetch(backendUrl);
      if (apiRes.ok) {
        const blob = await apiRes.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', templateName);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        showToast('Master template downloaded.', 'success');
        return;
      }
      throw new Error('Download failed');
    } catch {
      showToast('Failed to download template.', 'error');
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setResult(null);
    setNetworkError(null);
    setUploadProgress(0);
    setUploadPhase('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-6 space-y-6 my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500">
                Upload official {isDoctors ? 'Doctor (21 fields)' : 'Hospital (20 fields)'} template
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Template download info banner */}
        <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-[#166534] block text-sm">Need the official template?</span>
            <span className="text-[#15803D]">
              Download {templateName} with pre-configured headers, dropdown validations, and a sample entry.
            </span>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            title={`Download ${templateName}`}
            className="px-4 py-2 bg-[#166534] hover:bg-[#14532D] text-white rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs text-xs shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Template</span>
          </button>
        </div>

        {/* Step 2: Drag and drop upload */}
        {!result && (
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
              isUploading
                ? 'border-teal-300 bg-teal-50/30 cursor-wait opacity-80'
                : dragActive
                ? 'border-teal-500 bg-teal-50/50 cursor-pointer'
                : 'border-slate-200 hover:border-teal-400 bg-slate-50/50 hover:bg-slate-50 cursor-pointer'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6" />
            </div>
            {selectedFile ? (
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5">
                  <FileText className="w-4 h-4 text-teal-600" />
                  {selectedFile.name}
                </span>
                <span className="text-[11px] text-slate-400">
                  {(selectedFile.size / 1024).toFixed(1)} KB · Max: 25 MB (Up to 500 records) — Click or drag to replace
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-800 block">
                  Click to browse or drag and drop your file here
                </span>
                <span className="text-[11px] text-slate-400 block">
                  Supports Microsoft Excel (.xlsx) and Comma-Separated Values (.csv)
                </span>
                <div className="inline-flex items-center gap-2 pt-1 text-[11px] font-semibold text-slate-500">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                    Max size: 25 MB
                  </span>
                  <span>•</span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                    Max records: 500 / batch
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Upload & Import Progress Bar */}
        {isUploading && (
          <div className="p-4 rounded-2xl bg-teal-50/80 border border-teal-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-teal-900">
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                {uploadPhase || 'Uploading & importing...'}
              </span>
              <span className="font-mono text-teal-700">{uploadProgress}%</span>
            </div>
            <div className="w-full h-2.5 bg-teal-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Network / Unexpected Request Error Banner */}
        {networkError && !result && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold block">Upload / Import Error</span>
              <span>{networkError}</span>
            </div>
          </div>
        )}

        {/* Step 3: Result Summary & Errors */}
        {result && (
          <div className="space-y-4">
            <div
              className={`p-4 rounded-2xl border text-xs space-y-2 ${
                result.imported > 0
                  ? 'bg-emerald-50 border-emerald-200'
                  : (result.skipped || 0) > 0
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-rose-50 border-rose-200'
              }`}
            >
              <div
                className={`flex items-center gap-2 font-bold text-sm ${
                  result.imported > 0
                    ? 'text-emerald-800'
                    : (result.skipped || 0) > 0
                    ? 'text-amber-800'
                    : 'text-rose-800'
                }`}
              >
                {result.imported > 0 ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (result.skipped || 0) > 0 ? (
                  <Info className="w-5 h-5 text-amber-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                )}
                <span>
                  {result.imported > 0
                    ? 'Import Finished'
                    : (result.skipped || 0) > 0
                    ? 'Records Already Exist'
                    : 'Import Failed'}
                </span>
              </div>

              {result.message && (
                <p
                  className={`font-medium ${
                    result.imported > 0
                      ? 'text-emerald-700'
                      : (result.skipped || 0) > 0
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {result.message}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1 font-semibold">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {result.imported} Imported
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-200">
                  {result.skipped || 0} Skipped (Duplicates)
                </span>
                {result.errors.filter((e) => !e.skipped).length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-200">
                    {result.errors.filter((e) => !e.skipped).length} Failed
                  </span>
                )}
              </div>
            </div>

            {/* Skipped duplicates notice list */}
            {result.errors.filter((e) => e.skipped).length > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs space-y-2 max-h-40 overflow-y-auto">
                <span className="font-bold text-amber-800 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-amber-600" />
                  Existing Records Skipped ({result.errors.filter((e) => e.skipped).length})
                </span>
                <div className="space-y-1 font-mono text-[11px] text-amber-800">
                  {result.errors
                    .filter((e) => e.skipped)
                    .map((err, i) => (
                      <div key={i} className="bg-white/90 p-2 rounded-lg border border-amber-100">
                        Row #{err.record}: {err.error}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Actual errors list */}
            {result.errors.filter((e) => !e.skipped).length > 0 && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs space-y-2 max-h-40 overflow-y-auto">
                <span className="font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Import Errors ({result.errors.filter((e) => !e.skipped).length})
                </span>
                <div className="space-y-1 font-mono text-[11px] text-rose-700">
                  {result.errors
                    .filter((e) => !e.skipped)
                    .map((err, i) => (
                      <div key={i} className="bg-white/80 p-2 rounded-lg border border-rose-100">
                        Row #{err.record}: {err.name ? `[${err.name}] ` : ''}
                        {err.error}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 text-xs">
          {result ? (
            <>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                Upload Another File
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                Done
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isUploading}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpload}
                disabled={!selectedFile || isUploading}
                className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-xs"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import Spreadsheet</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
