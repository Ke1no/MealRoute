import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { FoodImage, Loading } from '@/components/feedback'
import { api } from '@/lib/api'
import { usePageTitle } from '@/lib/presentation'
import { useSession } from '@/lib/session'

function destination(path: string | null) {
  if (!path || !/^\/(?!\/)/.test(path) || /[\\\s]/.test(path)) return '/'
  const url = new URL(path, location.origin)
  if (url.origin !== location.origin || !/^\/(saved|restaurants\/\d+|cart|checkout|order-confirmation)?$/.test(url.pathname)) return '/'
  return url.pathname + url.search
}

export default function AuthPage({ signup = false }: { signup?: boolean }) {
  const title = signup ? 'Create an account' : 'Sign in'
  usePageTitle(title)
  const [params] = useSearchParams()
  const redirect = destination(params.get('redirect'))
  const suffix = redirect === '/' ? '' : '?redirect=' + encodeURIComponent(redirect)
  const session = useSession()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [feedback, setFeedback] = useState('')
  const submit = useMutation({
    mutationFn: async (form: FormData) => {
      const email = String(form.get('email')).trim().toLowerCase()
      const password = String(form.get('password'))
      if (signup) {
        const first_name = String(form.get('first_name')).trim()
        const last_name = String(form.get('last_name')).trim()
        if (!first_name || !last_name) throw new Error('Please enter your first and last name.')
        if (password !== form.get('confirm')) throw new Error('Your passwords don’t match.')
        if (Array.from(password).length < 8 || new TextEncoder().encode(password).length > 72) {
          throw new Error('Use at least 8 characters and at most 72 bytes for your password.')
        }
        await api.signup({ email, password, first_name, last_name })
        toast.success('Account created. Please sign in.')
        navigate('/login' + suffix, { replace: true })
      } else {
        await session.signIn({ username: email, password })
        toast.success('Signed in.')
      }
    },
    onError: error => setFeedback(error.message),
  })
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback('')
    if (!submit.isPending) submit.mutate(new FormData(event.currentTarget))
  }
  if (session.cart.isPending) return <Loading />
  if (session.cart.data) return <Navigate to={redirect} replace />
  return (
    <>
      <Link className="back" to="/"><ArrowLeft size={17} /> Browse restaurants</Link>
      <section className="auth">
        <div className="auth-panel">
          <h1>{title}</h1>
          <p>{signup ? 'Join MealRoute to start your first cart.' : 'Access your cart and place a demo order.'}</p>
          <form onSubmit={send}>
            {signup && (
              <div className="names">
                <label>First name<input name="first_name" autoComplete="given-name" maxLength={100} required /></label>
                <label>Last name<input name="last_name" autoComplete="family-name" maxLength={100} required /></label>
              </div>
            )}
            <label>Email<input type="email" name="email" autoComplete="username" maxLength={254} required /></label>
            <div className="password">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type={visible ? 'text' : 'password'} required
                autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined}
                placeholder={signup ? 'At least 8 characters' : undefined} />
              <button className="icon" type="button" onClick={() => setVisible(!visible)}
                aria-label={visible ? 'Hide password' : 'Show password'}>
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {signup && (
              <label>Confirm password<input name="confirm" type={visible ? 'text' : 'password'}
                autoComplete="new-password" required /></label>
            )}
            {feedback && <p className="warning" role="alert" data-testid="auth-error">{feedback}</p>}
            <button className="button" data-testid="auth-submit" disabled={submit.isPending || session.switching}>
              {submit.isPending ? 'Please wait…' : title}<ArrowRight size={18} />
            </button>
          </form>
          <p>{signup ? 'Already have an account? ' : 'New to MealRoute? '}
            {signup
              ? <Link to={'/login' + suffix}>Sign in</Link>
              : <Link data-testid="signup-link" to={'/signup' + suffix}>Create an account</Link>}
          </p>
        </div>
        <FoodImage src="/images/bowl.jpg" name="Campus Kitchen" eager />
      </section>
    </>
  )
}
