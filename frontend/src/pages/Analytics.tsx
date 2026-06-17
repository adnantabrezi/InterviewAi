import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { motion } from 'framer-motion'
import api from '../lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card'
import { PageAnim, FadeUp, stagger, fadeUp } from '../components/motion'

export default function Analytics() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => api.get('/analytics').then((r) => r.data),
  })

  if (isLoading) return <div className="text-center text-muted-foreground">Loading...</div>

  return (
    <PageAnim className="space-y-8">
      <FadeUp>
        <h1 className="text-3xl font-bold">Analytics</h1>
      </FadeUp>

      <motion.div initial="hidden" animate="visible" variants={stagger} className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Total', value: data.totalInterviews },
          { label: 'Average', value: data.avgScore },
          { label: 'Best', value: data.bestScore },
        ].map((stat) => (
          <motion.div key={stat.label} variants={fadeUp}>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader><CardTitle>{stat.label}</CardTitle></CardHeader>
              <CardContent className="text-3xl font-bold">{stat.value}</CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {data.categoryPerformance?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <CardHeader><CardTitle>Category Performance</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.categoryPerformance}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis domain={[0, 10]} />
                  <Tooltip />
                  <Bar dataKey="average" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {data.weeklyActivity?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <CardHeader><CardTitle>Weekly Activity</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={data.weeklyActivity}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: 'hsl(var(--primary))' }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {data.totalInterviews === 0 && (
        <FadeUp>
          <Card><CardContent className="py-12 text-center text-muted-foreground">Complete some interviews to see analytics</CardContent></Card>
        </FadeUp>
      )}
    </PageAnim>
  )
}
