"use client";

import { useEffect, useRef, useState } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

interface Dataset {
  label: string;
  data: number[];
  backgroundColor?: string | string[];
  borderColor?: string;
  yAxisID?: string;
  fill?: boolean;
  tension?: number;
}

interface ChartCardProps {
  title: string;
  type: "bar" | "line" | "doughnut" | "pie" | "polarArea" | "radar";
  labels: string[];
  datasets: Dataset[];
  height?: number;
  showLegend?: boolean;
  showDownload?: boolean;
  showFullscreen?: boolean;
  goalLine?: number;
  goalLabel?: string;
}

const PALETTE = [
  "#10b981", "#3b82f6", "#f59e0b", "#8b5cf6",
  "#ec4899", "#06b6d4", "#f97316", "#84cc16",
  "#6366f1", "#14b8a6", "#f43f5e", "#eab308",
];

export function ChartCard({
  title, type, labels, datasets, height = 300,
  showLegend = true, showDownload = false, showFullscreen = false,
  goalLine, goalLabel,
}: ChartCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prevDataKeyRef = useRef<string>("");

  const dataKey = JSON.stringify({ labels, datasets, type });

  useEffect(() => {
    if (dataKey === prevDataKeyRef.current) return;
    prevDataKeyRef.current = dataKey;

    if (!canvasRef.current) return;
    try {
      if (chartRef.current) chartRef.current.destroy();

      const gridColor = "#f3f4f6";
      const textColor = "#475569";

      const enrichedDatasets = datasets.map((ds, idx) => ({
        ...ds,
        backgroundColor: ds.backgroundColor || (
          type === "doughnut" || type === "pie" || type === "polarArea"
            ? PALETTE.slice(0, datasets[0]?.data?.length || PALETTE.length)
            : PALETTE[idx % PALETTE.length]
        ),
        borderColor: ds.borderColor || PALETTE[idx % PALETTE.length],
        fill: ds.fill ?? (type === "line"),
        tension: ds.tension ?? 0.3,
      }));

      chartRef.current = new Chart(canvasRef.current, {
        type,
        data: { labels, datasets: enrichedDatasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: showLegend,
              position: "bottom",
              labels: { usePointStyle: true, padding: 20, color: textColor },
            },
            tooltip: {
              rtl: true,
              titleAlign: "right",
              bodyAlign: "right",
              footerAlign: "right",
            },
          },
          scales: type === "bar" || type === "line" ? {
            y: {
              beginAtZero: true,
              grid: { color: gridColor },
              ticks: { color: textColor },
            },
            y1: {
              beginAtZero: true,
              position: "right",
              grid: { display: false },
              ticks: { color: textColor },
            },
            x: { grid: { display: false }, ticks: { color: textColor } },
          } : undefined,
        },
        plugins: goalLine ? [{
          id: "goalLine",
          beforeDraw(chart) {
            if (!goalLine) return;
            const { ctx, chartArea, scales } = chart;
            const yScale = scales.y;
            if (!yScale) return;
            const y = yScale.getPixelForValue(goalLine);
            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([6, 4]);
            ctx.strokeStyle = "#f43f5e";
            ctx.lineWidth = 2;
            ctx.moveTo(chartArea.left, y);
            ctx.lineTo(chartArea.right, y);
            ctx.stroke();
            if (goalLabel) {
              ctx.fillStyle = "#f43f5e";
              ctx.font = "11px sans-serif";
              ctx.fillText(goalLabel, chartArea.right - 80, y - 6);
            }
            ctx.restore();
          },
        }] : [],
      });
    } catch (e) {
      setError("فشل تحميل الرسم البياني");
    }
  }, [dataKey]);

  const downloadChart = () => {
    if (!chartRef.current) return;
    const url = chartRef.current.toBase64Image();
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title || "chart"}.png`;
    a.click();
  };

  if (error) {
    return (
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-6" dir="rtl">
        <div className="flex items-center justify-center h-48 text-red-400">
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!labels?.length || !datasets?.some((d) => d.data?.length > 0)) {
    return (
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-6" dir="rtl">
        <h3 className="text-lg font-semibold text-on-surface mb-4">{title}</h3>
        <div className="flex flex-col items-center justify-center h-48 text-on-surface-variant">
          <div className="text-4xl mb-2 opacity-30">📊</div>
          <p className="text-sm">لا توجد بيانات كافية للرسم البياني</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-6 transition-all ${
        isFullscreen ? "fixed inset-4 z-50 overflow-auto" : ""
      }`}
      dir="rtl"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-on-surface">{title}</h3>
        <div className="flex gap-2">
          {showDownload && (
            <button onClick={downloadChart} className="btn btn-ghost btn-sm text-on-surface-variant hover:text-on-surface" title="تحميل الصورة">
              ⬇️
            </button>
          )}
          {showFullscreen && (
            <button onClick={() => setIsFullscreen(!isFullscreen)} className="btn btn-ghost btn-sm text-on-surface-variant hover:text-on-surface" title={isFullscreen ? "تصغير" : "تكبير"}>
              {isFullscreen ? "⤡" : "⤢"}
            </button>
          )}
        </div>
      </div>
      <div style={{ height: `${isFullscreen ? "calc(100vh - 200px)" : `${height}px`}` }}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
