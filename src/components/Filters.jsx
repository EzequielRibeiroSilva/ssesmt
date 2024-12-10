import React from 'react'

const Filters = () => {
  return (
    <div>
      {/* Filtros */}
      <section className="max-w-[1366px] flex items-center mb-[20px] h-[40px] bg">
            <button className="mr-2 transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da]"

            >
              <span className="font-semibold text-[#09090b]">Ativo</span>
            </button>
            <button className="transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da] mr-2"
            >
              <span className="font-semibold text-[#09090b]">Afastado</span>
            </button>
            <button className="transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da] mr-2"
            >
              <span className="font-semibold text-[#09090b]">desligado</span>
            </button>
            <button className="transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da]"
            >
              <span className="font-semibold text-[#09090b]">Limpar</span>
            </button>
          </section>
    </div>
  )
}

export default Filters
