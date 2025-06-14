import React, { useState } from "react";
import PropTypes from "prop-types";
import { Input } from "@/components/ui/input";

const SearchBar = ({ placeholder, onSearch }) => {
  const [searchTerm, setSearchTerm] = useState("");

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    onSearch(value);
  };

  return (
    <div className="w-full">
      <Input
        type="text"
        value={searchTerm}
        onChange={handleInputChange}
        className="w-full lg:w-[320px]"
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
