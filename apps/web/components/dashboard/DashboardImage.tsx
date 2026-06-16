"use client";

import { useState } from "react";
import { MaterialIcon } from "@/components/ui/material-icon";

interface DashboardImageProps {
  src?: string | null;
  alt?: string;
  className?: string;
  icon?: string;
  iconSize?: number;
}

export function DashboardImage({ src, alt = "", className = "w-12 h-12 object-cover rounded-lg", icon = "inventory_2", iconSize = 24 }: DashboardImageProps) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!src || hasError) {
    return (
      <div className={`${className} bg-gray-100 flex items-center justify-center`}>
        <MaterialIcon icon={icon} size={iconSize} className="text-gray-400" />
      </div>
    );
  }

  return (
    <div className={`${className} bg-gray-50 relative`}>
      {!loaded && (
        <div className="absolute inset-0 bg-gray-100 animate-pulse flex items-center justify-center">
          <MaterialIcon icon={icon} size={iconSize} className="text-gray-300" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={`w-full h-full object-cover ${loaded ? "opacity-100" : "opacity-0"}`}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => { setHasError(true); setLoaded(true); }}
      />
    </div>
  );
}
