import React, { useState } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { FortimberLogo } from '@/components/FortimberLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { Mail, Lock, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false)

  if (user) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError(null)
    setFieldErrors({})

    if (!email.trim()) {
      setFieldErrors((prev) => ({ ...prev, email: 'Email é obrigatório.' }))
      return
    }
    if (!password) {
      setFieldErrors((prev) => ({ ...prev, password: 'Senha é obrigatória.' }))
      return
    }

    try {
      setIsLoading(true)
      await login(email.trim(), password)
      navigate('/')
    } catch (err: any) {
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted)
      } else {
        setGeneralError('Email ou senha incorretos. Verifique suas credenciais e tente novamente.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex w-full bg-[#F5F8F6]">
      {/* Coluna Esquerda: Imagem Timber Framing + Overlay Verde-Escuro */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#1C4A2E] overflow-hidden">
        <img
          src="https://img.usecurling.com/p/1200/900?q=timber%20frame%20house%20wood%20beams"
          alt="Estrutura de madeira timber framing Fortimber"
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C4A2E]/95 via-[#1C4A2E]/80 to-[#1C4A2E]/60" />

        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <FortimberLogo light={true} />

          <div className="max-w-md space-y-4">
            <span className="inline-block py-1 px-3 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-semibold tracking-wider uppercase">
              Sistema de Gestão Integrada
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
              Gestão inteligente para sua madeireira e projetos de timber framing.
            </h1>
            <p className="text-emerald-100/80 text-sm leading-relaxed">
              Controle completo de clientes, orçamentos estruturais, visitas técnicas e saúde
              financeira da sua operação em um único painel.
            </p>
          </div>

          <div className="text-xs text-emerald-200/60">
            © 2025 Fortimber — Madeiras e Timber Framing. Todos os direitos reservados.
          </div>
        </div>
      </div>

      {/* Coluna Direita: Formulário de Login */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white p-8 sm:p-10 rounded-2xl shadow-sm border border-[#E3EFE7] animate-fade-in-up">
          {/* Topo Mobile: Logo */}
          <div className="flex flex-col items-center mb-8 lg:items-start">
            <div className="lg:hidden mb-4">
              <FortimberLogo light={false} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1C4A2E] tracking-tight">
              Bem-vindo de volta
            </h2>
            <p className="text-sm text-[#4A5A4E] mt-1">
              Acesse sua conta para continuar gerenciando suas obras.
            </p>
          </div>

          {generalError && (
            <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-700 text-sm animate-fade-in">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-[#D9534F]" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label
                htmlFor="email"
                className="text-xs font-semibold uppercase tracking-wider text-[#2B3A2E]"
              >
                Email Corporativo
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

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="password"
                  className="text-xs font-semibold uppercase tracking-wider text-[#2B3A2E]"
                >
                  Senha
                </Label>
                <button
                  type="button"
                  onClick={() => setForgotPasswordOpen(true)}
                  className="text-xs text-[#2D7A4D] hover:underline font-medium"
                >
                  Esqueci minha senha?
                </button>
              </div>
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
                  autoComplete="current-password"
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

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-[#2D7A4D] hover:bg-[#245E3C] text-white font-semibold transition-all shadow-sm active:scale-[0.99]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Entrando no sistema...
                </>
              ) : (
                'Entrar'
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#E3EFE7] text-center">
            <p className="text-sm text-[#4A5A4E]">
              Ainda não tem conta?{' '}
              <Link to="/signup" className="text-[#2D7A4D] font-bold hover:underline">
                Cadastre-se
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Modal Esqueci Minha Senha */}
      <Dialog open={forgotPasswordOpen} onOpenChange={setForgotPasswordOpen}>
        <DialogContent className="sm:max-w-md bg-white border-[#E3EFE7]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#1C4A2E]">
              Recuperação de Acesso
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E] pt-2">
              Por motivos de segurança e governança de dados corporativos da{' '}
              <strong>Fortimber</strong>, a redefinição de senhas é gerenciada internamente.
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 bg-[#F5F8F6] rounded-lg border border-[#E3EFE7] text-sm text-[#2B3A2E] space-y-2">
            <p>
              Entre em contato diretamente com o administrador do sistema ou com o suporte técnico
              da Fortimber pelo email:
            </p>
            <p className="font-semibold text-[#2D7A4D] select-all">admin@fortimber.com.br</p>
            <p className="text-xs text-[#4A5A4E]">
              Informe seu email cadastrado para receber um link temporário ou instruções seguras de
              redefinição.
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => setForgotPasswordOpen(false)}
              className="bg-[#2D7A4D] hover:bg-[#245E3C] text-white"
            >
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
