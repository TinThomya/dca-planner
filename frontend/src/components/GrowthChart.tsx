import {
  Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { YearRow } from '../api'
import { useI18n } from '../i18n'

export function GrowthChart({ data }: { data: YearRow[] }) {
  const { t, formatMoney, formatCompact } = useI18n()
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} label={{ value: t('chartYear'), position: 'insideBottomRight', offset: -2 }} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={56} />
          <Tooltip
            formatter={(v) => formatMoney(Number(v))}
            labelFormatter={(y) => t('chartYearN', { year: String(y) })}
          />
          <Legend />
          <Area type="monotone" dataKey="total_value" name={t('chartValue')} stroke="var(--value)" fill="var(--value)" fillOpacity={0.15} strokeWidth={2} />
          <Area type="monotone" dataKey="total_principal" name={t('chartPrincipal')} stroke="var(--principal)" fill="var(--principal)" fillOpacity={0.25} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
