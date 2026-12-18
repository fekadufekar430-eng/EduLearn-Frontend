import { UploadCloud, X, Loader2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export default function CourseThumbnailPicker({
  previewUrl = '',
  fileName = '',
  disabled = false,
  uploading = false,
  heightClass = 'h-44',
  onSelect,
  onClear,
}) {
  const toast = useToast();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error('Please select a PNG, JPG, or WebP image.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      toast.error('Thumbnail image must be 5MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onSelect?.({
        file,
        fileName: file.name,
        previewUrl: typeof reader.result === 'string' ? reader.result : '',
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <label
          className={`flex ${heightClass} flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 text-center transition ${
            disabled || uploading
              ? 'cursor-not-allowed opacity-60'
              : 'cursor-pointer hover:border-brand-600 hover:bg-slate-50'
          }`}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
              <span className="text-xs font-medium text-slate-600">Uploading...</span>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="Course thumbnail preview"
              className="h-full w-full rounded-lg object-cover"
            />
          ) : (
            <>
              <UploadCloud className="h-6 w-6 text-slate-400" />
              <span className="mt-1.5 text-xs font-medium text-slate-700">
                Click to upload thumbnail
              </span>
              <span className="mt-0.5 text-[11px] text-slate-400">
                PNG, JPG, or WebP (max 5MB)
              </span>
            </>
          )}

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={disabled || uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {previewUrl && onClear && !disabled && !uploading && (
          <button
            type="button"
            onClick={onClear}
            title="Remove selected image"
            aria-label="Remove selected image"
            className="absolute right-2 top-2 rounded-md border border-slate-200 bg-white/95 p-1 text-slate-600 shadow-xs transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {fileName && (
        <p className="truncate text-[11px] font-medium text-emerald-700">{fileName}</p>
      )}
    </div>
  );
}