import React, { useState } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { FortimberLogo } from '@/components/FortimberLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { User, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'

export default function Signup() {
  const { user, signup } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  if (user) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError(null)
    setFieldErrors({})

    const errors: Record<string, string> = {}
    if (!name.trim()) errors.name = 'Nome é obrigatório.'
    if (!email.trim()) errors.email = 'Email é obrigatório.'
    if (!password) {
      errors.password = 'Senha é obrigatória.'
    } else if (password.length < 8) {
      errors.password = 'A senha deve conter no mínimo 8 caracteres.'
    }
    if (password !== passwordConfirm) {
      errors.passwordConfirm = 'As senhas não coincidem.'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    try {
      setIsLoading(true)
      await signup(name.trim(), email.trim(), password)
      navigate('/')
    } catch (err: any) {
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setGeneralError(
          err?.message || 'Falha ao criar conta. Verifique os dados informados e tente novamente.',
        )
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex w-full bg-[#F5F8F6]">
      {/* Coluna Esquerda: Imagem Timber Framing */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#1C4A2E] overflow-hidden">
        <img
          src="https://img.usecurling.com/p/1200/900?q=timber%20frame%20construction%20carpentry"
          alt="Carpintaria e estrutura em madeira Fortimber"
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C4A2E]/95 via-[#1C4A2E]/80 to-[#1C4A2E]/60" />

        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <FortimberLogo light={true} />

          <div className="max-w-md space-y-4">
            <span className="inline-block py-1 px-3 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-semibold tracking-wider uppercase">
              Cadastro de Colaborador
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
              Faça parte da excelência construtiva em madeira sustentável.
            </h1>
            <ul className="space-y-2 text-emerald-100/90 text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                Pipeline organizado para orçamentos e clientes
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                Agenda de medições e visitas em tempo real
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                Gestão simplificada de contas a receber e despesas
              </li>
            </ul>
          </div>

          <div className="text-xs text-emerald-200/60">
            © 2025 Fortimber — Madeiras e Timber Framing.
          </div>
        </div>
      </div>

      {/* Coluna Direita: Formulário de Cadastro */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white p-8 sm:p-10 rounded-2xl shadow-sm border border-[#E3EFE7] animate-fade-in-up">
          <div className="flex flex-col items-center mb-8 lg:items-start">
            <div className="lg:hidden mb-4">
              <FortimberLogo light={false} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1C4A2E] tracking-tight">
              Criar Conta
            </h2>
            <p className="text-sm text-[#4A5A4E] mt-1">
              Preencha os dados abaixo para acessar o CRM Fortimber.
            </p>
          </div>

          {generalError && (
            <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-700 text-sm animate-fade-in">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-[#D9534F]" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="name"
                className="text-xs font-semibold uppercase tracking-wider text-[#2B3A2E]"
              >
                Nome Completo *
              </Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="name"
                  type="text"
                  placeholder="ex: Vinícius Alencar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`pl-10 h-11 bg-white border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    fieldErrors.name ? 'border-[#D9534F]' : ''
                  }`}
                  disabled={isLoading}
                />
              </div>
              {fieldErrors.name && (
                <p className="text-xs text-[#D9534F] font-medium">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="email"
                className="text-xs font-semibold uppercase tracking-wider text-[#2B3A2E]"
              >
                Email Corporativo *
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="ex: vinicius@fortimber.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`pl-10 h-11 bg-white border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    fieldErrors.email ? 'border-[#D9534F]' : ''
                  }`}
                  disabled={isLoading}
                  autoComplete="email"
                />
              </div>
              {fieldErrors.email && (
                <p className="text-xs text-[#D9534F] font-medium">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="password"
                className="text-xs font-semibold uppercase tracking-wider text-[#2B3A2E]"
              >
                Senha (mín. 8 caracteres) *
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`pl-10 pr-10 h-11 bg-white border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    fieldErrors.password ? 'border-[#D9534F]' : ''
                  }`}
                  disabled={isLoading}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                  aria-label={showPassword ? 'Ocultar senha' : 'Ver senha'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-[#D9534F] font-medium">{fieldErrors.password}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="passwordConfirm"
                className="text-xs font-semibold uppercase tracking-wider text-[#2B3A2E]"
              >
                Confirmar Senha *
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="passwordConfirm"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className={`pl-10 pr-10 h-11 bg-white border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    fieldErrors.passwordConfirm ? 'border-[#D9534F]' : ''
                  }`}
                  disabled={isLoading}
                  autoComplete="new-password"
                />
              </div>
              {fieldErrors.passwordConfirm && (
                <p className="text-xs text-[#D9534F] font-medium">{fieldErrors.passwordConfirm}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 mt-2 bg-[#2D7A4D] hover:bg-[#245E3C] text-white font-semibold transition-all shadow-sm active:scale-[0.99]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Cadastrando...
                </>
              ) : (
                'Criar Conta'
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#E3EFE7] text-center">
            <p className="text-sm text-[#4A5A4E]">
              Já possui cadastro?{' '}
              <Link to="/login" className="text-[#2D7A4D] font-bold hover:underline">
                Faça login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
