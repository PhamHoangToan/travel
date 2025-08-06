import React, { useState } from 'react';

const SearchForm = ({ onSearch }) => {
  const [departure, setDeparture] = useState('');
  const [destination, setDestination] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch({ departure, destination });
  };

  return (
    <form onSubmit={handleSearch}>
      <input
        type="text"
        placeholder="Sân bay đi"
        value={departure}
        onChange={(e) => setDeparture(e.target.value)}
      />
      <input
        type="text"
        placeholder="Sân bay đến"
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
      />
      <button type="submit">Tìm kiếm</button>
    </form>
  );
};

export default SearchForm;
