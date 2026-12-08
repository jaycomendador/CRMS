import { useState } from 'react'
import { Building2, Eye, EyeOff, KeyRound, LockKeyhole, Mail } from 'lucide-react'
import AuthLayout from './AuthLayout'

export default function Register({ onLogin }) {
  const [form, setForm] = useState({ accountType: 'Campus department', organizationName: '', email: '', password: '', confirmation: '' })
  const [status, setStatus] = useState({ type: '', message: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [agreed, setAgreed] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus({ type: '', message: '' })
    if (!agreed) {
      setStatus({ type: 'error', message: 'Please agree to the campus policy before registering.' })
      return
    }
    if (form.password !== form.confirmation) {
      setStatus({ type: 'error', message: 'Passwords do not match.' })
      return
    }
    setIsSubmitting(true)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountType: form.accountType, organizationName: form.organizationName, email: form.email, password: form.password }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to create the staff account.')
      setStatus({ type: 'success', message: 'Staff account created. You can sign in now.' })
      setForm({ accountType: 'Campus department', organizationName: '', email: '', password: '', confirmation: '' })
      setAgreed(false)
    } catch (error) {
      setStatus({ type: 'error', message: error.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      variant="register"
      eyebrow="Set up your campus"
      title="Register your department or building."
      description="Create a staff account to manage rooms, requests, and campus communications."
    >
      <div className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#0f766e]">Staff portal</p>
        <h2 className="mt-1 text-3xl font-bold tracking-[-0.04em] text-[#0f172a]">Create your account</h2>
        <p className="mt-2 text-sm text-slate-600">For departments and residence buildings only.</p>
      </div>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        <label className="block text-sm font-bold text-[#0f172a]">
          Account type
          <span className="relative mt-2 block">
            <Building2 aria-hidden="true" className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-slate-400" />
            <select
              value={form.accountType}
              onChange={(event) => setForm({ ...form, accountType: event.target.value })}
              className="h-12 w-full appearance-none rounded-xl border border-slate-300 bg-[#f8fafc] pl-12 pr-10 text-sm outline-none transition focus:border-[#0f766e] focus:ring-4 focus:ring-[#0f766e]/20 cursor-pointer"
            >
              <option>Residence building</option>
              <option>Campus department</option>
            </select>
          </span>
        </label>

        <label className="block text-sm font-bold text-[#0f172a]">
          Department or building name
          <span className="relative mt-2 block">
            <Building2 aria-hidden="true" className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-slate-400" />
            <input
              required
              value={form.organizationName}
              onChange={(event) => setForm({ ...form, organizationName: event.target.value })}
              type="text"
              placeholder="North Hall"
              className="h-12 w-full rounded-xl border border-slate-300 bg-[#f8fafc] pl-12 pr-4 text-sm outline-none transition focus:border-[#0f766e] focus:ring-4 focus:ring-[#0f766e]/20 placeholder-slate-400"
            />
          </span>
        </label>

        <label className="block text-sm font-bold text-[#0f172a]">
          Staff email
          <span className="relative mt-2 block">
            <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-slate-400" />
            <input
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              type="email"
              placeholder="manager@college.edu"
              className="h-12 w-full rounded-xl border border-slate-300 bg-[#f8fafc] pl-12 pr-4 text-sm outline-none transition focus:border-[#0f766e] focus:ring-4 focus:ring-[#0f766e]/20 placeholder-slate-400"
            />
          </span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold text-[#0f172a]">
            Create password
            <span className="relative mt-2 block">
              <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-slate-400" />
              <input
                required
                minLength="8"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                type={showPassword ? 'text' : 'password'}
                placeholder="8+ characters"
                className="h-12 w-full rounded-xl border border-slate-300 bg-[#f8fafc] pl-12 pr-11 text-sm outline-none transition focus:border-[#0f766e] focus:ring-4 focus:ring-[#0f766e]/20 placeholder-slate-400"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-2 rounded-lg p-1 text-[#0f766e] transition hover:bg-slate-100"
              >
                <span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span>
                {showPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
              </button>
            </span>
          </label>
          <label className="block text-sm font-bold text-[#0f172a]">
            Confirm password
            <span className="relative mt-2 block">
              <KeyRound aria-hidden="true" className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-slate-400" />
              <input
                required
                minLength="8"
                value={form.confirmation}
                onChange={(event) => setForm({ ...form, confirmation: event.target.value })}
                type={showConfirmation ? 'text' : 'password'}
                placeholder="Repeat password"
                className="h-12 w-full rounded-xl border border-slate-300 bg-[#f8fafc] pl-12 pr-11 text-sm outline-none transition focus:border-[#0f766e] focus:ring-4 focus:ring-[#0f766e]/20 placeholder-slate-400"
              />
              <button
                type="button"
                aria-label={showConfirmation ? 'Hide password confirmation' : 'Show password confirmation'}
                onClick={() => setShowConfirmation(!showConfirmation)}
                className="absolute right-2 top-2 rounded-lg p-1 text-[#0f766e] transition hover:bg-slate-100"
              >
                <span className="sr-only">{showConfirmation ? 'Hide password confirmation' : 'Show password confirmation'}</span>
                {showConfirmation ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
              </button>
            </span>
          </label>
        </div>

        <label className="flex items-start gap-2 pt-1">
          <input
            required
            type="checkbox"
            checked={agreed}
            onChange={() => setAgreed(!agreed)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0f766e] focus:ring-[#0f766e] bg-[#f8fafc] transition-accent"
          />
          <span className="text-sm text-slate-600 font-medium leading-5">
            I agree to the campus housing administration policy.
          </span>
        </label>

        <button
          disabled={isSubmitting || !agreed}
          className="w-full h-12 rounded-xl bg-[#0f766e] text-sm font-bold text-white shadow-lg shadow-[#0f766e]/25 transition-all hover:bg-[#115e59] focus:outline-none focus:ring-4 focus:ring-[#0f766e]/30 disabled:cursor-wait disabled:opacity-60 disabled:bg-slate-400 active:scale-[0.98]"
          type="submit"
        >
          {isSubmitting ? 'Creating account...' : 'Create staff account'}
        </button>

        {status.message && (
          <p className={`rounded-lg px-4 py-3 text-center text-sm font-bold ${status.type === 'success' ? 'bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]' : 'bg-[#fef2f2] text-[#991b1b] border border-[#fecaca]'}`}>
            {status.message}
          </p>
        )}
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onLogin}
          className="font-bold text-[#0f766e] hover:text-[#115e59] transition underline-offset-2"
        >
          Sign in
        </button>
      </p>
    </AuthLayout>
  )
}
