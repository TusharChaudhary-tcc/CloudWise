"use client";

import { CartesianGrid, Legend, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ElasticityHour } from "@/lib/types";

export default function ElasticityChart({ data, fixedInstances }: { data: ElasticityHour[]; fixedInstances: number }) {
  const chartData = data.map((hour) => ({ ...hour, fixed: fixedInstances }));
  return (
    <div className="chart-wrap" role="img" aria-label="24-hour traffic, autoscaling, fixed provisioning, and capacity shortfalls">
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis dataKey="hour" tickFormatter={(hour) => `${String(hour).padStart(2, "0")}:00`} stroke="var(--chart-axis)" tickLine={false} axisLine={false} />
          <YAxis yAxisId="instances" allowDecimals={false} stroke="var(--chart-axis)" tickLine={false} axisLine={false} />
          <YAxis yAxisId="traffic" orientation="right" allowDecimals={false} stroke="var(--chart-axis)" tickLine={false} axisLine={false} />
          <Tooltip
            labelFormatter={(hour) => `Hour ${String(hour).padStart(2, "0")}:00`}
            contentStyle={{ borderRadius: 10, borderColor: "var(--line)", background: "var(--surface)", color: "var(--ink)", boxShadow: "0 8px 24px rgba(18, 35, 51, .1)" }}
          />
          <Legend />
          <Line yAxisId="instances" type="stepAfter" dataKey="available" name="Instances available" stroke="var(--chart-teal)" strokeWidth={3} dot={false} />
          <Line yAxisId="instances" type="stepAfter" dataKey="needed" name="Instances needed" stroke="var(--chart-amber)" strokeWidth={2} dot={false} />
          <Line yAxisId="instances" type="stepAfter" dataKey="fixed" name="Fixed peak provisioning" stroke="var(--chart-fixed)" strokeWidth={2} strokeDasharray="6 4" dot={false} />
          <Line yAxisId="traffic" type="monotone" dataKey="traffic" name="Traffic (RPS)" stroke="var(--chart-traffic)" strokeWidth={2} dot={false} />
          {chartData.filter((hour) => hour.breached).map((hour) => (
            <ReferenceDot key={`breach-${hour.hour}`} x={hour.hour} y={hour.traffic} yAxisId="traffic" r={5} fill="var(--chart-breach)" stroke="var(--surface)" strokeWidth={2} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
