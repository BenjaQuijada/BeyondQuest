import React from 'react';
import * as Diff from 'diff';

const DiffViewer = ({ oldValue, newValue, mode = "obtained" }) => {
  const diff = Diff.diffChars(String(oldValue || ""), String(newValue || ""));

  return (
    <div style={{ 
      whiteSpace: 'pre-wrap', 
      wordBreak: 'break-all', 
      fontFamily: 'Consolas, Monaco, "Andale Mono", "Ubuntu Mono", monospace',
      fontSize: '0.95rem',
      lineHeight: '1.5',
      letterSpacing: '0.5px'
    }}>
      {diff.map((part, index) => {
        // Mode filtering to reconstruct the correct string
        if (mode === "obtained" && part.removed) {
          return null; // Skip expected chars not present in student's output
        }
        if (mode === "expected" && part.added) {
          return null; // Skip student's output chars not present in expected output
        }

        // Premium styling based on mode and part type
        let color = 'inherit';
        let backgroundColor = 'transparent';
        let border = 'none';
        let borderRadius = '3px';

        if (mode === "obtained" && part.added) {
          // Extra or incorrect characters printed by the user
          color = '#ff6b6b'; // Premium vibrant rose red
          backgroundColor = 'rgba(255, 107, 107, 0.15)';
          border = '1px solid rgba(255, 107, 107, 0.3)';
        } else if (mode === "expected" && part.removed) {
          // Characters expected but missed by the user
          color = '#00f0ff'; // Neon cyan (BeyondQuest branding!)
          backgroundColor = 'rgba(0, 240, 255, 0.1)';
          border = '1px dashed rgba(0, 240, 255, 0.4)';
        } else if (mode === "full") {
          // Legacy full diff (fallback)
          color = part.added ? '#2ecc71' : part.removed ? '#e74c3c' : 'inherit';
          backgroundColor = part.added ? 'rgba(46, 204, 113, 0.15)' : part.removed ? 'rgba(231, 76, 60, 0.15)' : 'transparent';
        }

        const text = part.value;

        // Visualize space character differences
        if (text === ' ' && ((mode === "obtained" && part.added) || (mode === "expected" && part.removed))) {
          return (
            <span 
              key={index} 
              style={{ 
                color, 
                backgroundColor, 
                border,
                borderRadius: '2px', 
                padding: '0 4px',
                fontStyle: 'normal',
                fontWeight: 'bold',
                display: 'inline-block',
                minWidth: '8px'
              }}
              title={mode === "obtained" ? "Espacio extra" : "Falta espacio"}
            >
              ·
            </span>
          );
        }

        // Visualize newline character differences
        if (text === '\n') {
          const isDiffNewline = (mode === "obtained" && part.added) || 
                              (mode === "expected" && part.removed) || 
                              (mode === "full" && (part.added || part.removed));
          
          if (isDiffNewline) {
            return (
              <span 
                key={index} 
                style={{ 
                  backgroundColor, 
                  color,
                  border,
                  display: 'inline-block', 
                  width: '100%',
                  height: '1.2em',
                  position: 'relative',
                  borderRadius: '2px',
                  verticalAlign: 'middle'
                }}
                title={mode === "obtained" ? "Salto de línea extra" : "Falta salto de línea"}
              >
                <span style={{ opacity: 0.6, fontSize: '0.8rem', paddingLeft: '4px', fontStyle: 'italic' }}>
                  {mode === "obtained" ? "↵ (salto de línea extra)" : "↵ (falta salto de línea)"}
                </span>
                <br/>
              </span>
            );
          }
        }

        return (
          <span 
            key={index} 
            style={{ 
              color, 
              backgroundColor, 
              border,
              borderRadius, 
              padding: (part.added || part.removed) ? '1px 3px' : '0 1px',
              transition: 'all 0.2s ease'
            }}
          >
            {text}
          </span>
        );
      })}
    </div>
  );
};

export default DiffViewer;
