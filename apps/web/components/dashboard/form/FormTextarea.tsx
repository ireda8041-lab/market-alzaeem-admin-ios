"use client";

import { useState } from "react";

interface FormTextareaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  textareaClassName?: string;
  rows?: number;
  disabled?: boolean;
  id?: string;
}

export default function FormTextarea({
  label,
  value,
  onChange,
  placeholder = "",
  required = false,
  className = "",
  textareaClassName = "",
  rows = 2,
  disabled = false,
  id,
}: FormTextareaProps) {
  const textareaId = id || `textarea-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div className={`form-group ${className}`}>
      <label htmlFor={textareaId} className="form-label">{label}{required && " *"}</label>
      <textarea
        id={textareaId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className={`textarea ${textareaClassName}`}
        rows={rows}
        disabled={disabled}
      />
    </div>
  );
}