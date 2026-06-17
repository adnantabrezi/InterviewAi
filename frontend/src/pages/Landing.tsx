import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Button } from '../components/ui/button'
import { PageAnim, FadeUp } from '../components/motion'

export default function Landing() {
  const { user } = useAuth()

  return (
    <PageAnim className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-background to-muted p-8 text-center">
      <FadeUp>
        <h1 className="mb-4 text-5xl font-bold tracking-tight">InterviewAI</h1>
      </FadeUp>
      <FadeUp>
        <p className="mb-8 text-xl text-muted-foreground">Practice interviews with AI-powered feedback</p>
      </FadeUp>
      <FadeUp>
        <div className="flex gap-4">
          {user ? (
            <Link to="/dashboard"><Button size="lg">Dashboard</Button></Link>
          ) : (
            <>
              <Link to="/register"><Button size="lg">Get Started</Button></Link>
              <Link to="/login"><Button variant="outline" size="lg">Login</Button></Link>
            </>
          )}
        </div>
      </FadeUp>
      <div className="mt-16 grid gap-8 sm:grid-cols-3">
        {[
          { title: 'Real Questions', desc: 'AI-generated questions tailored to your field' },
          { title: 'Instant Feedback', desc: 'Get evaluated immediately after each answer' },
          { title: 'Track Progress', desc: 'Monitor improvement with detailed analytics' },
        ].map((feat) => (
          <FadeUp key={feat.title}>
            <div className="space-y-2">
              <h3 className="font-semibold">{feat.title}</h3>
              <p className="text-sm text-muted-foreground">{feat.desc}</p>
            </div>
          </FadeUp>
        ))}
      </div>
    </PageAnim>
  )
}
