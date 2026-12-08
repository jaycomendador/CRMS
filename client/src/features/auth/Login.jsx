import { useEffect, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  RefreshCw,
  Smartphone,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout'

// ── GitHub release auto-fetch ──────────────────────────────────────────────
const GITHUB_REPO = 'jaycomendador/crms'

async function fetchLatestRelease() {
  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=1`)
  if (!res.ok) throw new Error('Could not fetch release')
  const list = await res.json()
  const data = list[0]
  if (!data) throw new Error('No releases found')
  const apkAsset = data.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'))
  return {
    version: data.tag_name || 'latest',
    name: data.name || 'CRMS',
    downloadUrl: apkAsset?.browser_download_url || null,
    fileName: apkAsset?.name || 'CRMS.apk',
    sizeMB: apkAsset ? (apkAsset.size / (1024 * 1024)).toFixed(1) : null,
    publishedAt: data.published_at
      ? new Date(data.published_at).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : null,
  }
}

export default function Login({ onRegister, onLogin }) {
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })
  const [status, setStatus] = useState({ type: '', message: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Download & Install App modal state
  const [showDownloadModal, setShowDownloadModal] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [deviceTab, setDeviceTab] = useState('android')

  // Latest GitHub release state
  const [release, setRelease] = useState(null)
  const [releaseLoading, setReleaseLoading] = useState(true)
  const [releaseError, setReleaseError] = useState(false)

  // Fetch latest release on mount
  useEffect(() => {
    setReleaseLoading(true)
    setReleaseError(false)
    fetchLatestRelease()
      .then(setRelease)
      .catch(() => setReleaseError(true))
      .finally(() => setReleaseLoading(false))
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus({ type: '', message: '' })
    setIsSubmitting(true)
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/login`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        }
      )
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to sign in.')
      onLogin(data.staff)
    } catch (error) {
      if (error.name === 'TypeError' || error.message.toLowerCase().includes('fetch')) {
        setStatus({
          type: 'error',
          message: `Cannot reach server at ${
            import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
          }. Make sure the backend is running.`,
        })
      } else {
        setStatus({ type: 'error', message: error.message })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleCopyAppLink() {
    const portalUrl = `${window.location.origin}/login`
    navigator.clipboard?.writeText(portalUrl).then(() => {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2500)
    })
  }

  function downloadApk() {
    if (release?.downloadUrl) {
      window.location.assign(release.downloadUrl)
    }
  }

  function downloadFacultySourceZip() {
    const zipUrl = '/downloads/CRMS-Faculty-App-Source.zip'
    const a = document.createElement('a')
    a.href = zipUrl
    a.download = 'CRMS-Faculty-App-Source.zip'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const apkReady = !releaseLoading && !releaseError && release?.downloadUrl
  const releaseLabel = release
    ? `${release.fileName}${release.sizeMB ? ` · ${release.sizeMB} MB` : ''}`
    : null

  return (
    <AuthLayout
      variant="login"
      eyebrow="Welcome back"
      title="Sign in to your campus account."
      description="Manage rooms, resident requests, and campus communications from one secure portal."
    >
      {/* ── MOBILE LOGO HEADER ────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col items-center gap-2 lg:hidden">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-[#0f766e]/20 blur-xl scale-110" />
          <img
            src="/logo.png"
            alt="CRMS Logo"
            className="relative h-20 w-20 object-contain drop-shadow-xl"
          />
        </div>
        <div className="text-center">
          <p className="text-lg font-extrabold leading-tight text-[#0f172a] tracking-tight">
            CRMS Faculty
          </p>
          <p className="text-[11px] text-slate-500 font-medium tracking-wide">
            Classroom &amp; Resource Management System
          </p>
        </div>
      </div>

      {/* ── SIGN IN HEADING ───────────────────────────────────────────── */}
      <div className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#0f766e]">
          Staff portal
        </p>
        <h2 className="mt-1 text-3xl font-bold tracking-[-0.04em] text-[#0f172a]">
          Faculty Sign In
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Use your CRMS credentials to access the chat portal.
        </p>
      </div>

      {/* ── LOGIN FORM ────────────────────────────────────────────────── */}
      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        <label className="block text-sm font-bold text-[#0f172a]">
          Email Address
          <span className="relative mt-2 block">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-slate-400"
            />
            <input
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              type="email"
              placeholder="jcomendador@college.edu"
              className="h-12 w-full rounded-xl border border-slate-300 bg-[#f8fafc] pl-12 pr-4 text-sm outline-none transition focus:border-[#0f766e] focus:ring-4 focus:ring-[#0f766e]/20 placeholder-slate-400"
            />
          </span>
        </label>

        <label className="block text-sm font-bold text-[#0f172a]">
          Password
          <span className="relative mt-2 block">
            <LockKeyhole
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-slate-400"
            />
            <input
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className="h-12 w-full rounded-xl border border-slate-300 bg-[#f8fafc] pl-12 pr-12 text-sm outline-none transition focus:border-[#0f766e] focus:ring-4 focus:ring-[#0f766e]/20 placeholder-slate-400"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-2.5 rounded-lg p-1 text-[#0f766e] transition hover:bg-slate-100"
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" className="h-5 w-5" />
              ) : (
                <Eye aria-hidden="true" className="h-5 w-5" />
              )}
            </button>
          </span>
        </label>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              id="remember-me"
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-[#0f766e] focus:ring-[#0f766e] bg-[#f8fafc] transition-accent"
            />
            <label htmlFor="remember-me" className="text-sm text-slate-600 font-medium">
              Remember me
            </label>
          </div>
          <a href="#" className="text-sm text-[#0f766e] font-medium hover:text-[#115e59] transition">
            Forgot password?
          </a>
        </div>

        <button
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl bg-[#0f766e] text-sm font-bold text-white shadow-lg shadow-[#0f766e]/25 transition-all hover:bg-[#115e59] focus:outline-none focus:ring-4 focus:ring-[#0f766e]/30 disabled:cursor-wait disabled:opacity-60 active:scale-[0.98]"
          type="submit"
        >
          {isSubmitting ? 'Signing in…' : 'Sign In'}
        </button>

        {status.message && (
          <div
            className={`flex items-start gap-2 rounded-lg px-4 py-3 text-sm font-semibold ${
              status.type === 'success'
                ? 'bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]'
                : 'bg-[#fef2f2] text-[#991b1b] border border-[#fecaca]'
            }`}
          >
            <span className="mt-0.5 shrink-0">⚠️</span>
            <span>{status.message}</span>
          </div>
        )}
      </form>

      <div className="mt-8">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-700/30"></span>
          </div>
          <div className="relative flex justify-center text-xs uppercase font-bold tracking-wider text-slate-400 bg-[#0f172a] px-4">
            Or continue with
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setShowDownloadModal(true)}
            className="h-11 rounded-xl border border-slate-300 bg-[#f8fafc] text-sm font-bold text-[#0f172a] flex items-center justify-center gap-2 transition hover:bg-slate-100 hover:border-slate-400 active:scale-[0.98]"
          >
            <Smartphone className="h-5 w-5" /> Mobile App
          </button>
          <button
            type="button"
            onClick={handleCopyAppLink}
            className="h-11 rounded-xl border border-slate-300 bg-[#f8fafc] text-sm font-bold text-[#0f172a] flex items-center justify-center gap-2 transition hover:bg-slate-100 hover:border-slate-400 active:scale-[0.98]"
          >
            {copiedLink ? <Check className="h-4 w-4 text-[#0f766e]" /> : <Copy className="h-4 w-4" />}
            <span>{copiedLink ? 'Link copied' : 'Copy link'}</span>
          </button>
        </div>
      </div>

      <p className="mt-8 text-center text-sm text-slate-500">
        New to CRMS?{' '}
        <button
          type="button"
          onClick={onRegister}
          className="font-bold text-[#0f766e] hover:text-[#115e59] transition underline-offset-2"
        >
          Create an account
        </button>
      </p>

      {/* ── DOWNLOAD MODAL ────────────────────────────────────────────── */}
      {showDownloadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDownloadModal(false)
          }}
          aria-modal="true"
          role="dialog"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-[#0f766e] via-[#14b8a6] to-[#22d3ee]" />
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img src="/logo.png" alt="CRMS App" className="h-12 w-12 rounded-2xl object-contain shadow-md ring-2 ring-white" />
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">CRMS Faculty App</h3>
                    {release?.version && (
                      <span className="rounded bg-[#ecfdf5] px-1.5 py-0.5 text-[9px] font-bold text-[#065f46]">
                        {release.version}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">Official Faculty Android Application</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDownloadModal(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-3">
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#0f766e] to-[#115e59] text-white shadow-md">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#67e8e9]">
                      Android Download
                    </p>
                    <h4 className="text-sm font-bold mt-0.5 truncate">{release?.fileName ?? 'CRMS.apk'}</h4>
                    <p className="text-[10px] text-slate-200 mt-0.5">
                      {release?.sizeMB ? `${release.sizeMB} MB` : ''}
                      {release?.publishedAt ? ` · Released ${release.publishedAt}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadApk}
                    disabled={!apkReady}
                    className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#0f766e] hover:bg-[#e2f5f1] active:scale-95 transition shadow-sm shrink-0 disabled:opacity-50 disabled:cursor-wait"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download APK</span>
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Developer Package</p>
                    <h4 className="text-xs font-bold text-slate-800 mt-0.5">React Native App Project (.zip)</h4>
                  </div>
                  <button
                    type="button"
                    onClick={downloadFacultySourceZip}
                    className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-900 active:scale-95 transition shadow-sm shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download ZIP</span>
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Installation Guide</p>
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold mb-3">
                  {['android', 'ios', 'pc'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setDeviceTab(tab)}
                      className={`flex-1 py-1.5 rounded-lg transition text-center ${
                        deviceTab === tab
                          ? 'bg-white text-[#0f766e] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab === 'android' ? 'Android APK' : tab === 'ios' ? 'Expo Go' : 'Web Version'}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs text-slate-700">
                  {deviceTab === 'android' && (
                    <>
                      <div className="flex items-start gap-2 mb-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white text-[10px] font-bold">1</span>
                        <p>Tap <strong className="text-[#0f766e]">Download APK</strong> to save <code className="bg-slate-200 px-1 py-0.5 rounded text-[11px]">{release?.fileName ?? 'CRMS.apk'}</code> to your phone.</p>
                      </div>
                      <div className="flex items-start gap-2 mb-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white text-[10px] font-bold">2</span>
                        <p>Open your phone&apos;s <strong className="text-slate-900">Downloads</strong> folder and tap the APK file.</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white text-[10px] font-bold">3</span>
                        <p>Enable <strong className="text-slate-900">&quot;Allow from this source&quot;</strong>, then tap <strong className="text-[#0f766e]">Install</strong>.</p>
                      </div>
                    </>
                  )}
                  {deviceTab === 'ios' && (
                    <>
                      <div className="flex items-start gap-2 mb-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white text-[10px] font-bold">1</span>
                        <p>Install <strong className="text-slate-900">Expo Go</strong> from the Play Store or App Store.</p>
                      </div>
                      <div className="flex items-start gap-2 mb-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white text-[10px] font-bold">2</span>
                        <p>Run <code className="bg-slate-200 px-1 py-0.5 rounded text-[11px]">cd faculty-chat-app && npx expo start</code> then scan the QR code.</p>
                      </div>
                    </>
                  )}
                  {deviceTab === 'pc' && (
                    <>
                      <div className="flex items-start gap-2 mb-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white text-[10px] font-bold">1</span>
                        <p>Click <strong className="text-slate-900">Launch Mobile Portal</strong> to open the responsive web portal.</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f766e] text-white text-[10px] font-bold">2</span>
                        <p>Use Chrome or Edge <strong className="text-[#0f766e]">Install (⊕)</strong> to install as a desktop app.</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCopyAppLink}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
              >
                {copiedLink ? <Check className="h-4 w-4 text-[#0f766e]" /> : <Copy className="h-4 w-4 text-slate-400" />}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Mobile Link'}</span>
              </button>
              <Link
                to="/login"
                onClick={() => setShowDownloadModal(false)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#0f766e] py-2.5 text-xs font-bold text-white hover:bg-[#115e59] active:scale-95 transition shadow-sm"
              >
                <span>Launch Mobile Portal</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </AuthLayout>
  )
}
