"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

const config = {
  rate: { label: "Attendance %", color: "var(--chart-1)" },
} satisfies ChartConfig

export function RateBarChart({
  data,
  height = 260,
}: {
  data: { name: string; rate: number }[]
  height?: number
}) {
  return (
    <ChartContainer config={config} style={{ height }} className="w-full">
      <BarChart
        data={data}
        layout="vertical"
        margin={{ left: 8, right: 16 }}
        barSize={18}
      >
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis
          type="number"
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}%`}
        />
        <YAxis
          type="category"
          dataKey="name"
          tickLine={false}
          axisLine={false}
          width={92}
          tickMargin={6}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Bar dataKey="rate" fill="var(--color-rate)" radius={5} />
      </BarChart>
    </ChartContainer>
  )
}
