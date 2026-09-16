/* 404 Page - Displays when a user attempts to access a non-existent route - translate to the language of the user */
import { useLocation } from 'react-router-dom'
import { useEffect } from 'react'

const NotFound = () => {
  const location = useLocation()

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname)
  }, [location.pathname])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center p-6 bg-[#F5F8F6] text-[#2B3A2E]">
      <div className="p-8 bg-white border border-[#E3EFE7] rounded-2xl shadow-sm max-w-md w-full">
        <span className="text-6xl font-extrabold text-[#2D7A4D]">404</span>
        <h1 className="text-2xl font-extrabold text-[#1C4A2E] mt-3">Página não encontrada</h1>
        <p className="text-sm text-[#4A5A4E] mt-2 mb-6">
          A rota "{location.pathname}" não existe no CRM Fortimber.
        </p>
        <div className="flex justify-center">
          <a
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#2D7A4D] hover:bg-[#245E3C] text-white text-sm font-semibold transition-colors"
          >
            Voltar para o Dashboard
          </a>
        </div>
      </div>
    </div>
  )
}

export default NotFound
