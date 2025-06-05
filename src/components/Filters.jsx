import React from "react";
import PropTypes from "prop-types";
import { Button } from "@/components/ui/button";

const Filters = ({ onFilter, onClearFilters }) => {
  return (
    <div className="flex items-center space-x-2 mb-6">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onFilter("ativo")}
      >
        Ativo
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onFilter("afastado")}
      >
        Afastado
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onFilter("desligado")}
      >
        Desligado
      </Button>
      
      <Button
        variant="outline"
        size="sm"
        onClick={onClearFilters}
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
