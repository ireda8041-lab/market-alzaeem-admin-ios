"use client";

import { useState, useRef } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

interface ImageUploadProps {
  currentImage?: string | null;
  onUpload: (url: string) => void;
  folder?: string;
  label?: string;
}

export default function ImageUpload({ currentImage, onUpload, folder = "products", label = "صورة المنتج" }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentImage || null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { addToast } = useToast();

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) { addToast("يرجى اختيار صورة فقط", "error"); return; }
    if (file.size > 10 * 1024 * 1024) { addToast("حجم الصورة يجب أن يكون أقل من 10 ميجابايت", "error"); return; }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const res = await authFetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        const url = data.data.url || data.data.imageUrl;
        setPreview(url);
        onUpload(url);
      } else {
        addToast(data.message || "فشل رفع الصورة", "error");
      }
    } catch {
      addToast("فشل رفع الصورة", "error");
    }
    setUploading(false);
  }

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div
        className={`relative border-2 border-dashed rounded-xl p-4 text-center transition-all cursor-pointer
          ${dragOver ? "border-emerald-400 bg-emerald-50" : "border-gray-200 hover:border-emerald-300 hover:bg-gray-50"}
          ${uploading ? "opacity-60 pointer-events-none" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
        onClick={() => inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" accept="image/*" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />

        {uploading ? (
          <div className="py-6">
            <div className="spinner mx-auto mb-2"></div>
            <p className="text-sm text-gray-500">جاري الرفع...</p>
          </div>
        ) : preview ? (
          <div className="relative group">
            <DashboardImage src={preview} alt="معاينة" className="max-h-40 mx-auto rounded-lg" icon="image" />
            <div className="absolute inset-0 bg-black/40 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-white text-sm font-medium">اضغط لتغيير الصورة</span>
            </div>
          </div>
        ) : (
          <div className="py-6">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-gray-300 mb-2">
              <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" />
            </svg>
            <p className="text-sm text-gray-500">اسحب الصورة أو اضغط للرفع</p>
            <p className="text-xs text-gray-400 mt-1">صيغ الصور المدعومة - حد أقصى 10MB</p>
          </div>
        )}
      </div>
    </div>
  );
}
