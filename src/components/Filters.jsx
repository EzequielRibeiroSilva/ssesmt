import React from "react";
import PropTypes from "prop-types";

const Filters = ({ onFilter, onClearFilters }) => {
  return (
    <div>
      <section className="max-w-[1366px] flex items-center mb-[20px] h-[40px]">
        <button
          onClick={() => onFilter("ativo")}
          className="mr-2 transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#FAFAFA]"
        >
          <span className="font-semibold text-[#09090b]">Ativo</span>
        </button>
        <button
          onClick={() => onFilter("afastado")}
          className="mr-2 transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#FAFAFA]"
        >
          <span className="font-semibold text-[#09090b]">Afastado</span>
        </button>
        <button
          onClick={() => onFilter("desligado")}
          className="mr-2 transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#FAFAFA]"
        >
          <span className="font-semibold text-[#09090b]">Desligado</span>
        </button>
        <button
          onClick={onClearFilters}
          className="transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#FAFAFA]"
        >
          <span className="font-semibold text-[#09090b]">Limpar</span>
        </button>
      </section>
    </div>
  );
};

Filters.propTypes = {
  onFilter: PropTypes.func.isRequired,
  onClearFilters: PropTypes.func.isRequired,
};

export default Filters;
