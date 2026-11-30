"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Funnel, FunnelChart, LabelList, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Series colours are fixed hex values that read well on both light and dark backgrounds.
export const PALETTE = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6", "#64748b"];
const tick = { style: { fill: "hsl(var(--muted-foreground))", fontSize: 12 } };
const tip = { contentStyle: { background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))", fontSize: 13 }, cursor: { fill: "rgba(99,102,241,0.08)" } };
type Row = { label: string; value: number };

export function TrendChart({ data }: { data: { label: string; value: number }[] }) {
  return (
    <div role="img" aria-label="Line chart of leads over time. A table version follows.">
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
          <defs><linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={PALETTE[0]} stopOpacity={0.35} /><stop offset="100%" stopColor={PALETTE[0]} stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
          <XAxis dataKey="label" tick={tick} tickLine={false} minTickGap={24} /><YAxis allowDecimals={false} tick={tick} tickLine={false} axisLine={false} />
          <Tooltip {...tip} formatter={(v: number) => [v, "Leads"]} />
          <Area type="monotone" dataKey="value" stroke={PALETTE[0]} strokeWidth={2} fill="url(#trendFill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Donut({ data, name }: { data: Row[]; name: string }) {
  return (
    <div role="img" aria-label={`Donut chart of ${name}. A table version follows.`}>
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="label" innerRadius={55} outerRadius={90} paddingAngle={2} isAnimationActive={false}>
            {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
          </Pie>
          <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBar({ data, name }: { data: Row[]; name: string }) {
  return (
    <div role="img" aria-label={`Bar chart of ${name}. A table version follows.`}>
      <ResponsiveContainer width="100%" height={Math.max(180, data.length * 38 + 30)}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={tick} tickLine={false} /><YAxis type="category" dataKey="label" width={130} tick={tick} tickLine={false} axisLine={false} />
          <Tooltip {...tip} formatter={(v: number) => [v, "Leads"]} />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>{data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}</Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FunnelViz({ stages }: { stages: { stage: string; count: number }[] }) {
  const data = stages.map((s, i) => ({ name: s.stage, value: s.count, fill: PALETTE[i % PALETTE.length] }));
  return (
    <div role="img" aria-label="Funnel chart of leads by pipeline stage. A table version follows.">
      <ResponsiveContainer width="100%" height={280}>
        <FunnelChart>
          <Tooltip {...tip} />
          <Funnel dataKey="value" nameKey="name" data={data} isAnimationActive={false}>
            <LabelList position="inside" fill="#fff" stroke="none" dataKey="name" style={{ fontSize: 12, fontWeight: 600 }} />
          </Funnel>
        </FunnelChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MoneyBars({ data, currency }: { data: { label: string; invoiced: number; collected: number }[]; currency: string }) {
  const compact = (n: number) => new Intl.NumberFormat("en", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(n / 100);
  const full = (n: number) => new Intl.NumberFormat("en", { style: "currency", currency }).format(n / 100);
  return (
    <div role="img" aria-label={`Bar chart of invoiced and collected revenue by month in ${currency}. A table version follows.`}>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" vertical={false} />
          <XAxis dataKey="label" tick={tick} tickLine={false} /><YAxis tickFormatter={compact} tick={tick} tickLine={false} axisLine={false} width={64} />
          <Tooltip {...tip} formatter={(v: number, n: string) => [full(v), n === "invoiced" ? "Invoiced" : "Collected"]} /><Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => (v === "invoiced" ? "Invoiced" : "Collected")} />
          <Bar dataKey="invoiced" fill={PALETTE[0]} radius={[4, 4, 0, 0]} isAnimationActive={false} /><Bar dataKey="collected" fill={PALETTE[2]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
