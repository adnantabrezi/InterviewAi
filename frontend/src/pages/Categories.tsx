import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card'
import { PageAnim, FadeUp, stagger, fadeUp } from '../components/motion'
import { toast } from 'sonner'

export default function Categories() {
  const navigate = useNavigate()
  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then((r) => r.data),
  })

  const startMutation = useMutation({
    mutationFn: (categoryId: string) => api.post('/interviews/start', { categoryId }).then((r) => r.data),
    onSuccess: (data) => navigate(`/interview/${data.interview.id}`),
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed to start interview'),
  })

  if (isLoading) return <div className="text-center text-muted-foreground">Loading...</div>

  return (
    <PageAnim className="space-y-8">
      <FadeUp>
        <h1 className="text-3xl font-bold">Select Category</h1>
      </FadeUp>
      <motion.div initial="hidden" animate="visible" variants={stagger} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {categories?.map((cat: any) => (
          <motion.div key={cat.id} variants={fadeUp}>
            <Card
              className="cursor-pointer transition-all hover:scale-[1.02] hover:shadow-md active:scale-[0.98]"
              onClick={() => startMutation.mutate(cat.id)}
            >
              <CardHeader><CardTitle>{cat.name}</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground">{cat.description}</p></CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    </PageAnim>
  )
}
