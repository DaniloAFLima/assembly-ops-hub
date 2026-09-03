import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Bike, Eye, EyeOff, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { extractFieldErrors, getErrorMessage } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('danilolima45@hotmail.com')
  const [password, setPassword] = useState('Skip@Pass')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError(null)
    setFieldErrors({})
    setLoading(true)

    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      console.error('Login error:', err)
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setGeneralError(
          getErrorMessage(err) || 'Failed to authenticate. Please check your credentials.',
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-[#F9FAFB] via-[#F0FDF4] to-[#ECFDF5] relative overflow-hidden">
      {/* Background decoration watermark */}
      <div className="absolute -right-20 -bottom-20 opacity-5 pointer-events-none select-none text-emerald-900">
        <Bike className="w-[600px] h-[600px]" />
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200/80 p-8 relative z-10 animate-in fade-in-up duration-300">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#16A34A] flex items-center justify-center shadow-lg shadow-emerald-600/30 mb-4 transition-transform hover:scale-105">
            <Bike className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Sign in to EcoRide</h1>
          <p className="text-sm text-[#6B7280] mt-1">Manufacturing & E-Bike Assembly Management</p>
        </div>

        {/* Global error banner */}
        {generalError && (
          <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700 animate-in fade-in duration-200">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
            <div className="text-xs font-medium leading-relaxed">{generalError}</div>
          </div>
        )}

        {/* Pre-fill quick helper info */}
        <div className="mb-6 p-3 bg-emerald-50/70 border border-emerald-200/60 rounded-xl text-xs text-emerald-800 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Quick access ready:</span> Seeding prepared user{' '}
            <code className="bg-emerald-100/70 px-1 py-0.5 rounded text-[11px] font-mono">
              danilolima45@hotmail.com
            </code>{' '}
            with pass{' '}
            <code className="bg-emerald-100/70 px-1 py-0.5 rounded text-[11px] font-mono">
              Skip@Pass
            </code>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-semibold text-gray-700">
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@ecoride.com"
              className={`h-11 rounded-lg border-gray-200 focus-visible:ring-2 focus-visible:ring-[#16A34A] ${
                fieldErrors.email ? 'border-red-500 ring-red-500' : ''
              }`}
            />
            {fieldErrors.email && (
              <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-xs font-semibold text-gray-700">
                Password
              </Label>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`h-11 pr-10 rounded-lg border-gray-200 focus-visible:ring-2 focus-visible:ring-[#16A34A] ${
                  fieldErrors.password ? 'border-red-500 ring-red-500' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.password}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm rounded-lg shadow-md shadow-emerald-700/20 transition-all transform active:scale-95"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing In...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <span>Sign In to Station</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            )}
          </Button>
        </form>

        {/* Footer link */}
        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-600">
            Need an assembly operator account?{' '}
            <Link
              to="/signup"
              className="text-[#16A34A] hover:text-[#15803D] font-semibold hover:underline ml-1"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
