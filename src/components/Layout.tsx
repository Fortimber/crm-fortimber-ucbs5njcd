import React, { useState } from 'react'
import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Sidebar } from '@/components/Sidebar'
import { FortimberLogo } from '@/components/FortimberLogo'
import { Menu, X, Loader2 } from 'lucide-react'

export default function Layout() {
  const { user, isLoading } = useAuth()
  const location = useLocation()
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  // Enquanto valida auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F8F6] text-[#1C4A2E]">
        <Loader2 className="w-10 h-10 animate-spin text-[#2D7A4D] mb-4" />
        <p className="font-semibold text-sm">Carregando painel Fortimber...</p>
      </div>
    )
  }

  // Redireciona para login se desautenticado
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F8F6] text-[#2B3A2E]">
      {/* 1. Sidebar Desktop (≥1025px) - Fixa */}
      <div className="hidden lg:block fixed inset-y-0 left-0 z-30">
        <Sidebar />
      </div>

      {/* 2. Sidebar Tablet (641px - 1024px) - Colapsada em ícones */}
      <div className="hidden sm:block lg:hidden fixed inset-y-0 left-0 z-30">
        <Sidebar isCollapsed={true} />
      </div>

      {/* 3. Topbar Mobile (0 - 640px) */}
      <header className="sm:hidden sticky top-0 z-40 bg-[#1C4A2E] text-white px-4 py-3 flex items-center justify-between shadow-sm">
        <FortimberLogo light={true} />
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="p-2 rounded-lg text-emerald-100 hover:text-white hover:bg-emerald-800 transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-6 h-6" />
        </button>
      </header>

      {/* 4. Gaveta Mobile Deslizante com Overlay Escuro */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 sm:hidden flex">
          {/* Overlay clicável */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Conteúdo da gaveta */}
          <div className="relative w-72 max-w-[80vw] h-full bg-[#1C4A2E] shadow-2xl flex flex-col z-10 animate-slide-right">
            <div className="absolute top-3 right-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-800"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <Sidebar onItemClick={() => setMobileDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* 5. Área de Conteúdo Principal */}
      <div className="flex-1 flex flex-col min-h-screen sm:pl-20 lg:pl-64 transition-all duration-300">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>

        {/* Rodapé Global */}
        <footer className="py-4 px-6 text-center text-xs text-[#4A5A4E] border-t border-[#E3EFE7] bg-white/60">
          © 2025 Fortimber — Madeiras e Timber Framing
        </footer>
      </div>
    </div>
  )
}
