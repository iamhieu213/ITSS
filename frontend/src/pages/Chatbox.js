import React, { useState } from 'react';
import { translateAPI } from '../services/api';
import './Chatbox.css';

const Chatbox = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: 'レッスンを始めましょう',
      isTranslated: false,
    },
    {
      id: 2,
      text: 'クラス全員が理解できましたか',
      isTranslated: false,
    },
    {
      id: 3,
      text: '私たちの授業はここで終わります',
      isTranslated: false,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  const handleAdd = async () => {
    if (inputValue.trim()) {
      const newMessage = {
        id: Date.now(),
        text: inputValue,
        isTranslated: false,
      };
      setMessages([...messages, newMessage]);
      setInputValue('');
    }
  };

  const handleEdit = (id) => {
    const message = messages.find(m => m.id === id);
    if (message) {
      setEditingId(id);
      setEditText(message.text);
    }
  };

  const handleSaveEdit = () => {
    if (editText.trim()) {
      setMessages(messages.map(m =>
        m.id === editingId ? { ...m, text: editText } : m
      ));
      setEditingId(null);
      setEditText('');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleDelete = (id) => {
    setMessages(messages.filter(m => m.id !== id));
  };

  const handleTranslate = async (id) => {
    const message = messages.find(m => m.id === id);
    if (!message || isTranslating) return;

    setIsTranslating(true);
    try {
      const result = await translateAPI.translateText(message.text, 'auto', 'vi');
      setMessages(messages.map(m =>
        m.id === id
          ? { ...m, translatedText: result.data.translatedText, isTranslated: true }
          : m
      ));
    } catch (error) {
      console.error('Translation error:', error);
      alert('翻訳に失敗しました: ' + error.message);
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="chatbox-container">
      <div className="chatbox-header">
        <h2>チャットボックス</h2>
        <div className="menu-icon">⋮</div>
      </div>

      <div className="chatbox-content">
        <button className="add-message-button" onClick={() => setInputValue('')}>
          追加
        </button>

        <div className="messages-list">
          {messages.map((message) => (
            <div key={message.id} className="message-item">
              <div className="message-text">
                {editingId === message.id ? (
                  <div className="edit-mode">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="edit-input"
                    />
                    <div className="edit-actions">
                      <button
                        className="save-button"
                        onClick={handleSaveEdit}
                      >
                        保存
                      </button>
                      <button
                        className="cancel-button"
                        onClick={handleCancelEdit}
                      >
                        キャンセル
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="message-content">{message.text}</div>
                    {message.isTranslated && message.translatedText && (
                      <div className="translated-content">
                        {message.translatedText}
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="message-actions">
                <button
                  className="repair-button"
                  onClick={() => handleEdit(message.id)}
                  disabled={editingId !== null}
                >
                  修理
                </button>
                <button
                  className="delete-button"
                  onClick={() => handleDelete(message.id)}
                  disabled={editingId !== null}
                >
                  消去
                </button>
                {!message.isTranslated && (
                  <button
                    className="translate-button"
                    onClick={() => handleTranslate(message.id)}
                    disabled={isTranslating}
                  >
                    翻訳
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="chatbox-input-section">
        <input
          type="text"
          className="chatbox-input"
          placeholder="メッセージを入力..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleAdd()}
        />
        <button className="send-button" onClick={handleAdd}>
          SEND
        </button>
      </div>
    </div>
  );
};

export default Chatbox;

