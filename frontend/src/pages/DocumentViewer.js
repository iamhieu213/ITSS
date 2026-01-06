import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { translateAPI, translationHistoryAPI } from '../services/api';
import './DocumentViewer.css';
import TranslationSplitView from '../components/TranslationSplitView';

const DocumentViewer = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [documentText, setDocumentText] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [translationResult, setTranslationResult] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isImageTranslating, setIsImageTranslating] = useState(false);

  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [activeTool, setActiveTool] = useState('translate');
  const [currentDocument, setCurrentDocument] = useState(null);
  const [isLoadingDocument, setIsLoadingDocument] = useState(false);
  const toolButtons = [
    { id: 'translate', label: '翻訳', icon: '🌐' },
    { id: 'dictionary', label: '辞典', icon: '📚' },
    { id: 'chat', label: 'チャット', icon: '💬' },
  ];
  const mainTextRef = useRef(null);
  const accountRef = useRef(null);
  const autoSaveTimeoutRef = useRef(null);
  const [dictionaryPopup, setDictionaryPopup] = useState({
    isVisible: false,
    x: 0,
    y: 0,
    text: '',
    furiganaResult: '',
    definitionResult: '',
    loading: false,
    error: '',
  });
  const [provider] = useState('gemini');
  const [saveMessage, setSaveMessage] = useState('');
  const [fileErrorMessage, setFileErrorMessage] = useState('');
  const [showGoogleTranslate, setShowGoogleTranslate] = useState(false);
  const [googleTranslateText, setGoogleTranslateText] = useState('');
  const [googleTranslatedText, setGoogleTranslatedText] = useState('');
  const [isGoogleTranslating, setIsGoogleTranslating] = useState(false);
  const [googleTranslateError, setGoogleTranslateError] = useState('');
  const googleTranslateTimeoutRef = useRef(null);
  const translationResultRef = useRef(null);
  
  // Sync ref with state for unmount saving
  useEffect(() => {
    translationResultRef.current = translationResult;
  }, [translationResult]);
  /* 
  const providerOptions = [
    { value: 'gemini', label: 'Gemini' },
    { value: 'google', label: 'Google' },
  ];
  */
  
  const accessToken = useMemo(() => localStorage.getItem('accessToken'), []);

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
      setDictionaryPopup((prev) => ({
        ...prev,
        isVisible: false,
        furiganaResult: '',
        definitionResult: '',
        loading: false,
      }));
        return;
      }

      const range = selection.getRangeAt(0);
      if (!mainTextRef.current || !mainTextRef.current.contains(range.commonAncestorContainer)) {
        setSelectedText('');
        setDictionaryPopup((prev) => ({
          ...prev,
          isVisible: false,
          furiganaResult: '',
          definitionResult: '',
          loading: false,
        }));
        return;
      }

      const text = selection.toString().trim();
      if (!text) {
        setDictionaryPopup((prev) => ({
          ...prev,
          isVisible: false,
          furiganaResult: '',
          definitionResult: '',
          loading: false,
        }));
        return;
      }

      // const parentRect = mainTextRef.current.getBoundingClientRect();
      // const rect = range.getBoundingClientRect();

      setSelectedText(text);
      setDictionaryPopup({
        isVisible: true,
        x: 0, // Không cần tính toán vì sẽ ở giữa màn hình
        y: 0,
        text,
        furiganaResult: '',
        definitionResult: '',
        loading: true,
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

  // Load document nếu có id trong URL
  useEffect(() => {
    const loadDocument = async () => {
      if (!id || !accessToken) return;
      
      setIsLoadingDocument(true);
      try {
        const res = await translationHistoryAPI.list(accessToken, { limit: 200, offset: 0 });
        const document = res.data?.find(item => item._id === id);
        if (document) {
          setCurrentDocument(document);
          setDocumentText(document.sourceText || '');
          
          // Luôn khởi tạo translationResult để hiện 2 màn hình
          setTranslationResult({
            originalText: document.sourceText || '',
            translatedText: document.translatedText || '',
            option: 'translate'
          });
        }
      } catch (error) {
        console.error('Load document error:', error);
      } finally {
        setIsLoadingDocument(false);
      }
    };
    
    loadDocument();
  }, [id, accessToken]);

  // Cleanup timeout và lưu text khi component unmount (khi back ra)
  useEffect(() => {
    return () => {
      // Lưu text ngay khi back ra (không đợi timeout)
      const latestResult = translationResultRef.current;
      
      if (accessToken && id && latestResult) {
        // Lưu cả 2 trường để đảm bảo không bị mất dữ liệu
        translationHistoryAPI.update(accessToken, id, {
          sourceText: latestResult.originalText,
          translatedText: latestResult.translatedText,
        }).catch(error => {
          console.error('Save on unmount error:', error);
        });
      }
      
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      if (googleTranslateTimeoutRef.current) {
        clearTimeout(googleTranslateTimeoutRef.current);
      }
    };
  }, [id, accessToken]);

  const handleOriginalChange = (newText) => {
    setTranslationResult(prev => ({ ...prev, originalText: newText }));
    setDocumentText(newText);
    triggerAutoSave(newText, translationResult?.translatedText);
  };

  const handleTranslatedChange = (newText) => {
    setTranslationResult(prev => ({ ...prev, translatedText: newText }));
    triggerAutoSave(translationResult?.originalText, newText);
  };

  const triggerAutoSave = (source, translated) => {
    // Tự động lưu sau 2 giây người dùng dừng gõ
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }
    
    autoSaveTimeoutRef.current = setTimeout(async () => {
      if (!accessToken || (!source?.trim() && !translated?.trim())) return;
      
      // Nếu đang chỉnh sửa document có sẵn, cập nhật nó
      if (id && currentDocument) {
        try {
          await translationHistoryAPI.update(accessToken, id, {
            sourceText: source,
            translatedText: translated,
          });
          setSaveMessage('自動保存しました');
          setTimeout(() => setSaveMessage(''), 2000);
        } catch (error) {
          console.error('Auto-save error:', error);
        }
      }
    }, 2000);
  };

  const handleEditorInput = (event) => {
    // Legacy support if editor is still used somewhere
    const newText = event.currentTarget.innerText;
    handleOriginalChange(newText);
  };

  // Xử lý Google Translate input với debounce
  const handleGoogleTranslateInput = (text) => {
    setGoogleTranslateText(text);
    setGoogleTranslateError('');
    
    if (googleTranslateTimeoutRef.current) {
      clearTimeout(googleTranslateTimeoutRef.current);
    }
    
    if (!text.trim()) {
      setGoogleTranslatedText('');
      return;
    }
    
    googleTranslateTimeoutRef.current = setTimeout(async () => {
      setIsGoogleTranslating(true);
      setGoogleTranslateError('');
      
        try {
        // Thử dùng Google Translate trước
        let result;
        let usedFallback = false;
        // let usedProvider = 'google';
        try {
          // Không lưu history cho Google Translate panel
          result = await translateAPI.translateText(text, 'auto', 'vi', 'translate', 'google', false);
        } catch (googleError) {
          // Nếu Google Translate không khả dụng, fallback sang Gemini
          console.warn('Google Translate not available, using Gemini:', googleError.message);
          usedFallback = true;
          // usedProvider = 'gemini';
          // Không lưu history cho Gemini fallback trong Google panel
          result = await translateAPI.translateText(text, 'auto', 'vi', 'translate', 'gemini', false);
        }
        setGoogleTranslatedText(result.data.translatedText || '');
        // Hiển thị thông báo nhỏ nếu dùng fallback
        if (usedFallback) {
          setGoogleTranslateError('注意: Google Translateが利用できないため、Geminiを使用しています。');
          setTimeout(() => setGoogleTranslateError(''), 3000);
        } else {
          setGoogleTranslateError('');
        }
      } catch (error) {
        console.error('Translation error:', error);
        setGoogleTranslateError(error.message || '翻訳に失敗しました。API制限またはエラーが発生しました。');
        setGoogleTranslatedText('');
      } finally {
        setIsGoogleTranslating(false);
      }
    }, 500);
  };

  const handleTranslateOption = async (option) => {
    if (provider === 'google' && option === 'furigana') {
      alert('フリガナはGeminiのみサポートしています。');
      return;
    }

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
      
      // Không lưu lịch sử cho furigana/definition (chỉ tra cứu nhanh)
      // Chỉ lưu cho translate mode thông thường
      const saveHistory = mode === 'translate';

      const result = await translateAPI.translateText(textToTranslate, 'auto', toLang, mode, provider, saveHistory);
      setTranslationResult({
        originalText: textToTranslate,
        translatedText: result.data.translatedText,
        option: option,
      });
      
      // Tự động lưu vào history nếu đã dịch và có accessToken
      if (saveHistory && mode === 'translate' && accessToken && result.data.translatedText) {
        try {
          // Nếu đang chỉnh sửa document có sẵn, cập nhật nó
          if (id && currentDocument) {
            await translationHistoryAPI.update(accessToken, id, {
              sourceText: textToTranslate,
              translatedText: result.data.translatedText,
            });
          } else {
            // Nếu không có document, tạo mới
            await translationHistoryAPI.create(accessToken, {
              title: '',
              sourceText: textToTranslate,
              translatedText: result.data.translatedText,
              sourceLanguage: 'auto',
              targetLanguage: toLang,
              translationType: 'POPUP',
            });
          }
          setSaveMessage('翻訳を保存しました');
          setTimeout(() => setSaveMessage(''), 3000);
        } catch (saveError) {
          console.error('Save translation error:', saveError);
          // Không hiển thị lỗi để không làm gián đoạn trải nghiệm
        }
      }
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
      const MAX_FILE_SIZE = 30 * 1024 * 1024; // 30MB
      if (file.size > MAX_FILE_SIZE) {
        event.target.value = '';
        setSelectedFile(null);
        setImagePreview(null);
        setFileErrorMessage('ファイルサイズは最大30MBまでです。30MB未満のファイルを選択してください。');
        return;
      }

      setFileErrorMessage('');
      setSelectedFile(file);
      if (file.type.startsWith('image/')) {
        setImagePreview(URL.createObjectURL(file));
      } else {
        setImagePreview(null);
      }
    }
  };

  useEffect(() => {
    const fetchDictionary = async () => {
      if (!dictionaryPopup.isVisible || !dictionaryPopup.text) return;

      setDictionaryPopup((prev) => ({
        ...prev,
        loading: true,
        error: '',
        furiganaResult: '',
        definitionResult: '',
      }));

      try {
        const tasks = [];

        if (provider === 'gemini') {
          tasks.push(
            translateAPI
              .translateText(dictionaryPopup.text, 'auto', 'ja', 'furigana', provider, false)
              .then((res) => ({ type: 'furigana', value: res.data.translatedText }))
          );
        } else {
          tasks.push(Promise.resolve({ type: 'furigana', value: 'フリガナはGeminiのみサポートしています' }));
        }

        tasks.push(
          translateAPI
            .translateText(dictionaryPopup.text, 'auto', 'vi', 'definition', provider === 'google' ? 'gemini' : provider, false)
            .then((res) => ({ type: 'definition', value: res.data.translatedText }))
        );

        const results = await Promise.all(tasks);

        setDictionaryPopup((prev) => {
          const nextState = { ...prev, loading: false, error: '' };
          results.forEach((item) => {
            if (item.type === 'furigana') nextState.furiganaResult = item.value;
            if (item.type === 'definition') nextState.definitionResult = item.value;
          });
          return nextState;
        });
      } catch (error) {
        console.error('Dictionary lookup error:', error);
        setDictionaryPopup((prev) => ({
          ...prev,
          loading: false,
          error: '取得に失敗しました',
        }));
      }
    };

    fetchDictionary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictionaryPopup.text, dictionaryPopup.isVisible, provider]);

  const renderActiveToolPanel = () => {
    if (activeTool === 'translate') {
      return (
        <div className="upload-panel">
          <h3>ファイル/画像を翻訳</h3>
          {/* <div className="provider-select">
            <label htmlFor="provider">Provider</label>
            <select
              id="provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
            >
              {providerOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div> */}
          <label className="upload-input">
            <input
              type="file"
              accept="image/*,.txt,.json,.md,.csv,.log,.pdf,.docx"
              onChange={handleFileChange}
            />
            <span>{selectedFile ? selectedFile.name : 'クリックしてファイルを選択'}</span>
          </label>
          {fileErrorMessage && (
            <div
              style={{
                marginTop: '8px',
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                fontSize: '13px',
              }}
            >
              {fileErrorMessage}
            </div>
          )}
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
            {isImageTranslating ? '翻訳中...' : 'ファイル/画像を翻訳'}
          </button>

          {/* {imageTranslation && (
            <div className="image-translation-result">
              <strong>翻訳結果</strong>
              <p>OCR: {imageTranslation.ocrText}</p>
              <p>翻訳: {imageTranslation.translatedText}</p>
            </div>
          )} */}
        </div>
      );
    }

    if (activeTool === 'dictionary') {
      return (
        <div className="placeholder-card">
          <h3>辞典ツール</h3>
          <p>単語を選択するとポップアップでフリガナと意味が同時に表示されます。</p>
          <p>Googleプロバイダーはフリガナをサポートしていません。フリガナを表示するにはGeminiを選択してください。</p>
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
      const fileName = selectedFile.name?.toLowerCase() || '';
      const isImageByType = selectedFile.type?.startsWith('image/');
      const isImageByExt = /\.(png|jpe?g|gif|webp|bmp|tiff?|heic|heif)$/i.test(fileName);
      const isImage = isImageByType || isImageByExt;
      const mode = 'translate';

      if (isImage) {
        const result = await translateAPI.translateImage(selectedFile, 'auto', 'vi', provider);
        if (result.data?.ocrText) {
          setDocumentText(result.data.ocrText);
          // Hiển thị song song OCR và bản dịch
          setTranslationResult({
            originalText: result.data.ocrText,
            translatedText: result.data.translatedText,
            option: 'translate'
          });
        }
      } else {
        const result = await translateAPI.translateFile(selectedFile, 'auto', 'vi', mode, provider);
        if (result.data?.translatedText) {
          // Hiển thị song song bản gốc và bản dịch
          setTranslationResult({
            originalText: result.data.originalText,
            translatedText: result.data.translatedText,
            option: 'translate'
          });
          // Cập nhật text vùng soạn thảo bằng bản gốc để người dùng có thể sửa nếu muốn
          setDocumentText(result.data.originalText || '');
        }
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={async () => {
              // Lưu text trước khi back ra
              const currentText = mainTextRef.current?.innerText?.trim() || documentText.trim();
              if (accessToken && currentText && id && currentDocument) {
                try {
                  await translationHistoryAPI.update(accessToken, id, {
                    translatedText: currentText,
                  });
                } catch (error) {
                  console.error('Save before navigate error:', error);
                }
              }
              navigate('/list');
            }}
            style={{
              background: 'none',
              border: '1px solid #ccc',
              borderRadius: '4px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            ← 戻る
          </button>
          <div className="logo">ロゴ</div>
        </div>
        <div className="account-wrapper" ref={accountRef}>
          <button
            className="account-button"
            onClick={(e) => {
              e.stopPropagation();
              setShowAccountMenu((prev) => !prev);
            }}
          >
            <span className="account-icon">👤</span>
            <span className="account-label">アカウント</span>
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
        {isLoadingDocument ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666', flex: 1 }}>
            読み込み中...
          </div>
        ) : (
          <>
          <div className="main-text-area">
          <div className="translate-toolbar">
            <div className="selection-info">
              {selectedText
                ? `選択中のテキスト: "${selectedText.slice(0, 60)}${selectedText.length > 60 ? '...' : ''}"`
                : 'テキストを選択するか、全体を翻訳できます'}
              {saveMessage && (
                <span style={{ 
                  marginLeft: '12px', 
                  color: saveMessage.includes('失敗') ? '#e74c3c' : '#2ecc71',
                  fontSize: '13px',
                  fontWeight: '500'
                }}>
                  {saveMessage}
                </span>
              )}
            </div>
            <div className="toolbar-actions">
              <button
                className="toolbar-button"
                onClick={() => setShowGoogleTranslate(!showGoogleTranslate)}
                style={{
                  backgroundColor: showGoogleTranslate ? '#4285f4' : '#333',
                  color: 'white',
                }}
              >
                {showGoogleTranslate ? '✕ Google翻訳' : '🌐 Google翻訳'}
              </button>
              <button
                className="toolbar-button"
                onClick={() => handleTranslateOption('furigana')}
                disabled={isTranslating || provider === 'google'}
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
            </div>
          </div>

          <div className="split-view-container">
            <TranslationSplitView
              original={translationResult?.originalText || documentText}
              translated={translationResult?.translatedText || ''}
              onOriginalChange={handleOriginalChange}
              onTranslatedChange={handleTranslatedChange}
            />
          </div>

          {dictionaryPopup.isVisible && (
            <>
              <div 
                className="dictionary-popup-backdrop"
                onClick={() => setDictionaryPopup(prev => ({ ...prev, isVisible: false }))}
              />
              <div className="dictionary-popup">
                <button
                  className="popup-close"
                  onClick={() => setDictionaryPopup(prev => ({ ...prev, isVisible: false }))}
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    background: 'none',
                    border: 'none',
                    fontSize: '24px',
                    cursor: 'pointer',
                    color: '#666',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '4px',
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#f0f0f0'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                >
                  ×
                </button>
                <div className="popup-word">{dictionaryPopup.text}</div>
                <div className="popup-result">
                  {dictionaryPopup.loading && (
                    <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                      取得中...
                    </div>
                  )}
                  {!dictionaryPopup.loading && dictionaryPopup.error && (
                    <div style={{ textAlign: 'center', padding: '20px', color: '#e74c3c' }}>
                      {dictionaryPopup.error}
                    </div>
                  )}
                  {!dictionaryPopup.loading && !dictionaryPopup.error && (
                    <>
                      <div><strong>フリガナ:</strong> {dictionaryPopup.furiganaResult || '―'}</div>
                      <div><strong>意味:</strong> {dictionaryPopup.definitionResult || '―'}</div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Google Translate Panel */}
          {showGoogleTranslate && (
            <>
              <div 
                className="google-translate-backdrop"
                onClick={() => setShowGoogleTranslate(false)}
              />
              <div className="google-translate-panel">
              <div className="google-translate-header">
                <h3>Google翻訳</h3>
                <button
                  className="google-translate-close"
                  onClick={() => setShowGoogleTranslate(false)}
                >
                  ×
                </button>
              </div>
              <div className="google-translate-content">
                <div className="google-translate-box">
                  <div className="google-translate-label">日本語</div>
                  <textarea
                    className="google-translate-input"
                    placeholder="ここに日本語を入力..."
                    value={googleTranslateText}
                    onChange={(e) => handleGoogleTranslateInput(e.target.value)}
                    rows={8}
                  />
                </div>
                <div className="google-translate-divider">
                  {isGoogleTranslating ? (
                    <div className="google-translate-loading">翻訳中...</div>
                  ) : (
                    <div className="google-translate-arrow">↓</div>
                  )}
                </div>
                <div className="google-translate-box">
                  <div className="google-translate-label">ベトナム語</div>
                  <textarea
                    className="google-translate-output"
                    placeholder="翻訳結果がここに表示されます..."
                    value={googleTranslatedText}
                    readOnly
                    rows={8}
                  />
                  {googleTranslateError && (
                    <div className={`google-translate-error ${googleTranslateError.includes('注意') ? 'warning' : ''}`}>
                      {googleTranslateError}
                    </div>
                  )}
                </div>
              </div>
            </div>
            </>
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
        </>
        )}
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

