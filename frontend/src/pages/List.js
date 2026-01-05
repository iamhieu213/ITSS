import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { translationHistoryAPI, authAPI } from '../services/api';
import './List.css';

const List = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [toast, setToast] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formTranslated, setFormTranslated] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectMode, setSelectMode] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const accountRef = useRef(null);
  const navigate = useNavigate();

  const accessToken = useMemo(() => localStorage.getItem('accessToken'), []);

  const showToast = (message, type = 'success', duration = 4000) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), duration);
  };

  const fetchList = async () => {
    if (!accessToken) {
      setError('翻訳を表示するにはログインしてください');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await translationHistoryAPI.list(accessToken, { limit: 200, offset: 0 });
      setItems(res.data || []);
    } catch (err) {
      const msg = err.message || 'リストを読み込めませんでした';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleGlobalClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setShowAccountMenu(false);
      }
    };

    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, []);

  const handleAdd = async () => {
    if (!accessToken) {
      setError('ログインしてください');
      showToast('ログインしてください', 'error');
      return;
    }
    if (!formTitle.trim()) {
      showToast('タイトルを入力してください', 'error');
      return;
    }

    setLoading(true);
    setError('');
    try {
      if (editingItem) {
        await translationHistoryAPI.update(accessToken, editingItem._id, {
          title: formTitle || '',
        });
        showToast('翻訳を更新しました', 'success');
      } else {
        await translationHistoryAPI.create(accessToken, {
          title: formTitle || '',
          sourceText: '',
          translatedText: '',
          sourceLanguage: 'auto',
          targetLanguage: 'vi',
          translationType: 'POPUP',
        });
        showToast('翻訳を追加しました', 'success');
      }
      setFormTitle('');
      setFormSource('');
      setFormTranslated('');
      setEditingItem(null);
      setShowForm(false);
      fetchList();
    } catch (err) {
      const msg = err.message || '翻訳を追加できませんでした';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleView = (id) => {
    navigate(`/document/${id}`);
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('accessToken');
    try {
      if (token) {
        await authAPI.logout(token);
      }
    } catch (err) {
      // ignore error, still clear local storage
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      showToast('ログアウトしました', 'success', 1200);
      setTimeout(() => navigate('/login'), 600);
    }
  };

  const handleDelete = async (id) => {
    if (!accessToken) {
      setError('ログインしてください');
      return;
    }
    if (!window.confirm('この翻訳を削除しますか？')) return;
    setLoading(true);
    setError('');
    try {
      await translationHistoryAPI.remove(accessToken, id);
      fetchList();
      showToast('翻訳を削除しました', 'success');
    } catch (err) {
      const msg = err.message || '翻訳を削除できませんでした';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (item) => {
    if (!accessToken) {
      setError('ログインしてください');
      showToast('ログインしてください', 'error');
      return;
    }
    setEditingItem(item);
    setFormTitle(item.title || '');
    setShowForm(true);
  };

  const handleToggleSelect = (id) => {
    setSelectedItems(prev => 
      prev.includes(id) 
        ? prev.filter(itemId => itemId !== id)
        : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedItems.length === currentItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(currentItems.map(item => item._id));
    }
  };

  const handleDeleteMultiple = async () => {
    if (!accessToken || selectedItems.length === 0) return;
    
    if (!window.confirm(`${selectedItems.length}件の翻訳を削除しますか？`)) return;
    
    setLoading(true);
    setError('');
    try {
      await translationHistoryAPI.removeMultiple(accessToken, selectedItems);
      setSelectedItems([]);
      setSelectMode(false);
      fetchList();
      showToast(`${selectedItems.length}件の翻訳を削除しました`, 'success');
    } catch (err) {
      const msg = err.message || '翻訳を削除できませんでした';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(items.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = items.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="list-container">
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <header className="list-header">
        <div className="logo">ロゴ</div>
        <div className="header-actions">
          <button
            className="chatbox-link-button"
            onClick={() => navigate('/chatbox')}
          >
            チャットボックス
          </button>
          <div className="account-section" ref={accountRef} style={{ position: 'relative' }}>
            <button
              className="account-button"
              onClick={(e) => {
                e.stopPropagation();
                setShowAccountMenu((prev) => !prev);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'none',
                border: '1px solid #ccc',
                borderRadius: '4px',
                padding: '8px 16px',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              <span className="account-icon">👤</span>
              <span className="account-name">アカウント</span>
              <span style={{ fontSize: '12px' }}>▾</span>
            </button>
            {showAccountMenu && (
              <div className="account-menu" style={{
                position: 'absolute',
                right: 0,
                top: '110%',
                background: '#fff',
                border: '1px solid #ddd',
                borderRadius: '6px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                minWidth: '150px',
                zIndex: 10,
              }}>
                <button
                  onClick={() => {
                    setShowAccountMenu(false);
                    // TODO: Navigate to profile page
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '10px 16px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#f5f5f5'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                >
                  プロフィール
                </button>
                <button
                  onClick={() => {
                    setShowAccountMenu(false);
                    handleLogout();
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '10px 16px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#f5f5f5'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                >
                  ログアウト
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="list-content">
        <div className="new-translation-bar">
          <div className="new-translation-text">
            新しい翻訳を追加
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {selectMode && (
              <>
                {selectedItems.length > 0 && (
                  <button 
                    className="delete-button" 
                    onClick={handleDeleteMultiple}
                    style={{ backgroundColor: '#e74c3c', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    選択した{selectedItems.length}件を削除
                  </button>
                )}
                <button 
                  onClick={handleSelectAll}
                  style={{ backgroundColor: '#95a5a6', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  {selectedItems.length === currentItems.length ? '選択解除' : '全選択'}
                </button>
              </>
            )}
            
            <button className="add-button" onClick={() => setShowForm(true)}>
              + 新規翻訳
            </button>
          </div>
        </div>

        {error && <div className="list-error">{error}</div>}

        {loading ? (
          <div className="items-list">読み込み中...</div>
        ) : (
          <div className="items-list">
            {currentItems.map((item) => (
              <div key={item._id} className="list-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                {selectMode && (
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(item._id)}
                    onChange={() => handleToggleSelect(item._id)}
                    style={{ marginTop: '8px' }}
                  />
                )}
                <div className="item-details" style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div className="item-title">{item.title || '（タイトルなし）'}</div>
                    {(item.translationType === 'OCR' || item.translationType === 'GOOGLE' || item.translationType === 'FILE') && (
                      <span style={{ 
                        fontSize: '12px', 
                        padding: '4px 8px', 
                        borderRadius: '4px', 
                        backgroundColor: item.translationType === 'OCR' ? '#3498db' : item.translationType === 'GOOGLE' ? '#4285f4' : item.translationType === 'FILE' ? '#27ae60' : '#95a5a6',
                        color: 'white'
                      }}>
                        {item.translationType === 'OCR' ? 'OCR' : item.translationType === 'GOOGLE' ? 'Google翻訳' : item.translationType === 'FILE' ? 'ファイル' : ''}
                      </span>
                    )}
                  </div>
                  <div className="item-date" style={{ fontSize: '12px', color: '#666' }}>
                    {new Date(item.createdAt).toLocaleString('ja-JP')}
                  </div>
                </div>
                {!selectMode && (
                  <div className="item-actions" style={{ display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'center', alignItems: 'stretch' }}>
                    <button
                      className="view-button"
                      onClick={() => handleView(item._id)}
                    >
                      表示
                    </button>
                    <button
                      className="delete-button"
                      onClick={() => handleDelete(item._id)}
                    >
                      削除
                    </button>
                    <button
                      className="edit-button"
                      onClick={() => handleEdit(item)}
                    >
                      編集
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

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
        {showForm && (
          <div className="modal-backdrop">
            <div className="modal-card">
              <div className="modal-header">
                <h3>{editingItem ? '翻訳を編集' : '翻訳を追加'}</h3>
                <button className="modal-close" onClick={() => setShowForm(false)}>×</button>
              </div>
              <div className="modal-body">
                <label className="form-label">タイトル</label>
                <input
                  className="form-input"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="タイトルを入力"
                />
              </div>
              <div className="modal-footer">
                <button className="modal-button secondary" onClick={() => setShowForm(false)}>
                  キャンセル
                </button>
                <button className="modal-button primary" onClick={handleAdd} disabled={loading}>
                  {loading ? '保存中...' : '保存する'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default List;

