import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './List.css';

const List = () => {
  const [inputValue, setInputValue] = useState('');
  const [items, setItems] = useState([
    {
      id: 1,
      title: 'Sample Title 1',
      date: '2024-01-15',
      image: 'https://via.placeholder.com/150',
    },
    {
      id: 2,
      title: 'Sample Title 2',
      date: '2024-01-16',
      image: 'https://via.placeholder.com/150',
    },
  ]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const navigate = useNavigate();

  const handleAdd = () => {
    if (inputValue.trim()) {
      const newItem = {
        id: Date.now(),
        title: inputValue,
        date: new Date().toISOString().split('T')[0],
        image: 'https://via.placeholder.com/150',
      };
      setItems([...items, newItem]);
      setInputValue('');
    }
  };

  const handleView = (id) => {
    navigate(`/document/${id}`);
  };

  const handleDelete = (id) => {
    setItems(items.filter(item => item.id !== id));
  };

  const totalPages = Math.ceil(items.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = items.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="list-container">
      <header className="list-header">
        <div className="logo">Logo</div>
        <div className="header-actions">
          <button
            className="chatbox-link-button"
            onClick={() => navigate('/chatbox')}
          >
            Chatbox
          </button>
          <div className="account-section">
            <span className="account-icon">👤</span>
            <span>Account</span>
          </div>
        </div>
      </header>

      <div className="list-content">
        <div className="input-section">
          <input
            type="text"
            className="list-input"
            placeholder="Enter text here..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAdd()}
          />
          <button className="add-button" onClick={handleAdd}>
            Add
          </button>
        </div>

        <div className="items-list">
          {currentItems.map((item) => (
            <div key={item.id} className="list-item">
              <div className="item-image">
                <img src={item.image} alt={item.title} />
              </div>
              <div className="item-details">
                <div className="item-title">{item.title}</div>
                <div className="item-date">{item.date}</div>
              </div>
              <div className="item-actions">
                <button
                  className="view-button"
                  onClick={() => handleView(item.id)}
                >
                  View
                </button>
                <button
                  className="delete-button"
                  onClick={() => handleDelete(item.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pagination">
          <button
            className="pagination-button"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            ‹
          </button>
          <span className="page-number">{currentPage}</span>
          <button
            className="pagination-button"
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
};

export default List;

