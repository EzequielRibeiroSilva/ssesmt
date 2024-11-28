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
        className="border-2 border-[#257738] mr-3 p-3 w-[300px] focus:outline-none focus:ring-2 focus:ring-[#257738]"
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
