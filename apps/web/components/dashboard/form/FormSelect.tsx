"use client";

import { useState } from "react";

interface FormSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  required?: boolean;
  className?: string;
  selectClassName?: string;
  disabled?: boolean;
  id?: string;
}

export default function FormSelect({
  label,
  value,
  onChange,
  options,
  placeholder = "",
  required = false,
  className = "",
  selectClassName = "",
  disabled = false,
  id,
}: FormSelectProps) {
  const selectId = id || `select-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div className={`form-group ${className}`}>
      <label htmlFor={selectId} className="form-label">{label}{required && " *"}</label>
      <select
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={`select ${selectClassName}`}
        disabled={disabled}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}