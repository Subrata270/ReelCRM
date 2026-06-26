import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Card } from '../components/Card'

export function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [authError, setAuthError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm()

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, navigate])

  const onSubmit = async (values) => {
    setAuthError('')
    try {
      await login(values)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setAuthError(error.message || 'Unable to sign in')
    }
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <Card className="w-full max-w-md">
        <div className="mb-6">
          <p className="text-sm text-slate-500">ReelCRM Login</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-600">Manage clients, pipeline and delivery from one studio dashboard.</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <Input
            label="Email"
            type="email"
            placeholder="studio@example.com"
            {...register('email', { required: 'Email is required' })}
            error={errors.email}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Your password"
            {...register('password', { required: 'Password is required' })}
            error={errors.password}
          />

          {authError && <p className="text-sm text-rose-600">{authError}</p>}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            Sign in
          </Button>
        </form>
      </Card>
    </div>
  )
}
