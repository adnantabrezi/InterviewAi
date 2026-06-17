import { Outlet, Navigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { LayoutDashboard, ListTodo, BarChart3, History, LogOut } from 'lucide-react'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/categories', label: 'Categories', icon: ListTodo },
  { to: '/history', label: 'History', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
]

export default function Layout() {
  const { user, isLoading, logout } = useAuth()
  const { pathname } = useLocation()

  if (isLoading) return <div className="flex h-screen items-center justify-center text-muted-foreground">Loading...</div>
  if (!user) return <Navigate to="/login" />

  return (
    <div className="flex min-h-screen bg-background">
      <nav className="flex w-64 flex-col border-r bg-card p-4">
        <Link to="/dashboard" className="mb-8 text-xl font-bold tracking-tight">InterviewAI</Link>
        <div className="flex flex-col gap-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                pathname === item.to ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </div>
        <div className="mt-auto">
          <p className="mb-2 text-sm text-muted-foreground">{user.name}</p>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </nav>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  )
}
