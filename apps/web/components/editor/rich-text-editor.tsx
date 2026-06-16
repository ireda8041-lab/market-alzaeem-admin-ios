"use client";

import { useRef, useCallback } from "react";
import DOMPurify from "dompurify";
import { authFetch } from "@/lib/auth-client";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export function RichTextEditor({ value, onChange, placeholder = "اكتب المحتوى هنا...", minHeight = 300 }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const exec = useCallback((cmd: string, val?: string) => {
    document.execCommand(cmd, false, val);
    editorRef.current?.focus();
    onChange(editorRef.current?.innerHTML || "");
  }, [onChange]);

  const handleInput = useCallback(() => {
    onChange(editorRef.current?.innerHTML || "");
  }, [onChange]);

  const insertImage = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "blog");
    try {
      const res = await authFetch("/api/uploads", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.data?.url) {
        exec("insertImage", data.data.url);
      }
    } catch (error) {
      console.error("Upload failed", error);
    }
    e.target.value = "";
  }, [exec]);

  const insertLink = useCallback(() => {
    const url = prompt("الرابط:");
    if (url) exec("createLink", url);
  }, [exec]);

  const toolbar = [
    { label: "عريض", cmd: "bold", icon: "B" },
    { label: "مائل", cmd: "italic", icon: "I" },
    { label: "تسطير", cmd: "underline", icon: "U" },
    { label: "عنوان 1", cmd: "formatBlock", val: "h2" },
    { label: "عنوان 2", cmd: "formatBlock", val: "h3" },
    { label: "فقرة", cmd: "formatBlock", val: "p" },
    { label: "قائمة مرقمة", cmd: "insertOrderedList" },
    { label: "قائمة نقطية", cmd: "insertUnorderedList" },
    { label: "اقتباس", cmd: "formatBlock", val: "blockquote" },
    { label: "صورة", action: insertImage, icon: "🖼" },
    { label: "رابط", action: insertLink, icon: "🔗" },
  ];

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap gap-0.5 p-2 bg-gray-50 border-b border-gray-200">
        {toolbar.map((t) => (
          <button
            key={t.label}
            type="button"
            title={t.label}
            onClick={() => { if (t.action) t.action(); else exec(t.cmd, t.val); }}
            className="px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-white hover:text-gray-800 hover:shadow-sm rounded-lg transition-all"
          >
            {t.icon || t.label}
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(value) }}
        className="prose prose-sm max-w-none p-4 focus:outline-none text-right"
        style={{ minHeight: `${minHeight}px`, direction: "rtl" }}
        data-placeholder={placeholder}
      />
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
    </div>
  );
}