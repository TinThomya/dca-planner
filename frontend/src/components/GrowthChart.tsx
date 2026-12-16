import {
  Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { YearRow } from '../api'
import { formatCompact, formatMoney } from '../format'

export function GrowthChart({ data }: { data: YearRow[] }) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} label={{ value: 'Year', position: 'insideBottomRight', offset: -2 }} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={56} />
          <Tooltip
            formatter={(v) => formatMoney(Number(v))}
            labelFormatter={(y) => `Year ${y}`}
          />
          <Legend />
          <Area type="monotone" dataKey="total_value" name="Portfolio value" stroke="var(--value)" fill="var(--value)" fillOpacity={0.15} strokeWidth={2} />
          <Area type="monotone" dataKey="total_principal" name="Principal invested" stroke="var(--principal)" fill="var(--principal)" fillOpacity={0.25} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
