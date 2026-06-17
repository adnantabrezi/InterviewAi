import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import api from '../lib/api'
import { Button } from '../components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card'
import { PageAnim, FadeUp, ScaleIn, stagger, fadeUp } from '../components/motion'
import { motion } from 'framer-motion'

export default function Report() {
  const { id } = useParams()
  const { data, isLoading } = useQuery({
    queryKey: ['report', id],
    queryFn: () => api.get(`/interviews/report/${id}`).then((r) => r.data),
  })

  if (isLoading) return <div className="text-center text-muted-foreground">Loading...</div>
  if (!data) return <div className="text-center text-muted-foreground">Report not found</div>

  return (
    <PageAnim className="mx-auto max-w-2xl space-y-6">
      <FadeUp>
        <h1 className="text-3xl font-bold">Interview Report</h1>
        <p className="text-muted-foreground">{data.interview.category} - {new Date(data.interview.startedAt).toLocaleDateString()}</p>
      </FadeUp>

      <ScaleIn>
        <div className="rounded-lg bg-primary/10 p-8 text-center">
          <div className="text-6xl font-bold text-primary">{data.overallScore}</div>
          <p className="mt-2 text-muted-foreground">/ 10</p>
        </div>
      </ScaleIn>

      <motion.div initial="hidden" animate="visible" variants={stagger} className="space-y-4">
        {[
          { title: 'Strengths', items: data.strengths },
          { title: 'Weaknesses', items: data.weaknesses },
          { title: 'Recommendations', items: data.recommendations },
        ].map((section) => (
          <motion.div key={section.title} variants={fadeUp}>
            <Card>
              <CardHeader><CardTitle>{section.title}</CardTitle></CardHeader>
              <CardContent>
                <ul className="list-disc pl-4 space-y-1">
                  {section.items?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        ))}

        <motion.div variants={fadeUp}>
          <Card>
            <CardHeader><CardTitle>Hiring Readiness</CardTitle></CardHeader>
            <CardContent><p className="text-lg font-medium">{data.hiringReadiness}</p></CardContent>
          </Card>
        </motion.div>
      </motion.div>

      <FadeUp>
        <div className="flex gap-4">
          <Link to="/dashboard"><Button>Dashboard</Button></Link>
          <Link to="/categories"><Button variant="outline">New Interview</Button></Link>
        </div>
      </FadeUp>
    </PageAnim>
  )
}
