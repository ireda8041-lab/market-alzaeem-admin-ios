"use client";

import { useState, FormEvent } from "react";

type FormStatus = "idle" | "submitting" | "success" | "error";

interface FieldError {
  field: string;
  message: string;
}

export default function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [serverMsg, setServerMsg] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrors([]);
    setServerMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.errors) {
          setErrors(data.errors);
        }
        setServerMsg(data.message || "حدث خطأ");
        setStatus("error");
        return;
      }

      setStatus("success");
      setServerMsg(data.message || "تم الإرسال بنجاح");
      setName(""); setPhone(""); setEmail(""); setSubject(""); setMessage("");
    } catch {
      setServerMsg("فشل الاتصال بالخادم");
      setStatus("error");
    }
  }

  function getFieldError(field: string): string | undefined {
    return errors.find((e) => e.field === field)?.message;
  }

  if (status === "success") {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">تم إرسال رسالتك بنجاح! 🎉</h3>
        <p className="text-gray-600 mb-6">{serverMsg}</p>
        <button onClick={() => setStatus("idle")} className="px-6 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors">
          إرسال رسالة أخرى
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="contact-name" className="block text-sm font-medium text-gray-700 mb-1">
          الاسم <span className="text-red-500">*</span>
        </label>
        <input
          id="contact-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`w-full px-4 py-3 rounded-xl border ${getFieldError("name") ? "border-red-300 ring-2 ring-red-200" : "border-gray-200"} focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all text-gray-900`}
          placeholder="الاسم كامل"
          required
          aria-describedby={getFieldError("name") ? "name-error" : undefined}
        />
        {getFieldError("name") && <p id="name-error" className="mt-1 text-sm text-red-600">{getFieldError("name")}</p>}
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="contact-phone" className="block text-sm font-medium text-gray-700 mb-1">رقم الهاتف</label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={`w-full px-4 py-3 rounded-xl border ${getFieldError("phone") ? "border-red-300 ring-2 ring-red-200" : "border-gray-200"} focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all text-gray-900`}
            placeholder="01xxxxxxxxx"
            aria-describedby={getFieldError("phone") ? "phone-error" : undefined}
          />
          {getFieldError("phone") && <p id="phone-error" className="mt-1 text-sm text-red-600">{getFieldError("phone")}</p>}
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full px-4 py-3 rounded-xl border ${getFieldError("email") ? "border-red-300 ring-2 ring-red-200" : "border-gray-200"} focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all text-gray-900`}
            placeholder="example@email.com"
            aria-describedby={getFieldError("email") ? "email-error" : undefined}
          />
          {getFieldError("email") && <p id="email-error" className="mt-1 text-sm text-red-600">{getFieldError("email")}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-sm font-medium text-gray-700 mb-1">الموضوع</label>
        <input
          id="contact-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all text-gray-900"
          placeholder="عنوان الرسالة"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium text-gray-700 mb-1">
          الرسالة <span className="text-red-500">*</span>
        </label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          className={`w-full px-4 py-3 rounded-xl border ${getFieldError("message") ? "border-red-300 ring-2 ring-red-200" : "border-gray-200"} focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all text-gray-900 resize-y`}
          placeholder="اكتب رسالتك هنا..."
          required
          aria-describedby={getFieldError("message") ? "message-error" : undefined}
        />
        {getFieldError("message") && <p id="message-error" className="mt-1 text-sm text-red-600">{getFieldError("message")}</p>}
      </div>

      {serverMsg && status === "error" && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm" role="alert">{serverMsg}</div>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full py-3 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
      >
        {status === "submitting" ? (
          <>
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            جاري الإرسال...
          </>
        ) : "إرسال الرسالة"}
      </button>
    </form>
  );
}
