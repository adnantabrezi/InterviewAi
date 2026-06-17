import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../lib/api'
import { Badge } from '../components/ui/badge'
import { PageAnim, FadeUp, stagger, fadeUp } from '../components/motion'

export default function History() {
  const { data, isLoading } = useQuery({
    queryKey: ['history'],
    queryFn: () => api.get('/interviews/history').then((r) => r.data),
  })

  if (isLoading) return <div className="text-center text-muted-foreground">Loading...</div>

  return (
    <PageAnim className="space-y-6">
      <FadeUp>
        <h1 className="text-3xl font-bold">History</h1>
      </FadeUp>
      {data?.length === 0 ? (
        <FadeUp>
          <p className="text-center text-muted-foreground">No interviews yet</p>
        </FadeUp>
      ) : (
        <motion.div initial="hidden" animate="visible" variants={stagger} className="space-y-2">
          {data?.map((i: any) => (
            <motion.div key={i.id} variants={fadeUp}>
              <Link
                to={i.status === 'completed' ? `/report/${i.id}` : `/interview/${i.id}`}
                className="flex items-center justify-between rounded-lg border bg-card p-4 transition-all hover:bg-muted/50 hover:shadow-sm"
              >
                <div>
                  <p className="font-medium">{i.category?.name}</p>
                  <p className="text-sm text-muted-foreground">{new Date(i.startedAt).toLocaleDateString()} - {i.questions?.length} questions</p>
                </div>
                <div className="flex items-center gap-3">
                  {i.status === 'in_progress' ? (
                    <Badge variant="outline" className="border-blue-500 text-blue-500 bg-blue-50/50 dark:bg-blue-950/20 animate-pulse font-semibold">
                      Resume
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Completed</Badge>
                  )}
                  {i.overallScore != null && (
                    <Badge variant={i.overallScore >= 7 ? 'default' : i.overallScore >= 4 ? 'secondary' : 'destructive'}>
                      {i.overallScore}/10
                    </Badge>
                  )}
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      )}
    </PageAnim>
  )
}
