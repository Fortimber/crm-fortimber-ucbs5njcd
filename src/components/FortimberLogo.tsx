import React from 'react'

export const FortimberLogo: React.FC<{
  className?: string
  iconOnly?: boolean
  light?: boolean
}> = ({ className = '', iconOnly = false, light = true }) => {
  return (
    <div className={`flex items-center gap-2.5 font-bold tracking-tight select-none ${className}`}>
      {/* Ícone de Pinheiro / Timber Framing */}
      <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-[#2D7A4D] shadow-sm flex-shrink-0 text-white">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-5 h-5 text-emerald-100"
        >
          {/* Árvore / Pinho estilizado + viga de madeira */}
          <path d="m12 2 4 6h-3l4 6h-4l3 5H8l3-5H7l4-6H8l4-6Z" />
          <path d="M12 19v3" />
        </svg>
      </div>

      {!iconOnly && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-xl font-extrabold tracking-wider uppercase ${light ? 'text-white' : 'text-[#1C4A2E]'}`}
          >
            Fortimber
          </span>
          <span
            className={`text-[10px] tracking-widest font-medium uppercase mt-0.5 ${light ? 'text-emerald-200/80' : 'text-[#4A5A4E]'}`}
          >
            Madeiras &amp; Framing
          </span>
        </div>
      )}
    </div>
  )
}
