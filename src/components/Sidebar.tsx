import React, { useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { FortimberLogo } from '@/components/FortimberLogo'
import { getInitials } from '@/lib/formatters'
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CircleDollarSign,
  LogOut,
  ChevronRight,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface SidebarProps {
  onItemClick?: () => void
  isCollapsed?: boolean // Modo tablet colapsado para ícones
}

export const Sidebar: React.FC<SidebarProps> = ({ onItemClick, isCollapsed = false }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)

  const menuItems = [
    {
      to: '/',
      label: 'Dashboard',
      icon: LayoutDashboard,
      active: location.pathname === '/',
    },
    {
      to: '/clientes',
      label: 'Clientes',
      icon: Users,
      active: location.pathname.startsWith('/clientes'),
    },
    {
      to: '/agenda',
      label: 'Agenda',
      icon: CalendarDays,
      active: location.pathname.startsWith('/agenda'),
    },
    {
      to: '/financeiro',
      label: 'Financeiro',
      icon: CircleDollarSign,
      active: location.pathname.startsWith('/financeiro'),
    },
  ]

  const handleConfirmLogout = () => {
    logout()
    setLogoutModalOpen(false)
    navigate('/login')
  }

  return (
    <aside
      className={`h-full flex flex-col justify-between bg-[#1C4A2E] text-white transition-all duration-300 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Topo: Logo */}
      <div>
        <div
          className={`p-5 flex items-center border-b border-emerald-900/40 ${isCollapsed ? 'justify-center' : 'justify-start'}`}
        >
          <FortimberLogo light={true} iconOnly={isCollapsed} />
        </div>

        {/* Menu de Navegação */}
        <nav className="p-3 space-y-1.5 mt-2">
          {menuItems.map((item) => {
            const Icon = item.icon
            const navLinkElement = (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onItemClick}
                className={({ isActive }) =>
                  `flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all group ${
                    isActive
                      ? 'bg-white text-[#1C4A2E] shadow-sm'
                      : 'text-emerald-100/80 hover:text-white hover:bg-[#245E3C]'
                  } ${isCollapsed ? 'justify-center px-0' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110 ${
                        isActive ? 'text-[#2D7A4D]' : 'text-emerald-300'
                      }`}
                    />
                    {!isCollapsed && <span>{item.label}</span>}
                    {!isCollapsed && isActive && (
                      <ChevronRight className="w-4 h-4 ml-auto text-[#2D7A4D]" />
                    )}
                  </>
                )}
              </NavLink>
            )

            if (isCollapsed) {
              return (
                <Tooltip key={item.to} delayDuration={100}>
                  <TooltipTrigger asChild>
                    <div>{navLinkElement}</div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="bg-[#1C4A2E] text-white border-emerald-800 text-xs font-semibold"
                  >
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              )
            }

            return navLinkElement
          })}
        </nav>
      </div>

      {/* Rodapé: Card do Usuário e Botão Sair */}
      <div className="p-3 border-t border-emerald-900/40">
        <div
          className={`flex items-center gap-3 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-900/30 ${
            isCollapsed ? 'flex-col items-center p-2' : ''
          }`}
        >
          {/* Avatar com Iniciais */}
          <div className="w-9 h-9 rounded-full bg-[#2D7A4D] flex items-center justify-center font-bold text-xs text-white flex-shrink-0 border border-emerald-400/30">
            {getInitials(user?.name || user?.email || 'Fortimber')}
          </div>

          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {user?.name || 'Vinícius Fortimber'}
              </p>
              <p className="text-[11px] text-emerald-300/70 truncate">
                {user?.email || 'vinicius@fortimber.com.br'}
              </p>
            </div>
          )}

          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setLogoutModalOpen(true)}
                className="p-1.5 rounded-lg text-emerald-200/70 hover:text-white hover:bg-emerald-900/60 transition-colors flex-shrink-0"
                aria-label="Sair da conta"
              >
                <LogOut className="w-4 h-4 text-emerald-300 hover:text-red-300" />
              </button>
            </TooltipTrigger>
            <TooltipContent
              side="top"
              className="bg-emerald-950 text-white text-xs border-emerald-800"
            >
              Sair
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Modal de Confirmação de Saída */}
      <Dialog open={logoutModalOpen} onOpenChange={setLogoutModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border-[#E3EFE7]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#1C4A2E]">
              Deseja sair da sua conta?
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E] pt-1">
              Você precisará fazer login novamente com seu email e senha para acessar o CRM
              Fortimber.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLogoutModalOpen(false)}
              className="border-[#E3EFE7] text-[#2B3A2E] hover:bg-[#F5F8F6]"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleConfirmLogout}
              className="bg-[#D9534F] hover:bg-red-700 text-white font-medium"
            >
              Confirmar e Sair
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  )
}
