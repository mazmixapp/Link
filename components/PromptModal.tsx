import React, { useState, useEffect, useMemo } from 'react';
import type { IconConfig, PromptItem } from '../types';
import { PRESET_ICONS } from './iconRegistry';
import { ToolIconRenderer } from './ToolIconRenderer';

interface PromptModalProps {
  isOpen: boolean;
  boxTitle: string;
  initialPrompt: PromptItem | null; // null means creating a new prompt
  onClose: () => void;
  onSave: (prompt: PromptItem) => void;
  onDuplicate?: (prompt: PromptItem) => void;
  onDelete?: (promptId: string) => void;
}

const PROMPT_EMOJIS = [
  '📝', '✍️', '🎨', '💻', '🌐', '🤖', '✨', '💡', '🔍', '📊',
  '🎬', '🎵', '🚀', '🎯', '🧠', '📸', '📣', '📚', '⚡', '🛠️',
];

const COLOR_SWATCHES = [
  '#4F46E5', '#2563EB', '#0EA5E9', '#10B981', '#F59E0B',
  '#EF4444', '#EC4899', '#8B5CF6', '#1E293B', '#0F172A',
];

async function resizeImageFileToDataUrl(file: File): Promise<string> {
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read SVG'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (size - w) / 2;
        const y = (size - h) / 2;
        ctx.drawImage(img, x, y, w, h);
        resolve(canvas.toDataURL('image/png', 0.9));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const PromptModal: React.FC<PromptModalProps> = ({
  isOpen,
  boxTitle,
  initialPrompt,
  onClose,
  onSave,
  onDuplicate,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [icon, setIcon] = useState<IconConfig>({ type: 'emoji', value: '📝', bgColor: '#4F46E5' });
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [iconTab, setIconTab] = useState<'badge' | 'preset' | 'image'>('badge');
  const [presetSearch, setPresetSearch] = useState('');
  const [badgeMode, setBadgeMode] = useState<'emoji' | 'text'>('emoji');
  const [emojiOrText, setEmojiOrText] = useState('📝');
  const [bgColor, setBgColor] = useState('#4F46E5');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setCopied(false);
    setPresetSearch('');
    setShowIconPicker(false);

    if (initialPrompt) {
      setName(initialPrompt.name);
      setContent(initialPrompt.content);
      setIcon(initialPrompt.icon);
      if (initialPrompt.icon.type === 'preset') {
        setIconTab('preset');
      } else if (initialPrompt.icon.type === 'emoji') {
        setIconTab('badge');
        setBadgeMode('emoji');
        setEmojiOrText(initialPrompt.icon.value);
        setBgColor(initialPrompt.icon.bgColor);
      } else if (initialPrompt.icon.type === 'text') {
        setIconTab('badge');
        setBadgeMode('text');
        setEmojiOrText(initialPrompt.icon.value);
        setBgColor(initialPrompt.icon.bgColor);
      } else if (initialPrompt.icon.type === 'image') {
        setIconTab('image');
        setImageUrlInput(initialPrompt.icon.src);
      }
    } else {
      setName('');
      setContent('');
      setIcon({ type: 'emoji', value: '📝', bgColor: '#4F46E5' });
      setIconTab('badge');
      setBadgeMode('emoji');
      setEmojiOrText('📝');
      setBgColor('#4F46E5');
      setImageUrlInput('');
    }
  }, [isOpen, initialPrompt]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    if (!q) return PRESET_ICONS;
    return PRESET_ICONS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.key.toLowerCase().includes(q)
    );
  }, [presetSearch]);

  if (!isOpen) return null;

  const handleSelectBadge = (nextMode: 'emoji' | 'text', nextValue: string, nextColor: string) => {
    setBadgeMode(nextMode);
    setEmojiOrText(nextValue);
    setBgColor(nextColor);
    if (nextMode === 'emoji') {
      setIcon({ type: 'emoji', value: nextValue || '📝', bgColor: nextColor });
    } else {
      setIcon({
        type: 'text',
        value: (nextValue || 'PM').slice(0, 3),
        bgColor: nextColor,
        textColor: '#FFFFFF',
      });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setErrorMsg('');
      const dataUrl = await resizeImageFileToDataUrl(file);
      setImageUrlInput(dataUrl);
      setIcon({ type: 'image', src: dataUrl });
      setIconTab('image');
    } catch {
      setErrorMsg('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้ กรุณาลองไฟล์อื่น');
    }
  };

  const handleCopyContent = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy method
      const textarea = document.createElement('textarea');
      textarea.value = content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('กรุณากรอกชื่อ Prompt');
      return;
    }

    const savedPrompt: PromptItem = {
      id:
        initialPrompt?.id ||
        `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      content,
      icon,
      updatedAt: new Date().toISOString(),
    };
    onSave(savedPrompt);
  };

  const handleDuplicateCurrent = () => {
    if (!onDuplicate) return;
    const trimmedName = name.trim() || 'Prompt';
    const nextName =
      initialPrompt && trimmedName === initialPrompt.name
        ? `${trimmedName} (สำเนา)`
        : trimmedName;
    const clonedPrompt: PromptItem = {
      id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: nextName,
      content,
      icon: { ...icon },
      updatedAt: new Date().toISOString(),
    };
    onDuplicate(clonedPrompt);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-modal-title"
    >
      <div
        className="w-full max-w-2xl bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <ToolIconRenderer icon={icon} name={name || 'Prompt'} className="w-11 h-11" />
            <div className="min-w-0">
              <h3 id="prompt-modal-title" className="text-lg font-bold text-slate-900 truncate">
                {initialPrompt ? name || 'แก้ไข Prompt' : 'เพิ่ม Prompt ใหม่'}
              </h3>
              <p className="text-xs text-slate-500 truncate">{boxTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors shrink-0"
            aria-label="ปิดหน้าต่าง"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4 flex-1">
          {errorMsg && (
            <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Name + Icon Toggle Row */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label htmlFor="prompt-name-input" className="block text-sm font-semibold text-slate-700 mb-1.5">
                ชื่อ Prompt
              </label>
              <input
                id="prompt-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น สรุปบทความ, เขียนโพสต์ขายสินค้า"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowIconPicker((prev) => !prev)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                showIconPicker
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>{showIconPicker ? 'ซ่อนตัวเลือกไอคอน' : 'เปลี่ยนไอคอน'}</span>
            </button>
          </div>

          {/* Expandable Icon Picker */}
          {showIconPicker && (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-700">เลือกรูปแบบไอคอน</span>
                <div className="flex p-1 bg-slate-200 rounded-lg gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIconTab('badge');
                      if (icon.type !== 'emoji' && icon.type !== 'text') {
                        handleSelectBadge(badgeMode, emojiOrText, bgColor);
                      }
                    }}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                      iconTab === 'badge' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    อีโมจิ / ตัวอักษร
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconTab('preset')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                      iconTab === 'preset' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    ไอคอน AI
                  </button>
                  <button
                    type="button"
                    onClick={() => setIconTab('image')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                      iconTab === 'image' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    รูปภาพ / อัปโหลด
                  </button>
                </div>
              </div>

              {iconTab === 'badge' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex p-1 bg-slate-200 rounded-lg gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectBadge('emoji', emojiOrText || '📝', bgColor)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                          badgeMode === 'emoji' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        อีโมจิ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectBadge(
                            'text',
                            (name.trim().slice(0, 2) || 'PM').toUpperCase(),
                            bgColor
                          )
                        }
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                          badgeMode === 'text' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        ตัวอักษร
                      </button>
                    </div>
                    <input
                      type="text"
                      value={emojiOrText}
                      maxLength={badgeMode === 'text' ? 3 : 4}
                      onChange={(e) => handleSelectBadge(badgeMode, e.target.value, bgColor)}
                      placeholder={badgeMode === 'emoji' ? 'ใส่อีโมจิ' : 'เช่น PM, AI'}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {badgeMode === 'emoji' && (
                    <div className="grid grid-cols-10 gap-1.5">
                      {PROMPT_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => handleSelectBadge('emoji', em, bgColor)}
                          className={`h-9 rounded-lg text-lg flex items-center justify-center transition-colors ${
                            emojiOrText === em && icon.type === 'emoji'
                              ? 'bg-indigo-100 ring-2 ring-indigo-500'
                              : 'bg-white hover:bg-slate-200 border border-slate-200'
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 mr-1">สีพื้นหลัง:</span>
                    {COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => handleSelectBadge(badgeMode, emojiOrText, swatch)}
                        className={`w-6 h-6 rounded-md border-2 transition-transform hover:scale-110 ${
                          bgColor === swatch ? 'border-slate-900 scale-110' : 'border-white shadow-sm'
                        }`}
                        style={{ backgroundColor: swatch }}
                        aria-label={`เลือกสี ${swatch}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => handleSelectBadge(badgeMode, emojiOrText, e.target.value)}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0"
                      aria-label="กำหนดสีเอง"
                    />
                  </div>
                </div>
              )}

              {iconTab === 'preset' && (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={(e) => setPresetSearch(e.target.value)}
                    placeholder="ค้นหาไอคอน..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-40 overflow-y-auto p-1">
                    {filteredPresets.map((preset) => {
                      const isSelected = icon.type === 'preset' && icon.key === preset.key;
                      const Comp = preset.component;
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => setIcon({ type: 'preset', key: preset.key })}
                          className={`flex flex-col items-center p-1.5 rounded-lg border transition-all ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/30'
                              : 'border-slate-200 bg-white hover:border-indigo-300'
                          }`}
                          title={preset.label}
                        >
                          <Comp className="w-8 h-8" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {iconTab === 'image' && (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setImageUrlInput(val);
                      if (val.trim()) {
                        setIcon({ type: 'image', src: val.trim() });
                      }
                    }}
                    placeholder="วางลิงก์รูปภาพ (https://...)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">หรืออัปโหลดรูปภาพจากเครื่อง</span>
                    <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                      เลือกไฟล์
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Prompt Content Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="prompt-content-textarea" className="text-sm font-semibold text-slate-700">
                เนื้อหา Prompt
              </label>
              <button
                type="button"
                onClick={handleCopyContent}
                disabled={!content}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  copied
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 disabled:opacity-40'
                }`}
              >
                {copied ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>คัดลอกแล้ว</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span>คัดลอก Prompt</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              id="prompt-content-textarea"
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="พิมพ์หรือวางข้อความ Prompt ที่นี่ แล้วกดบันทึก..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y bg-slate-50/50"
            />
            <div className="flex justify-between items-center mt-1.5 text-xs text-slate-400 tabular-nums">
              <span>สามารถแก้ไขเนื้อหาและกดบันทึกได้ตลอดเวลา</span>
              <span>{content.length} ตัวอักษร</span>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-200">
            <div className="flex items-center gap-2">
              {initialPrompt && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(initialPrompt.id)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                >
                  ลบ Prompt นี้
                </button>
              )}
              {initialPrompt && onDuplicate && (
                <button
                  type="button"
                  onClick={handleDuplicateCurrent}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 transition-colors whitespace-nowrap"
                  title="คัดลอกไอคอน ชื่อ และเนื้อหานี้สร้างเป็นอันใหม่เพื่อดัดแปลง"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <span>ทำสำเนาเพื่อดัดแปลง</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                ปิด
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors"
              >
                บันทึกเนื้อหา
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
