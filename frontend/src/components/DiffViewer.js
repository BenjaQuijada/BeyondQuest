import React from 'react';
import * as Diff from 'diff';

const DiffViewer = ({ oldValue, newValue }) => {
  const diff = Diff.diffChars(String(oldValue || ""), String(newValue || ""));

  return (
    <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'monospace' }}>
      {diff.map((part, index) => {
        const color = part.added ? '#2ecc71' : part.removed ? '#e74c3c' : 'inherit';
        const backgroundColor = part.added ? 'rgba(46, 204, 113, 0.2)' : part.removed ? 'rgba(231, 76, 60, 0.2)' : 'transparent';
        
        // If it's a newline that was removed/added, we want to make it visible
        let text = part.value;
        if (text === '\n') {
           if (part.added || part.removed) {
             return <span key={index} style={{ backgroundColor, display: 'inline-block', width: '100%' }}><br/></span>;
           }
        }

        return (
          <span key={index} style={{ color, backgroundColor, borderRadius: '2px', padding: part.added || part.removed ? '0 2px' : 0 }}>
            {text}
          </span>
        );
      })}
    </div>
  );
};

export default DiffViewer;
