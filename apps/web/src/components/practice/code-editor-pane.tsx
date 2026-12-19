'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Copy, Check, Minus, Plus, RotateCcw } from 'lucide-react';

interface CodeEditorPaneProps {
  code: string;
  onChange: (nextCode: string) => void;
  language: string;
  onReset: () => void;
  readOnly?: boolean;
}

export const CodeEditorPane: React.FC<CodeEditorPaneProps> = ({
  code,
  onChange,
  language,
  onReset,
  readOnly = false,
}) => {
  const tComp = useTranslations('Components');
  const tCommon = useTranslations('Common');
  const [fontSize, setFontSize] = useState<number>(13);
  const [copied, setCopied] = useState<boolean>(false);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const lineCount = useMemo(() => Math.max(code.split('\n').length, 10), [code]);

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const indent = '    ';
      const updated = code.substring(0, start) + indent + code.substring(end);
      onChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + indent.length;
        }
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {}
  };

  return (
    <div className="rounded-3xl border border-slate-900/10 shadow-editorial-sm bg-white flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-2.5 bg-brand-cream/70 border-b border-slate-900/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold uppercase text-brand-ink">
            {language === 'python' ? 'main.py' : 'main.js'}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-900/10 text-[10px] font-mono text-brand-ink/70 uppercase">
            {tComp('tabSpaces')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFontSize((f) => Math.max(11, f - 1))}
            className="p-1.5 rounded-xl border border-slate-900/15 bg-white hover:bg-brand-cream/50 text-brand-ink"
            aria-label={tComp('decreaseFont')}
            title={tComp('decreaseFont')}
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="text-[11px] font-mono px-1 text-brand-ink/75">{fontSize}px</span>
          <button
            type="button"
            onClick={() => setFontSize((f) => Math.min(18, f + 1))}
            className="p-1.5 rounded-xl border border-slate-900/15 bg-white hover:bg-brand-cream/50 text-brand-ink"
            aria-label={tComp('increaseFont')}
            title={tComp('increaseFont')}
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1.5 rounded-xl border border-slate-900/15 bg-white hover:bg-brand-cream/50 text-[11px] font-bold text-brand-ink inline-flex items-center gap-1"
          >
            {copied ? <Check className="w-3 h-3 text-brand-orange" /> : <Copy className="w-3 h-3" />}
            {copied ? tComp('copied') : tComp('copy')}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="px-2.5 py-1.5 rounded-xl border border-slate-900/15 bg-white hover:bg-brand-cream/50 text-[11px] font-bold text-brand-ink inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> {tCommon('reset')}
          </button>
        </div>
      </div>

      {/* Line Gutter + Editor Surface */}
      <div className="relative flex h-[280px] sm:h-[340px] bg-white min-w-0">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-10 shrink-0 py-3 px-2 bg-brand-cream/55 border-r border-slate-900/10 text-right font-mono text-brand-ink/50 select-none overflow-hidden"
          style={{ fontSize: `${fontSize}px`, lineHeight: '1.55' }}
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i + 1}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          aria-label={tComp('codeEditorAria')}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          readOnly={readOnly}
          value={code}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 w-full min-w-0 py-3 px-3 bg-white font-mono text-brand-ink resize-none focus:outline-none overflow-auto whitespace-pre"
          style={{ fontSize: `${fontSize}px`, lineHeight: '1.55', tabSize: 4 }}
        />
      </div>
    </div>
  );
};
