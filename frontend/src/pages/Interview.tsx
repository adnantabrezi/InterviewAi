import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../lib/api'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { PageAnim, FadeUp } from '../components/motion'
import { toast } from 'sonner'
import { Bot, User, Send, Sparkles, Clock } from 'lucide-react'

export default function Interview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [answer, setAnswer] = useState('')
  const [submittedAnswer, setSubmittedAnswer] = useState('')
  const [feedback, setFeedback] = useState<{ text: string; score: number } | null>(null)

  const chatContainerRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: interview, isLoading, refetch } = useQuery({
    queryKey: ['interview', id],
    queryFn: () => api.get(`/interviews/${id}`).then((r) => r.data),
  })

  const answerMutation = useMutation({
    mutationFn: ({ questionId, answerText }: { questionId: string; answerText: string }) =>
      api.post('/interviews/answer', { questionId, answerText }).then((r) => r.data),
    onSuccess: (data) => {
      setFeedback({ text: data.feedback, score: data.score })
      if (data.completed) {
        setTimeout(() => navigate(`/report/${id}`), 3000)
      } else {
        setTimeout(() => {
          setFeedback(null)
          setSubmittedAnswer('')
          refetch()
        }, 3000)
      }
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Something went wrong'),
  })

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [interview?.questions?.length, feedback, answerMutation.isPending])

  if (isLoading) return <div className="text-center text-muted-foreground">Loading...</div>

  const unanswered = interview?.questions?.filter((q: any) => !q.answer)
  const currentQuestion = unanswered?.[0]
  const questionNumber = (interview?.questions?.length || 0) - (unanswered?.length || 0) + 1
  const totalQuestions = interview?.questions?.length || 0

  const handleSubmit = () => {
    if (!answer.trim() || answerMutation.isPending) return
    const textToSubmit = answer.trim()
    setSubmittedAnswer(textToSubmit)
    setAnswer('')
    answerMutation.mutate({ questionId: currentQuestion.id, answerText: textToSubmit })
  }

  // Construct chat message timeline from DB questions & answers
  const history: any[] = []
  interview?.questions?.forEach((q: any) => {
    // 1. AI Question
    history.push({
      id: `q-${q.id}`,
      type: 'ai-question',
      text: q.questionText,
      difficulty: q.difficulty,
    })

    // 2. Candidate Answer (if exists)
    if (q.answer) {
      history.push({
        id: `a-${q.id}`,
        type: 'candidate-answer',
        text: q.answer.answerText,
      })
      // 3. AI Feedback/Critique
      history.push({
        id: `f-${q.id}`,
        type: 'ai-feedback',
        text: q.answer.feedback,
        score: q.answer.score,
      })
    } else if (feedback && currentQuestion?.id === q.id) {
      // If the question is currently showing the temporary feedback
      history.push({
        id: `a-temp-${q.id}`,
        type: 'candidate-answer',
        text: submittedAnswer,
      })
      history.push({
        id: `f-temp-${q.id}`,
        type: 'ai-feedback',
        text: feedback.text,
        score: feedback.score,
      })
    } else if (answerMutation.isPending && currentQuestion?.id === q.id) {
      // If waiting for backend response, show optimistic candidate answer
      history.push({
        id: `a-pending-${q.id}`,
        type: 'candidate-answer',
        text: submittedAnswer,
      })
    }
  })

  return (
    <PageAnim className="mx-auto max-w-5xl flex flex-col h-[calc(100vh-120px)] space-y-6">
      {/* Pinned Header */}
      <FadeUp>
        <div className="flex items-center justify-between border-b pb-5">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              {interview?.category?.name} Interview
            </h1>
            <p className="text-sm text-muted-foreground">
              Adaptive AI Interview Simulator
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="flex items-center gap-1 text-xs px-2.5 py-1">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              Question {Math.min(questionNumber, totalQuestions || 10)} of {totalQuestions || 10}
            </Badge>
            <Badge variant="secondary" className="capitalize text-xs">
              {interview?.status?.replace('_', ' ')}
            </Badge>
          </div>
        </div>
      </FadeUp>

      {/* Chat Message Thread */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto pr-2 space-y-6 scrollbar-thin scrollbar-thumb-muted"
      >
        {/* Welcome Message */}
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-lg border bg-muted shadow-sm">
            <Bot className="h-6 w-6 text-primary" />
          </div>
          <div className="rounded-xl bg-muted/50 px-5 py-4 text-lg text-foreground max-w-[90%]">
            Hello! I am your AI Interviewer. I will ask you questions one by one. I will adapt the difficulty of subsequent questions based on your performance. Let's begin!
          </div>
        </div>

        {/* Map through history */}
        <AnimatePresence initial={false}>
          {history.map((msg) => {
            if (msg.type === 'ai-question') {
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-4"
                >
                  <div className="flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-lg border bg-primary/10 shadow-sm">
                    <Bot className="h-6 w-6 text-primary" />
                  </div>
                  <div className="space-y-1.5 max-w-[90%]">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-foreground">AI Recruiter</span>
                      <Badge variant="outline" className="text-xs uppercase px-2 py-0.5">
                        {msg.difficulty}
                      </Badge>
                    </div>
                    <div className="rounded-xl bg-card border px-5 py-3.5 text-lg text-foreground shadow-sm">
                      {msg.text}
                    </div>
                  </div>
                </motion.div>
              )
            }

            if (msg.type === 'candidate-answer') {
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start justify-end gap-4"
                >
                  <div className="space-y-1.5 max-w-[90%] text-right">
                    <div className="text-sm font-semibold text-foreground">You</div>
                    <div className="rounded-xl bg-primary text-primary-foreground px-5 py-3.5 text-lg text-left shadow-sm inline-block">
                      {msg.text}
                    </div>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-lg border bg-primary text-primary-foreground shadow-sm">
                    <User className="h-6 w-6" />
                  </div>
                </motion.div>
              )
            }

            if (msg.type === 'ai-feedback') {
              const score = msg.score
              const badgeVariant = score >= 7 ? 'default' : score >= 4 ? 'secondary' : 'destructive'
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-start gap-4"
                >
                  <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg border bg-amber-50 dark:bg-amber-950/20 text-amber-500 shadow-sm">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="space-y-2 max-w-[90%]">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">Live Critique</span>
                      <Badge variant={badgeVariant} className="text-xs px-2 py-0.5 font-bold">
                        Score: {score}/10
                      </Badge>
                    </div>
                    <div className="rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-900 bg-amber-50/20 dark:bg-amber-950/5 p-4 text-base text-muted-foreground shadow-sm">
                      {msg.text}
                    </div>
                  </div>
                </motion.div>
              )
            }

            return null
          })}
        </AnimatePresence>

        {/* AI is thinking/generating typing indicator */}
        {answerMutation.isPending && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-start gap-4"
          >
            <div className="flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-lg border bg-muted shadow-sm">
              <Bot className="h-6 w-6 text-primary" />
            </div>
            <div className="rounded-xl bg-card border px-5 py-4 text-lg text-foreground shadow-sm">
              <div className="flex space-x-2 items-center h-5">
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Panel */}
      {currentQuestion && (
        <FadeUp>
          <div className="border-t pt-5 bg-background">
            <div className="relative rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring shadow-sm">
              <textarea
                className="min-h-[90px] w-full resize-none bg-transparent px-5 py-4 text-lg focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder={`Answer question ${questionNumber}...`}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                disabled={answerMutation.isPending || !!feedback}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSubmit()
                  }
                }}
              />
              <div className="flex items-center justify-between border-t px-4 py-3 bg-muted/30">
                <span className="text-xs text-muted-foreground">
                  Press Enter to submit, Shift + Enter for new line
                </span>
                <Button
                  disabled={!answer.trim() || answerMutation.isPending || !!feedback}
                  onClick={handleSubmit}
                  className="gap-2"
                >
                  Submit Answer
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </FadeUp>
      )}

      {/* Final Completion State */}
      {!feedback && !currentQuestion && (
        <div className="text-center py-8 bg-muted/20 border border-dashed rounded-xl">
          <Sparkles className="h-8 w-8 text-primary mx-auto mb-3 animate-spin" />
          <p className="text-lg font-medium">Evaluating and compiling your final report...</p>
          <p className="text-sm text-muted-foreground mt-1">You will be redirected automatically in a moment.</p>
        </div>
      )}
    </PageAnim>
  )
}
