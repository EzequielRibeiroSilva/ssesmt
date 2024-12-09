import React, { useState } from "react";
import PropTypes from "prop-types";

const SearchBar = ({ placeholder, onSearch }) => {
  const [searchTerm, setSearchTerm] = useState("");

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    onSearch(value); // Passa o valor de busca para a função de callback
  };

  return (
    <div className="flex items-center">
      <input
        type="text"
        value={searchTerm}
        onChange={handleInputChange}
        className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-[320px] h-9 max-w-xs md:text-sm mr-2 focus:outline-none"

        placeholder={placeholder}
      />
    </div>
  );
};

SearchBar.propTypes = {
  placeholder: PropTypes.string,
  onSearch: PropTypes.func.isRequired, // Função de callback para filtrar resultados
};

export default SearchBar;
