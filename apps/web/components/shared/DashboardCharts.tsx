"use client";

import { useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

function useChart(canvasId: string, config: () => { type: string; data: any; options?: any } | null) {
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const cfg = config();
    if (!cfg) return;

    const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
    if (!canvas) return;

    if (chartRef.current) chartRef.current.destroy();

    chartRef.current = new Chart(canvas, cfg as any);

    return () => {
      if (chartRef.current) chartRef.current.destroy();
    };
  }, [canvasId, config]);

  return chartRef;
}

export function DailySalesChart({ labels, revenue }: { labels: string[]; revenue: number[] }) {
  useChart("dailySalesChart", () => ({
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "المبيعات",
        data: revenue,
        backgroundColor: "rgba(5, 150, 105, 0.6)",
        borderColor: "#059669",
        borderWidth: 1,
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: "rgba(0,0,0,0.05)" }, ticks: { callback: (v: any) => v.toLocaleString("ar-EG") } },
        x: { grid: { display: false } },
      },
    },
  }));

  return <canvas id="dailySalesChart" />;
}

export function StatusDonutChart({ labels, data }: { labels: string[]; data: number[] }) {
  const colors = ["#f59e0b", "#3b82f6", "#8b5cf6", "#0d9488", "#a855f7", "#059669", "#ef4444", "#ef4444", "#ea580c"];

  useChart("statusDonutChart", () => ({
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.slice(0, data.length),
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { font: { size: 11 }, padding: 12, usePointStyle: true },
        },
      },
      cutout: "65%",
    },
  }));

  return <canvas id="statusDonutChart" />;
}

export function PaymentChart({ labels, data }: { labels: string[]; data: number[] }) {
  const colors = ["#059669", "#3b82f6", "#8b5cf6", "#f59e0b", "#6b7280"];

  useChart("paymentChart", () => ({
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "الإيرادات",
        data,
        backgroundColor: colors.slice(0, data.length),
        borderRadius: 4,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, grid: { color: "rgba(0,0,0,0.05)" }, ticks: { callback: (v: any) => v.toLocaleString("ar-EG") } },
        y: { grid: { display: false } },
      },
    },
  }));

  return <canvas id="paymentChart" />;
}
