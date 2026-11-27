"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getTypeColorVar } from "@/components/ui/type-badge";
import type { SpeedRow } from "./calc";

interface SpeedTierChartProps {
  rows: SpeedRow[];
}

interface Dimensions {
  width: number;
  height: number;
}

/**
 * Tracks the container box with a ResizeObserver. Rendering the chart only
 * after the first valid measurement eliminates Recharts' `width(-1) height(-1)`
 * warning, which `ResponsiveContainer` fires on its own initial render pass
 * before its internal `useLayoutEffect` measures dimensions.
 */
function useContainerSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Dimensions | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) =>
          prev && prev.width === rect.width && prev.height === rect.height
            ? prev
            : { width: rect.width, height: rect.height },
        );
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

export default function SpeedTierChart({ rows }: SpeedTierChartProps) {
  const chartHeight = Math.max(rows.length * 28, 260);
  const [ref, size] = useContainerSize();

  return (
    <div
      ref={ref}
      style={{ height: chartHeight, minWidth: 0 }}
      className="w-full"
    >
      {size ? (
        <BarChart
          width={size.width}
          height={size.height}
          data={rows}
          layout="vertical"
          margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
          barCategoryGap={4}
        >
          <CartesianGrid
            strokeDasharray="0"
            horizontal={false}
            stroke="var(--line)"
          />
          <XAxis
            type="number"
            stroke="var(--mute)"
            tick={{
              fontSize: 12,
              fill: "var(--mute)",
              fontFamily: "var(--font-geist-mono)",
            }}
            tickLine={false}
            axisLine={{ stroke: "var(--line)" }}
          />
          <YAxis
            dataKey="displayName"
            type="category"
            stroke="var(--mute)"
            tick={{
              fontSize: 12,
              fill: "var(--ink)",
              fontFamily: "var(--font-geist-sans)",
            }}
            tickLine={false}
            axisLine={{ stroke: "var(--line)" }}
            width={156}
          />
          <Tooltip
            cursor={{ fill: "rgba(0, 0, 0, 0.03)" }}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--line-strong)",
              borderRadius: 12,
              fontSize: 13,
              fontFamily: "var(--font-geist-sans)",
              color: "var(--ink)",
            }}
            labelStyle={{ color: "var(--ink)" }}
            itemStyle={{ color: "var(--ink)" }}
            formatter={(value, _name, item) => {
              const payload = (item as { payload?: SpeedRow })?.payload;
              const note = payload?.note ?? "";
              return [`${String(value)} Speed`, note];
            }}
          />
          <Bar dataKey="speed" radius={[0, 6, 6, 0]} isAnimationActive={false}>
            {rows.map((row) => {
              const color =
                row.origin === "team"
                  ? "var(--fill)"
                  : getTypeColorVar(row.types[0]);
              return (
                <Cell
                  key={row.id}
                  fill={color}
                  opacity={row.origin === "team" ? 1 : 0.55}
                />
              );
            })}
          </Bar>
        </BarChart>
      ) : null}
    </div>
  );
}
