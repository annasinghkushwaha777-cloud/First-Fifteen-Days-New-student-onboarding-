import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  UploadCloud,
  X,
} from 'lucide-react';
import { useDocumentUpload } from '../hooks/useDocumentUpload';
import type { ApiError, DocumentCategory } from '../types/onboarding.types';

interface DocumentUploaderProps {
  studentId: string;
  taskId: string;
  acceptedMimeTypes?: string[];
  maxFileSizeMb?: number;
  defaultCategory?: DocumentCategory;
  existingFileUrl?: string;
  onSuccess: () => void;
}

const DEFAULT_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const DEFAULT_MAX_MB = 5;

export function DocumentUploader({
  studentId,
  taskId,
  acceptedMimeTypes = DEFAULT_MIME_TYPES,
  maxFileSizeMb = DEFAULT_MAX_MB,
  defaultCategory = 'TRANSCRIPT',
  existingFileUrl,
  onSuccess,
}: DocumentUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentCategory, setDocumentCategory] =
    useState<DocumentCategory>(defaultCategory);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const { mutateAsync, isPending, uploadProgress, error } =
    useDocumentUpload(studentId);

  const validateAndSelect = (file: File) => {
    setValidationError(null);

    if (!acceptedMimeTypes.includes(file.type)) {
      setValidationError(
        'Invalid file type. Please upload a PDF, JPG, or PNG file.'
      );
      setSelectedFile(null);
      return;
    }

    const maxBytes = maxFileSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      setValidationError(
        `File exceeds ${maxFileSizeMb} MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`
      );
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setValidationError(null);
    try {
      await mutateAsync({
        taskId,
        file: selectedFile,
        documentCategory,
      });
      onSuccess();
    } catch (err) {
      const apiErr = err as ApiError;
      setValidationError(
        apiErr?.message ?? 'Upload failed. Please try again.'
      );
    }
  };

  const serverErrorMessage = (error as ApiError | null)?.message;
  const displayError = validationError ?? serverErrorMessage;

  return (
    <div className="space-y-4">
      {existingFileUrl && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
          <div className="flex items-center gap-2 truncate">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">
              Previously uploaded:{' '}
              <a
                href={existingFileUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline"
              >
                View Document
              </a>
            </span>
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="doc-category"
          className="block text-sm font-medium text-slate-700"
        >
          Document Type
        </label>
        <select
          id="doc-category"
          value={documentCategory}
          onChange={(e) =>
            setDocumentCategory(e.target.value as DocumentCategory)
          }
          disabled={isPending}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="GOV_ID">Government ID</option>
          <option value="TRANSCRIPT">Senior Secondary Transcript</option>
          <option value="FEE_RECEIPT">Tuition Fee Payment Receipt</option>
        </select>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) validateAndSelect(dropped);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/70'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptedMimeTypes.join(',')}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) validateAndSelect(file);
          }}
        />
        <UploadCloud className="h-8 w-8 text-blue-600" />
        <p className="mt-2 text-sm font-semibold text-slate-800">
          Click to browse or drag and drop
        </p>
        <p className="mt-1 text-xs text-slate-500">
          PDF, JPG, or PNG up to {maxFileSizeMb} MB
        </p>
      </div>

      {selectedFile && (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-5 w-5 shrink-0 text-blue-600" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>
          {!isPending && (
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              aria-label="Remove selected file"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {isPending && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-slate-600">
            <span>Uploading document...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {displayError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      <button
        type="button"
        disabled={!selectedFile || isPending}
        onClick={handleUpload}
        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {isPending ? 'Uploading...' : 'Submit Document for Review'}
      </button>
    </div>
  );
}
