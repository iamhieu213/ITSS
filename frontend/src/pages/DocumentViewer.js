import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { translateAPI } from '../services/api';
import './DocumentViewer.css';

const DocumentViewer = () => {
  const navigate = useNavigate();
  const [documentText, setDocumentText] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [translationResult, setTranslationResult] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isImageTranslating, setIsImageTranslating] = useState(false);
  const [imageTranslation, setImageTranslation] = useState(null);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [activeTool, setActiveTool] = useState('translate');
  const toolButtons = [
    { id: 'translate', label: '翻訳', icon: '🌐' },
    { id: 'dictionary', label: '辞典', icon: '📚' },
    { id: 'chat', label: 'チャット', icon: '💬' },
  ];
  const mainTextRef = useRef(null);
  const accountRef = useRef(null);
  const [dictionaryPopup, setDictionaryPopup] = useState({
    isVisible: false,
    x: 0,
    y: 0,
    text: '',
    option: null,
    result: '',
    loading: false,
    error: '',
  });

  useEffect(() => {
    if (mainTextRef.current && mainTextRef.current.innerText !== documentText) {
      mainTextRef.current.innerText = documentText;
    }
  }, [documentText]);

  useEffect(() => {
    const handleGlobalClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setShowAccountMenu(false);
      }
    };

    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, []);

  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        setSelectedText('');
        setDictionaryPopup((prev) => ({ ...prev, isVisible: false, result: '', loading: false }));
        return;
      }

      const range = selection.getRangeAt(0);
      if (!mainTextRef.current || !mainTextRef.current.contains(range.commonAncestorContainer)) {
        setSelectedText('');
        setDictionaryPopup((prev) => ({ ...prev, isVisible: false, result: '', loading: false }));
        return;
      }

      const text = selection.toString().trim();
      if (!text) {
        setDictionaryPopup((prev) => ({ ...prev, isVisible: false, result: '', loading: false }));
        return;
      }

      const parentRect = mainTextRef.current.getBoundingClientRect();
      const rect = range.getBoundingClientRect();

      setSelectedText(text);
      setDictionaryPopup({
        isVisible: true,
        x: rect.left - parentRect.left + rect.width / 2,
        y: rect.top - parentRect.top - 10,
        text,
        option: null,
        result: '',
        loading: false,
        error: '',
      });
    };

    document.addEventListener('mouseup', handleSelectionChange);
    document.addEventListener('keyup', handleSelectionChange);

    return () => {
      document.removeEventListener('mouseup', handleSelectionChange);
      document.removeEventListener('keyup', handleSelectionChange);
    };
  }, []);

  const handleEditorInput = (event) => {
    setDocumentText(event.currentTarget.innerText);
  };

  const handleTranslateOption = async (option) => {
    const currentText = mainTextRef.current?.innerText?.trim() || documentText.trim();
    const textToTranslate = selectedText || currentText;
    if (!textToTranslate) {
      alert('テキストを入力してください');
      return;
    }
    setIsTranslating(true);

    try {
      const mode = option || 'translate';
      const toLang = mode === 'furigana' ? 'ja' : 'vi';

      const result = await translateAPI.translateText(textToTranslate, 'auto', toLang, mode);
      setTranslationResult({
        original: textToTranslate,
        translated: result.data.translatedText,
        option: option,
      });
    } catch (error) {
      console.error('Translation error:', error);
      alert('翻訳に失敗しました: ' + error.message);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (file.type.startsWith('image/')) {
        setImagePreview(URL.createObjectURL(file));
      } else {
        setImagePreview(null);
      }
      setImageTranslation(null);
    }
  };

  const handleDictionaryLookup = async (option) => {
    if (!dictionaryPopup.text) return;

    setDictionaryPopup((prev) => ({
      ...prev,
      loading: true,
      option,
      error: '',
    }));

    try {
      const mode = option || 'translate';
      const toLang = mode === 'furigana' ? 'ja' : 'vi';
      const result = await translateAPI.translateText(dictionaryPopup.text, 'auto', toLang, mode);
      setDictionaryPopup((prev) => ({
        ...prev,
        loading: false,
        result: result.data.translatedText,
      }));
    } catch (error) {
      console.error('Dictionary lookup error:', error);
      setDictionaryPopup((prev) => ({
        ...prev,
        loading: false,
        error: '取得に失敗しました',
      }));
    }
  };

  const renderActiveToolPanel = () => {
    if (activeTool === 'translate') {
      return (
        <div className="upload-panel">
          <h3>ファイル/画像を翻訳</h3>
          <label className="upload-input">
            <input
              type="file"
              accept="image/*,.pdf,.txt"
              onChange={handleFileChange}
            />
            <span>{selectedFile ? selectedFile.name : 'クリックしてファイルを選択'}</span>
          </label>
          {imagePreview && (
            <div className="image-preview">
              <img src={imagePreview} alt="Preview" />
            </div>
          )}
          <button
            className="image-translate-button"
            onClick={handleImageTranslate}
            disabled={isImageTranslating || !selectedFile}
          >
            {isImageTranslating ? '翻訳中...' : '画像を翻訳'}
          </button>

          {imageTranslation && (
            <div className="image-translation-result">
              <strong>翻訳結果</strong>
              <p>OCR: {imageTranslation.ocrText}</p>
              <p>翻訳: {imageTranslation.translatedText}</p>
            </div>
          )}
        </div>
      );
    }

    if (activeTool === 'dictionary') {
      return (
        <div className="placeholder-card">
          <h3>辞典ツール</h3>
          <p>単語を選択するとポップアップでフリガナ・定義・例文を確認できます。</p>
          <p>必要であれば追加辞書をここに連携できます。</p>
        </div>
      );
    }

    if (activeTool === 'chat') {
      return (
        <div className="placeholder-card">
          <h3>チャットボット</h3>
          <p>サポートAIと会話して翻訳や表現の相談ができます（準備中）。</p>
          <button className="chat-launch-button" onClick={() => navigate('/chatbox')}>
            チャット画面を開く
          </button>
        </div>
      );
    }

    return null;
  };

  const handleImageTranslate = async () => {
    if (!selectedFile) {
      alert('画像またはファイルを選択してください。');
      return;
    }

    setIsImageTranslating(true);
    try {
      const result = await translateAPI.translateImage(selectedFile, 'auto', 'vi');
      setImageTranslation(result.data);

      if (result.data?.ocrText) {
        setDocumentText(result.data.ocrText);
      }
    } catch (error) {
      console.error('Image translation error:', error);
      alert('画像の翻訳に失敗しました: ' + error.message);
    } finally {
      setIsImageTranslating(false);
    }
  };

  return (
    <div className="document-viewer-container">
      <header className="document-header">
        <div className="logo">Logo</div>
        <div className="account-wrapper" ref={accountRef}>
          <button
            className="account-button"
            onClick={(e) => {
              e.stopPropagation();
              setShowAccountMenu((prev) => !prev);
            }}
          >
            <span className="account-icon">👤</span>
            <span className="account-label">Account</span>
            <span className="menu-caret">▾</span>
          </button>
          {showAccountMenu && (
            <div className="account-menu">
              <button>プロフィール</button>
              <button>ログアウト</button>
            </div>
          )}
        </div>
      </header>

      <div className="document-content">
        <div className="main-text-area">
          <div className="translate-toolbar">
            <div className="selection-info">
              {selectedText
                ? `選択中のテキスト: "${selectedText.slice(0, 60)}${selectedText.length > 60 ? '...' : ''}"`
                : 'テキストを選択するか、全体を翻訳できます'}
            </div>
            <div className="toolbar-actions">
              <button
                className="toolbar-button"
                onClick={() => handleTranslateOption('furigana')}
                disabled={isTranslating}
              >
                フリガナ
              </button>
              <button
                className="toolbar-button"
                onClick={() => handleTranslateOption('definition')}
                disabled={isTranslating}
              >
                定義
              </button>
              <button
                className="toolbar-button"
                onClick={() => handleTranslateOption('example')}
                disabled={isTranslating}
              >
                例
              </button>
            </div>
          </div>

          {translationResult && (
            <div className="translation-result">
              <div className="translation-label">
                {translationResult.option === 'furigana' && 'フリガナ'}
                {translationResult.option === 'definition' && '定義'}
                {translationResult.option === 'example' && '例'}
              </div>
              <div className="translation-text">{translationResult.translated}</div>
              <button
                className="close-translation"
                onClick={() => setTranslationResult(null)}
              >
                ×
              </button>
            </div>
          )}

          <div
            className="document-editor"
            contentEditable
            suppressContentEditableWarning
            ref={mainTextRef}
            onInput={handleEditorInput}
            data-placeholder="ここにテキストを入力または貼り付けてください..."
          />

          {dictionaryPopup.isVisible && (
            <div
              className="dictionary-popup"
              style={{ left: dictionaryPopup.x, top: dictionaryPopup.y }}
            >
              <div className="popup-word">{dictionaryPopup.text}</div>
              <div className="popup-buttons">
                <button onClick={() => handleDictionaryLookup('furigana')} disabled={dictionaryPopup.loading}>
                  フリガナ
                </button>
                <button onClick={() => handleDictionaryLookup('definition')} disabled={dictionaryPopup.loading}>
                  定義
                </button>
                <button onClick={() => handleDictionaryLookup('example')} disabled={dictionaryPopup.loading}>
                  例
                </button>
              </div>
              <div className="popup-result">
                {dictionaryPopup.loading && '取得中...'}
                {!dictionaryPopup.loading && dictionaryPopup.error && dictionaryPopup.error}
                {!dictionaryPopup.loading && !dictionaryPopup.error && dictionaryPopup.result && dictionaryPopup.result}
                {!dictionaryPopup.loading && !dictionaryPopup.error && !dictionaryPopup.result && '情報を選択してください'}
              </div>
            </div>
          )}
        </div>

        <div className="sidebar-panel">
          <div className="tool-buttons">
            {toolButtons.map((tool) => (
              <button
                key={tool.id}
                className={`tool-button ${activeTool === tool.id ? 'active' : ''}`}
                onClick={() => setActiveTool(tool.id)}
              >
                <span className="tool-icon">{tool.icon}</span>
                {tool.label}
              </button>
            ))}
          </div>
          {renderActiveToolPanel()}
        </div>
      </div>

      <div className="document-footer">
        <button
          className="pagination-button"
          onClick={() => navigate('/list')}
        >
          ‹
        </button>
        <span className="page-number">1</span>
        <button className="pagination-button">›</button>
      </div>
    </div>
  );
};

export default DocumentViewer;

