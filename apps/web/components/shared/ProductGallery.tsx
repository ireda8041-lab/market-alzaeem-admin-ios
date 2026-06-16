"use client";

import { useState } from "react";
import Image from "next/image";

interface ProductGalleryProps {
  images: { url: string; alt?: string | null }[];
  productName: string;
}

export default function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (images.length === 0) {
    return (
      <div className="bg-gray-50 rounded-2xl aspect-square flex items-center justify-center border border-gray-100">
        <span className="text-6xl text-gray-300">📦</span>
      </div>
    );
  }

  return (
    <>
      <div
        className="bg-gray-50 rounded-2xl overflow-hidden aspect-square flex items-center justify-center border border-gray-100 cursor-zoom-in"
        onClick={() => setLightboxOpen(true)}
      >
        <Image
          src={images[selectedIndex].url}
          alt={images[selectedIndex].alt || productName}
          width={600}
          height={600}
          className="w-full h-full object-contain p-8 hover:scale-105 transition-transform duration-300"
        />
      </div>

      {images.length > 1 && (
        <div className="flex gap-3 mt-4">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setSelectedIndex(i)}
              className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                i === selectedIndex ? "border-emerald-500 ring-2 ring-emerald-100" : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <Image
                src={img.url}
                alt={img.alt || `${productName} - ${i + 1}`}
                width={80}
                height={80}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 left-4 text-white/80 hover:text-white z-10"
            aria-label="إغلاق"
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div className="relative max-w-3xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
            <Image
              src={images[selectedIndex].url}
              alt={images[selectedIndex].alt || productName}
              width={1200}
              height={1200}
              className="w-full h-full object-contain max-h-[85vh]"
            />

            {images.length > 1 && (
              <>
                <button
                  onClick={() => setSelectedIndex((i) => (i - 1 + images.length) % images.length)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-colors"
                  aria-label="السابق"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>
                </button>
                <button
                  onClick={() => setSelectedIndex((i) => (i + 1) % images.length)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-colors"
                  aria-label="التالي"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
                </button>

                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedIndex(i)}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        i === selectedIndex ? "bg-white w-6" : "bg-white/50 hover:bg-white/80"
                      }`}
                      aria-label={`الصورة ${i + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
