import React from "react";
import PropTypes from "prop-types";
import { Button } from "@/components/ui/button";

const Filters = ({ onFilter, onClearFilters }) => {
  return (
    <div className="flex flex-wrap items-center gap-2 mb-6">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onFilter("ativo")}
        className="flex-shrink-0"
      >
        Ativo
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onFilter("afastado")}
        className="flex-shrink-0"
      >
        Afastado
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onFilter("desligado")}
        className="flex-shrink-0"
      >
        Desligado
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={onClearFilters}
        className="flex-shrink-0"
      >
        Limpar
      </Button>
    </div>
  );
};

Filters.propTypes = {
  onFilter: PropTypes.func.isRequired,
  onClearFilters: PropTypes.func.isRequired,
};

export default Filters;
