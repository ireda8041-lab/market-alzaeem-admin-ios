"use client";

import { useState } from "react";

interface FormInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  inputClassName?: string;
  disabled?: boolean;
  id?: string;
}

export default function FormInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
  className = "",
  inputClassName = "",
  disabled = false,
  id,
}: FormInputProps) {
  const inputId = id || `input-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div className={`form-group ${className}`}>
      <label htmlFor={inputId} className="form-label">{label}{required && " *"}</label>
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className={`input ${inputClassName}`}
        disabled={disabled}
      />
    </div>
  );
}