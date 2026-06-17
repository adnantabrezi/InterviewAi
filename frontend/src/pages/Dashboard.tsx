import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../lib/api'
import { Button } from '../components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { PageAnim, FadeUp, stagger, fadeUp } from '../components/motion'

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => api.get('/analytics').then((r) => r.data),
  })

  if (isLoading) return <div className="text-center text-muted-foreground">Loading...</div>

  return (
    <PageAnim className="space-y-8">
      <FadeUp>
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <Link to="/categories"><Button>Start Interview</Button></Link>
        </div>
      </FadeUp>

      <motion.div initial="hidden" animate="visible" variants={stagger} className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Total Interviews', value: data.totalInterviews },
          { label: 'Average Score', value: data.avgScore },
          { label: 'Best Score', value: data.bestScore },
        ].map((stat, i) => (
          <motion.div key={stat.label} variants={fadeUp}>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader><CardTitle>{stat.label}</CardTitle></CardHeader>
              <CardContent className="text-3xl font-bold">{stat.value}</CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {data.recentInterviews?.length > 0 && (
        <div>
          <FadeUp><h2 className="mb-4 text-xl font-semibold">Recent Interviews</h2></FadeUp>
          <motion.div initial="hidden" animate="visible" variants={stagger} className="space-y-2">
            {data.recentInterviews.map((i: any, idx: number) => (
              <motion.div key={i.id} variants={fadeUp}>
                <Link
                  to={`/report/${i.id}`}
                  className="flex items-center justify-between rounded-lg border bg-card p-4 transition-all hover:bg-muted/50 hover:shadow-sm"
                >
                  <div>
                    <p className="font-medium">{i.category}</p>
                    <p className="text-sm text-muted-foreground">{new Date(i.date).toLocaleDateString()}</p>
                  </div>
                  <Badge variant={i.score >= 7 ? 'default' : i.score >= 4 ? 'secondary' : 'destructive'}>{i.score}</Badge>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      )}

      {data.totalInterviews === 0 && (
        <FadeUp>
          <Card><CardContent className="py-12 text-center text-muted-foreground">No interviews yet. Start your first one!</CardContent></Card>
        </FadeUp>
      )}
    </PageAnim>
  )
}
