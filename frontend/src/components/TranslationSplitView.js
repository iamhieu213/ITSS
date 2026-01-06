import React from 'react';
import './TranslationSplitView.css';

export default function TranslationSplitView({ 
  original, 
  translated 
}) {
  return (
    <div className="split-view">
      <div className="split-column original">
        <h3>原文</h3>
        <div className="split-content">
          {original || <span className="placeholder">原文がここに表示されます</span>}
        </div>
      </div>
      <div className="split-column translated">
        <h3>翻訳</h3>
        <div className="split-content">
          {translated || <span className="placeholder">翻訳結果がここに表示されます</span>}
        </div>
      </div>
    </div>
  );
}
