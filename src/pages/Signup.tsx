import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bike, Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { extractFieldErrors, getErrorMessage } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError(null)
    setFieldErrors({})

    if (password !== passwordConfirm) {
      setFieldErrors({ passwordConfirm: 'Passwords do not match.' })
      return
    }

    if (password.length < 8) {
      setFieldErrors({ password: 'Password must be at least 8 characters.' })
      return
    }

    setLoading(true)
    try {
      await signup(email, password, name)
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Signup error:', err)
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setGeneralError(
          getErrorMessage(err) || 'Failed to create account. Please check the values provided.',
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-neutral-100 relative overflow-hidden font-mono">
      <div className="absolute -left-20 -bottom-20 opacity-5 pointer-events-none select-none text-black">
        <Bike className="w-[600px] h-[600px]" />
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-neutral-300 p-8 relative z-10 animate-in fade-in-up duration-300">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-black text-white flex items-center justify-center shadow-lg mb-4 transition-transform hover:scale-105 border border-neutral-800">
            <Bike className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 font-mono">
            Create Operator Account
          </h1>
          <p className="text-sm text-neutral-500 mt-1 font-mono">
            Join the EcoRide E-Bike Production Facility
          </p>
        </div>

        {/* Global error banner */}
        {generalError && (
          <div className="mb-6 p-3.5 bg-neutral-100 border border-neutral-400 rounded-xl flex items-start gap-3 text-neutral-900 animate-in fade-in duration-200">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-black" />
            <div className="text-xs font-medium leading-relaxed">{generalError}</div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 font-mono">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-bold text-neutral-800 font-mono">
              Full Name
            </Label>
            <Input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Morgan"
              className={`h-10 rounded-lg border-neutral-300 bg-neutral-50 focus-visible:ring-2 focus-visible:ring-black font-mono text-xs ${
                fieldErrors.name ? 'border-black' : ''
              }`}
            />
            {fieldErrors.name && (
              <p className="text-xs text-neutral-900 font-medium mt-1">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-bold text-neutral-800 font-mono">
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@ecoride.com"
              className={`h-10 rounded-lg border-neutral-300 bg-neutral-50 focus-visible:ring-2 focus-visible:ring-black font-mono text-xs ${
                fieldErrors.email ? 'border-black' : ''
              }`}
            />
            {fieldErrors.email && (
              <p className="text-xs text-neutral-900 font-medium mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-bold text-neutral-800 font-mono">
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className={`h-10 pr-10 rounded-lg border-neutral-300 bg-neutral-50 focus-visible:ring-2 focus-visible:ring-black font-mono text-xs ${
                  fieldErrors.password ? 'border-black' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-neutral-500 font-mono">
              Must be at least 8 characters long
            </p>
            {fieldErrors.password && (
              <p className="text-xs text-neutral-900 font-medium mt-1">{fieldErrors.password}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="passwordConfirm"
              className="text-xs font-bold text-neutral-800 font-mono"
            >
              Confirm Password
            </Label>
            <Input
              id="passwordConfirm"
              type={showPassword ? 'text' : 'password'}
              required
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="Repeat your password"
              className={`h-10 rounded-lg border-neutral-300 bg-neutral-50 focus-visible:ring-2 focus-visible:ring-black font-mono text-xs ${
                fieldErrors.passwordConfirm ? 'border-black' : ''
              }`}
            />
            {fieldErrors.passwordConfirm && (
              <p className="text-xs text-neutral-900 font-medium mt-1">
                {fieldErrors.passwordConfirm}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-black hover:bg-neutral-800 text-white font-mono font-bold text-sm rounded-lg shadow-md transition-all transform active:scale-95 mt-2"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Registering Account...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 font-mono">
                <span>Create Account</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            )}
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-neutral-200 text-center font-mono">
          <p className="text-xs text-neutral-600">
            Already have an account?{' '}
            <Link to="/login" className="text-black font-bold hover:underline ml-1">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
