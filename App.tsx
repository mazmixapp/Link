import React, { useState, useEffect, useRef } from 'react';
import CategoryCard from './components/CategoryCard';
import type { CategoryBox, FavoritesBoxData, IconConfig, PromptItem, PromptsBoxData, ToolItem } from './types';
import { DEFAULT_CATEGORIES, DEFAULT_FAVORITES, DEFAULT_PROMPTS } from './defaultData';
import { ToolIconRenderer } from './components/ToolIconRenderer';
import { ToolEditorModal } from './components/ToolEditorModal';
import { PromptModal } from './components/PromptModal';
import { reorderList, useLongPressDrag } from './hooks/useLongPressDrag';

declare const __APP_BUILD_TIME__: string | undefined;

const STORAGE_KEY = 'best_ai_tools_custom_data_v1';

interface StoredWorkspaceData {
  favorites: FavoritesBoxData;
  categories: CategoryBox[];
  promptsBox: PromptsBoxData;
}

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

function isValidIconConfig(icon: unknown): icon is IconConfig {
  if (!icon || typeof icon !== 'object') return false;
  const candidate = icon as Record<string, unknown>;
  if (candidate.type === 'preset') return typeof candidate.key === 'string';
  if (candidate.type === 'emoji') {
    return typeof candidate.value === 'string' && typeof candidate.bgColor === 'string';
  }
  if (candidate.type === 'text') {
    return typeof candidate.value === 'string' && typeof candidate.bgColor === 'string';
  }
  if (candidate.type === 'image') {
    return (
      typeof candidate.src === 'string' &&
      (/^https?:\/\//i.test(candidate.src) || /^data:image\//i.test(candidate.src))
    );
  }
  return false;
}

function sanitizeToolsList(rawTools: unknown): ToolItem[] | null {
  if (!Array.isArray(rawTools)) return null;
  const sanitized: ToolItem[] = [];
  for (const item of rawTools) {
    if (!item || typeof item !== 'object') return null;
    const t = item as Record<string, unknown>;
    if (typeof t.name !== 'string' || typeof t.url !== 'string' || !isSafeHttpUrl(t.url)) {
      return null;
    }
    const icon: IconConfig = isValidIconConfig(t.icon)
      ? t.icon
      : { type: 'text', value: t.name.trim().slice(0, 2).toUpperCase() || 'AI', bgColor: '#4F46E5' };
    sanitized.push({
      id: typeof t.id === 'string' && t.id ? t.id : `tool-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: t.name.trim() || 'Untitled',
      url: t.url.trim(),
      icon,
    });
  }
  return sanitized;
}

function sanitizePromptsList(rawPrompts: unknown): PromptItem[] | null {
  if (!Array.isArray(rawPrompts)) return null;
  const sanitized: PromptItem[] = [];
  for (const item of rawPrompts) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    const rawName = typeof p.name === 'string' ? p.name : typeof p.title === 'string' ? p.title : '';
    const rawContent = typeof p.content === 'string' ? p.content : typeof p.text === 'string' ? p.text : '';
    if (!rawName.trim() && !rawContent.trim()) continue;
    const icon: IconConfig = isValidIconConfig(p.icon)
      ? p.icon
      : { type: 'emoji', value: '📝', bgColor: '#4F46E5' };
    sanitized.push({
      id: typeof p.id === 'string' && p.id ? p.id : `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: rawName.trim() || 'Prompt',
      content: rawContent,
      icon,
      ...(typeof p.updatedAt === 'string' && p.updatedAt ? { updatedAt: p.updatedAt } : {}),
    });
  }
  return sanitized;
}

function loadStoredData(): StoredWorkspaceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { favorites: DEFAULT_FAVORITES, categories: DEFAULT_CATEGORIES, promptsBox: DEFAULT_PROMPTS };
    }
    const parsed = JSON.parse(raw) as Partial<StoredWorkspaceData>;
    if (
      parsed &&
      parsed.favorites &&
      Array.isArray(parsed.favorites.tools) &&
      Array.isArray(parsed.categories)
    ) {
      const validPromptsBox =
        parsed.promptsBox && Array.isArray(parsed.promptsBox.prompts)
          ? parsed.promptsBox
          : DEFAULT_PROMPTS;
      return {
        favorites: parsed.favorites,
        categories: parsed.categories,
        promptsBox: validPromptsBox,
      };
    }
  } catch {
    // Fallback to defaults if storage is corrupted
  }
  return { favorites: DEFAULT_FAVORITES, categories: DEFAULT_CATEGORIES, promptsBox: DEFAULT_PROMPTS };
}

const Lightning: React.FC = () => (
  <svg
    className="absolute top-0 left-0 w-1/2 h-auto text-blue-400 opacity-20 transform -translate-x-1/4 -translate-y-1/4 pointer-events-none"
    viewBox="0 0 800 800"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M427 0L250 311H415L322 800L650 254H427L500 0H427Z" fill="currentColor" />
  </svg>
);

type EditingTarget =
  | { kind: 'favorites'; tool: ToolItem | null }
  | { kind: 'category'; categoryId: string; tool: ToolItem | null };

type PendingDeleteAction =
  | { kind: 'favorite-tool'; toolId: string; label: string }
  | { kind: 'category-tool'; categoryId: string; toolId: string; label: string }
  | { kind: 'category-box'; categoryId: string; label: string; toolCount: number }
  | { kind: 'prompt'; promptId: string; label: string };

const App: React.FC = () => {
  const initial = loadStoredData();
  const [favorites, setFavorites] = useState<FavoritesBoxData>(initial.favorites);
  const [categories, setCategories] = useState<CategoryBox[]>(initial.categories);
  const [promptsBox, setPromptsBox] = useState<PromptsBoxData>(initial.promptsBox);

  // Edit mode state: either global edit-all or per-box editing
  const [editAll, setEditAll] = useState(false);
  const [editingBoxIds, setEditingBoxIds] = useState<Record<string, boolean>>({});
  const [editorTarget, setEditorTarget] = useState<EditingTarget | null>(null);
  const [promptTarget, setPromptTarget] = useState<{ isOpen: boolean; prompt: PromptItem | null }>({
    isOpen: false,
    prompt: null,
  });
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteAction | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'warning' | 'error'; message: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const workspaceRef = useRef<StoredWorkspaceData>({ favorites, categories, promptsBox });
  workspaceRef.current = { favorites, categories, promptsBox };

  const persistWorkspaceNow = (next: StoredWorkspaceData): boolean => {
    workspaceRef.current = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch {
      setStatusNotice({
        type: 'warning',
        message: 'พื้นที่เก็บข้อมูลในเบราว์เซอร์เต็ม ข้อมูลบางส่วนอาจไม่ถูกบันทึกหลังรีเฟรช (ลองลดขนาดรูปไอคอนหรือส่งออกไฟล์เก็บไว้)',
      });
      return false;
    }
  };

  // Persist to localStorage whenever data changes
  useEffect(() => {
    persistWorkspaceNow({ favorites, categories, promptsBox });
  }, [favorites, categories, promptsBox]);

  // Keep workspace synced if modified in another browser tab
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as Partial<StoredWorkspaceData>;
        if (
          parsed &&
          parsed.favorites &&
          Array.isArray(parsed.favorites.tools) &&
          Array.isArray(parsed.categories)
        ) {
          const nextPromptsBox =
            parsed.promptsBox && Array.isArray(parsed.promptsBox.prompts)
              ? parsed.promptsBox
              : DEFAULT_PROMPTS;
          const nextWorkspace: StoredWorkspaceData = {
            favorites: parsed.favorites,
            categories: parsed.categories,
            promptsBox: nextPromptsBox,
          };
          workspaceRef.current = nextWorkspace;
          setFavorites(nextWorkspace.favorites);
          setCategories(nextWorkspace.categories);
          setPromptsBox(nextWorkspace.promptsBox);
        }
      } catch {
        // Ignore malformed cross-tab updates
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  useEffect(() => {
    if (!pendingDelete) return;
    const handleCaptureEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPendingDelete(null);
      }
    };
    window.addEventListener('keydown', handleCaptureEscape, true);
    return () => window.removeEventListener('keydown', handleCaptureEscape, true);
  }, [pendingDelete]);

  const isFavoritesEditing = editAll || Boolean(editingBoxIds['favorites']);
  const isPromptsEditing = editAll || Boolean(editingBoxIds['prompts']);

  const toggleBoxEditing = (boxId: string) => {
    if (editAll) {
      setEditAll(false);
      setEditingBoxIds({});
      return;
    }
    setEditingBoxIds((prev) => ({
      ...prev,
      [boxId]: !prev[boxId],
    }));
  };

  const toggleEditAll = () => {
    if (editAll) {
      setEditAll(false);
      setEditingBoxIds({});
    } else {
      setEditAll(true);
    }
  };

  const getBuildDate = () => {
    if (typeof __APP_BUILD_TIME__ === 'string' && __APP_BUILD_TIME__) {
      const parsed = new Date(__APP_BUILD_TIME__);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  };

  const getFormattedDateTime = () => {
    const date = getBuildDate();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}/${month}/${day} ${hours}:${minutes}:${seconds}`;
  };

  // --- Favorites Handlers ---
  const handleSaveFavoriteTool = (savedTool: ToolItem) => {
    setFavorites((prev) => {
      const exists = prev.tools.some((t) => t.id === savedTool.id);
      return {
        ...prev,
        tools: exists
          ? prev.tools.map((t) => (t.id === savedTool.id ? savedTool : t))
          : [...prev.tools, savedTool],
      };
    });
    setEditorTarget(null);
  };

  const handleDeleteFavoriteTool = (toolId: string) => {
    setFavorites((prev) => ({
      ...prev,
      tools: prev.tools.filter((t) => t.id !== toolId),
    }));
    setEditorTarget(null);
  };

  const handleMoveFavoriteTool = (index: number, direction: -1 | 1) => {
    setFavorites((prev) => {
      const next = reorderList(prev.tools, index, index + direction);
      return next === prev.tools ? prev : { ...prev, tools: next };
    });
  };

  const handleReorderFavoriteTool = (fromIndex: number, toIndex: number) => {
    setFavorites((prev) => {
      const next = reorderList(prev.tools, fromIndex, toIndex);
      return next === prev.tools ? prev : { ...prev, tools: next };
    });
  };

  // --- Category Handlers ---
  const handleCategoryTitleChange = (categoryId: string, newTitle: string) => {
    setCategories((prev) =>
      prev.map((cat) => (cat.id === categoryId ? { ...cat, title: newTitle } : cat))
    );
  };

  const handleSaveCategoryTool = (categoryId: string, savedTool: ToolItem) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const exists = cat.tools.some((t) => t.id === savedTool.id);
        return {
          ...cat,
          tools: exists
            ? cat.tools.map((t) => (t.id === savedTool.id ? savedTool : t))
            : [...cat.tools, savedTool],
        };
      })
    );
    setEditorTarget(null);
  };

  const handleDeleteCategoryTool = (categoryId: string, toolId: string) => {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === categoryId
          ? { ...cat, tools: cat.tools.filter((t) => t.id !== toolId) }
          : cat
      )
    );
    setEditorTarget(null);
  };

  const handleMoveCategoryTool = (
    categoryId: string,
    index: number,
    direction: -1 | 1
  ) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const next = reorderList(cat.tools, index, index + direction);
        return next === cat.tools ? cat : { ...cat, tools: next };
      })
    );
  };

  const handleReorderCategoryTool = (
    categoryId: string,
    fromIndex: number,
    toIndex: number
  ) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const next = reorderList(cat.tools, fromIndex, toIndex);
        return next === cat.tools ? cat : { ...cat, tools: next };
      })
    );
  };

  const handleAddNewCategoryBox = () => {
    const newId = `cat-${Date.now()}`;
    const newCategory: CategoryBox = {
      id: newId,
      title: 'หมวดหมู่ใหม่',
      tools: [],
    };
    setCategories((prev) => [...prev, newCategory]);
    setEditingBoxIds((prev) => ({ ...prev, [newId]: true }));
  };

  const handleDeleteCategoryBox = (categoryId: string) => {
    setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
  };

  // --- Prompts Handlers ---
  const commitPromptsBoxUpdate = (updater: (prev: PromptsBoxData) => PromptsBoxData): PromptsBoxData => {
    const current = workspaceRef.current;
    const basePromptsBox = current.promptsBox;
    const updatedPromptsBox: PromptsBoxData = {
      ...updater(basePromptsBox),
      updatedAt: new Date().toISOString(),
    };
    persistWorkspaceNow({
      ...current,
      promptsBox: updatedPromptsBox,
    });
    setPromptsBox(updatedPromptsBox);
    return updatedPromptsBox;
  };

  const handleSavePrompt = (savedPrompt: PromptItem) => {
    const stampedPrompt: PromptItem = {
      ...savedPrompt,
      updatedAt: savedPrompt.updatedAt || new Date().toISOString(),
    };
    commitPromptsBoxUpdate((prev) => {
      const exists = prev.prompts.some((p) => p.id === stampedPrompt.id);
      return {
        ...prev,
        prompts: exists
          ? prev.prompts.map((p) => (p.id === stampedPrompt.id ? stampedPrompt : p))
          : [...prev.prompts, stampedPrompt],
      };
    });
    setPromptTarget({ isOpen: false, prompt: null });
    setStatusNotice({ type: 'success', message: `บันทึก Prompt "${stampedPrompt.name}" เรียบร้อยแล้ว` });
  };

  const requestDeleteFavoriteTool = (toolId: string) => {
    const target = favorites.tools.find((t) => t.id === toolId);
    setPendingDelete({
      kind: 'favorite-tool',
      toolId,
      label: target?.name || 'รายการนี้',
    });
  };

  const requestDeleteCategoryTool = (categoryId: string, toolId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    const target = category?.tools.find((t) => t.id === toolId);
    setPendingDelete({
      kind: 'category-tool',
      categoryId,
      toolId,
      label: target?.name || 'รายการนี้',
    });
  };

  const requestDeleteCategoryBox = (category: CategoryBox) => {
    setPendingDelete({
      kind: 'category-box',
      categoryId: category.id,
      label: category.title || 'กล่องนี้',
      toolCount: category.tools.length,
    });
  };

  const requestDeletePrompt = (promptId: string) => {
    const target = workspaceRef.current.promptsBox.prompts.find((p) => p.id === promptId);
    setPendingDelete({
      kind: 'prompt',
      promptId,
      label: target?.name || 'Prompt นี้',
    });
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;

    if (pendingDelete.kind === 'favorite-tool') {
      handleDeleteFavoriteTool(pendingDelete.toolId);
      setStatusNotice({ type: 'success', message: `ลบ "${pendingDelete.label}" แล้ว` });
    } else if (pendingDelete.kind === 'category-tool') {
      handleDeleteCategoryTool(pendingDelete.categoryId, pendingDelete.toolId);
      setStatusNotice({ type: 'success', message: `ลบ "${pendingDelete.label}" แล้ว` });
    } else if (pendingDelete.kind === 'category-box') {
      handleDeleteCategoryBox(pendingDelete.categoryId);
      setStatusNotice({ type: 'success', message: `ลบกล่อง "${pendingDelete.label}" แล้ว` });
    } else if (pendingDelete.kind === 'prompt') {
      handleDeletePrompt(pendingDelete.promptId);
      setStatusNotice({ type: 'success', message: `ลบ Prompt "${pendingDelete.label}" แล้ว` });
    }

    setPendingDelete(null);
  };

  const handleDeletePrompt = (promptId: string) => {
    commitPromptsBoxUpdate((prev) => ({
      ...prev,
      prompts: prev.prompts.filter((p) => p.id !== promptId),
    }));
    setPromptTarget({ isOpen: false, prompt: null });
  };

  const handleDuplicatePrompt = (sourcePrompt: PromptItem, openAfterCopy = true) => {
    const clonedPrompt: PromptItem = {
      id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: sourcePrompt.name.endsWith('(สำเนา)')
        ? sourcePrompt.name
        : `${sourcePrompt.name} (สำเนา)`,
      content: sourcePrompt.content,
      icon: { ...sourcePrompt.icon },
      updatedAt: new Date().toISOString(),
    };

    commitPromptsBoxUpdate((prev) => {
      const idx = prev.prompts.findIndex((p) => p.id === sourcePrompt.id);
      if (idx === -1) {
        return { ...prev, prompts: [...prev.prompts, clonedPrompt] };
      }
      const next = [...prev.prompts];
      next.splice(idx + 1, 0, clonedPrompt);
      return { ...prev, prompts: next };
    });

    setStatusNotice({
      type: 'success',
      message: `คัดลอก "${sourcePrompt.name}" เพื่อดัดแปลงแล้ว`,
    });

    if (openAfterCopy) {
      setPromptTarget({ isOpen: true, prompt: clonedPrompt });
    }
  };

  const handleMovePrompt = (index: number, direction: -1 | 1) => {
    commitPromptsBoxUpdate((prev) => {
      const next = reorderList(prev.prompts, index, index + direction);
      return next === prev.prompts ? prev : { ...prev, prompts: next };
    });
  };

  const handleReorderPrompt = (fromIndex: number, toIndex: number) => {
    commitPromptsBoxUpdate((prev) => {
      const next = reorderList(prev.prompts, fromIndex, toIndex);
      return next === prev.prompts ? prev : { ...prev, prompts: next };
    });
  };

  const { dragState, startLongPress, shouldSuppressClick } = useLongPressDrag({
    onReorder: (scope, fromIndex, toIndex) => {
      if (scope === 'favorites') {
        handleReorderFavoriteTool(fromIndex, toIndex);
      } else if (scope === 'prompts') {
        handleReorderPrompt(fromIndex, toIndex);
      } else if (scope.startsWith('category:')) {
        const categoryId = scope.slice('category:'.length);
        handleReorderCategoryTool(categoryId, fromIndex, toIndex);
      }
    },
  });

  const draggedPreviewItem: { name: string; icon: IconConfig } | null = (() => {
    if (!dragState) return null;
    if (dragState.scope === 'favorites') {
      const tool = favorites.tools[dragState.fromIndex];
      return tool ? { name: tool.name, icon: tool.icon } : null;
    }
    if (dragState.scope === 'prompts') {
      const prompt = promptsBox.prompts[dragState.fromIndex];
      return prompt ? { name: prompt.name, icon: prompt.icon } : null;
    }
    if (dragState.scope.startsWith('category:')) {
      const categoryId = dragState.scope.slice('category:'.length);
      const category = categories.find((c) => c.id === categoryId);
      const tool = category?.tools[dragState.fromIndex];
      return tool ? { name: tool.name, icon: tool.icon } : null;
    }
    return null;
  })();

  const handleResetDefaults = () => {
    workspaceRef.current = {
      favorites: DEFAULT_FAVORITES,
      categories: DEFAULT_CATEGORIES,
      promptsBox: DEFAULT_PROMPTS,
    };
    setFavorites(DEFAULT_FAVORITES);
    setCategories(DEFAULT_CATEGORIES);
    setPromptsBox(DEFAULT_PROMPTS);
    setEditAll(false);
    setEditingBoxIds({});
    setShowResetConfirm(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setStatusNotice({ type: 'success', message: 'รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้นแล้ว' });
  };

  const handleExportData = () => {
    try {
      const current = workspaceRef.current;
      const exportPrompts: PromptItem[] = Array.isArray(current.promptsBox?.prompts)
        ? current.promptsBox.prompts.map((p) => ({
            id: p.id,
            name: p.name,
            content: typeof p.content === 'string' ? p.content : '',
            icon: p.icon,
            ...(p.updatedAt ? { updatedAt: p.updatedAt } : {}),
          }))
        : [];
      const exportPromptsBox: PromptsBoxData = {
        title: current.promptsBox?.title || DEFAULT_PROMPTS.title,
        subtitle: current.promptsBox?.subtitle ?? DEFAULT_PROMPTS.subtitle,
        updatedAt: current.promptsBox?.updatedAt || new Date().toISOString(),
        prompts: exportPrompts,
      };
      const exportPayload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        favorites: current.favorites,
        categories: current.categories,
        promptsBox: exportPromptsBox,
      };
      const jsonString = JSON.stringify(exportPayload, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}-${String(now.getSeconds()).padStart(2, '0')}`;
      link.href = url;
      link.download = `best-ai-tools-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusNotice({
        type: 'success',
        message: `ส่งออกไฟล์เรียบร้อยแล้ว (โปรด ${current.favorites.tools.length} · หมวดหมู่ ${current.categories.length} · Prompt ${exportPrompts.length} รายการ รวมที่เขียนใหม่และแก้ไขล่าสุด)`,
      });
    } catch {
      setStatusNotice({ type: 'error', message: 'ไม่สามารถส่งออกไฟล์ได้ กรุณาลองใหม่อีกครั้ง' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const rawText = await file.text();
      const cleanText = rawText.replace(/^\uFEFF/, '').trim();
      const parsed = JSON.parse(cleanText) as Record<string, unknown>;

      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid format');
      }

      const rawFav = parsed.favorites as Record<string, unknown> | undefined;
      const rawCats = parsed.categories;
      const rawPromptsContainer =
        parsed.promptsBox ?? parsed.promptBox ?? parsed.prompts;

      let nextFavorites = favorites;
      let nextCategories = categories;
      let importedTools = false;

      if (rawFav && typeof rawFav === 'object' && Array.isArray(rawCats)) {
        const favTools = sanitizeToolsList(rawFav.tools);
        if (!favTools) {
          throw new Error('Invalid favorites tools');
        }

        nextFavorites = {
          title: typeof rawFav.title === 'string' && rawFav.title.trim() ? rawFav.title : DEFAULT_FAVORITES.title,
          subtitle: typeof rawFav.subtitle === 'string' ? rawFav.subtitle : DEFAULT_FAVORITES.subtitle,
          tools: favTools,
        };

        const builtCategories: CategoryBox[] = [];
        for (const item of rawCats) {
          if (!item || typeof item !== 'object') {
            throw new Error('Invalid category');
          }
          const cat = item as Record<string, unknown>;
          const catTools = sanitizeToolsList(cat.tools);
          if (!catTools || typeof cat.title !== 'string') {
            throw new Error('Invalid category tools');
          }
          builtCategories.push({
            id: typeof cat.id === 'string' && cat.id ? cat.id : `cat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: cat.title.trim() || 'หมวดหมู่',
            tools: catTools,
          });
        }

        if (builtCategories.length === 0) {
          throw new Error('Empty categories');
        }
        nextCategories = builtCategories;
        importedTools = true;
      }

      let nextPromptsBox = promptsBox;
      let hasPromptsInFile = false;

      if (rawPromptsContainer && typeof rawPromptsContainer === 'object') {
        if (Array.isArray(rawPromptsContainer)) {
          const importedPrompts = sanitizePromptsList(rawPromptsContainer);
          if (!importedPrompts) {
            throw new Error('Invalid prompts array');
          }
          nextPromptsBox = {
            title: promptsBox.title || DEFAULT_PROMPTS.title,
            subtitle: promptsBox.subtitle || DEFAULT_PROMPTS.subtitle,
            prompts: importedPrompts,
          };
          hasPromptsInFile = true;
        } else {
          const rawPromptsObj = rawPromptsContainer as Record<string, unknown>;
          const importedPrompts = sanitizePromptsList(rawPromptsObj.prompts);
          if (!importedPrompts) {
            throw new Error('Invalid prompts object');
          }
          nextPromptsBox = {
            title:
              typeof rawPromptsObj.title === 'string' && rawPromptsObj.title.trim()
                ? rawPromptsObj.title
                : DEFAULT_PROMPTS.title,
            subtitle:
              typeof rawPromptsObj.subtitle === 'string'
                ? rawPromptsObj.subtitle
                : DEFAULT_PROMPTS.subtitle,
            prompts: importedPrompts,
            ...(typeof rawPromptsObj.updatedAt === 'string' && rawPromptsObj.updatedAt
              ? { updatedAt: rawPromptsObj.updatedAt }
              : {}),
          };
          hasPromptsInFile = true;
        }
      }

      if (!importedTools && !hasPromptsInFile) {
        throw new Error('No recognizable data in file');
      }

      const payload: StoredWorkspaceData = {
        favorites: nextFavorites,
        categories: nextCategories,
        promptsBox: nextPromptsBox,
      };
      workspaceRef.current = payload;

      let storageFailed = false;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        storageFailed = true;
      }

      setFavorites(nextFavorites);
      setCategories(nextCategories);
      setPromptsBox(nextPromptsBox);
      setEditAll(false);
      setEditingBoxIds({});

      if (storageFailed) {
        setStatusNotice({
          type: 'warning',
          message: `นำเข้าข้อมูลแล้ว (Prompt ${nextPromptsBox.prompts.length} รายการ) แต่พื้นที่เบราว์เซอร์เต็ม ข้อมูลอาจไม่ถูกบันทึกหลังรีเฟรช`,
        });
      } else if (!hasPromptsInFile) {
        setStatusNotice({
          type: 'warning',
          message:
            'นำเข้าเครื่องมือแล้ว แต่ไม่พบข้อมูล "รวม Prompt" ในไฟล์นี้ (ไฟล์อาจถูกส่งออกจากหน้าเว็บเวอร์ชันเก่า หรือยังไม่ได้กดอัปเดตหน้าเว็บ)',
        });
      } else {
        setStatusNotice({
          type: 'success',
          message: `นำเข้าข้อมูลเรียบร้อยแล้ว (โปรด ${nextFavorites.tools.length} · หมวดหมู่ ${nextCategories.length} · Prompt ${nextPromptsBox.prompts.length} รายการ)`,
        });
      }
    } catch {
      setStatusNotice({
        type: 'error',
        message: 'ไฟล์ไม่ถูกต้อง กรุณาเลือกไฟล์ .json ที่ส่งออกจากหน้าเว็บนี้',
      });
    }
  };

  const modalBoxTitle =
    editorTarget?.kind === 'favorites'
      ? favorites.title
      : editorTarget?.kind === 'category'
      ? categories.find((c) => c.id === editorTarget.categoryId)?.title || ''
      : '';

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-blue-500 via-indigo-700 to-purple-900 text-white font-sans overflow-x-hidden">
      <Lightning />

      {/* Top Right User Profile */}
      <div className="absolute top-5 right-5 flex items-center space-x-3 z-10">
        <div className="text-right">
          <p className="font-semibold text-sm">SAMAPHON</p>
          <p className="text-xs text-gray-300">Ai share</p>
        </div>
        {!avatarError ? (
          <img
            src="https://picsum.photos/seed/user/40/40"
            alt="User Avatar"
            referrerPolicy="no-referrer"
            onError={() => setAvatarError(true)}
            className="w-10 h-10 rounded-full border-2 border-white object-cover"
          />
        ) : (
          <div className="w-10 h-10 rounded-full border-2 border-white bg-indigo-500 flex items-center justify-center font-bold text-sm">
            SA
          </div>
        )}
      </div>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-0">
        <div className="text-center mb-8 pt-6 sm:pt-0">
          <span className="inline-block bg-green-400 text-green-900 text-xs font-bold px-4 py-1 rounded-full mb-4 tabular-nums">
            อัปเดตล่าสุด: {getFormattedDateTime()}
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
            เพิ่มประสิทธิภาพการทำงานด้วย
            <br />
            <span className="text-cyan-300 tabular-nums">
              The Best Ai{'\u00A0\u00A0\u00A0'}
              <span className="inline-block whitespace-nowrap">{getFormattedDateTime()}</span>
            </span>
          </h1>
        </div>

        {/* Workspace Controls Bar */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 mb-5">
          <button
            type="button"
            onClick={toggleEditAll}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-md whitespace-nowrap ${
              editAll
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm'
            }`}
          >
            {editAll ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span>เสร็จสิ้นการแก้ไข</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>แก้ไขทั้งหมด</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleAddNewCategoryBox}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm transition-all shadow-md whitespace-nowrap"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>เพิ่มกล่องใหม่</span>
          </button>

          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm transition-all shadow-md whitespace-nowrap"
            title="บันทึกข้อมูลทั้งหมดเป็นไฟล์ .json เพื่อนำไปใช้เครื่องอื่น"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
            </svg>
            <span>ส่งออกข้อมูล</span>
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm transition-all shadow-md whitespace-nowrap"
            title="นำเข้าข้อมูลจากไฟล์ .json"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M16 10l-4-4m0 0L8 10m4-4v12" />
            </svg>
            <span>นำเข้าข้อมูล</span>
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="นำเข้าไฟล์ข้อมูล JSON"
          />

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-white/10 hover:bg-red-500/30 text-white/90 border border-white/20 backdrop-blur-sm transition-all whitespace-nowrap"
            title="รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้น"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>รีเซ็ต</span>
          </button>
        </div>

        {statusNotice && (
          <div
            role="status"
            className={`mb-5 px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between gap-3 backdrop-blur-md shadow-md ${
              statusNotice.type === 'success'
                ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-100'
                : statusNotice.type === 'warning'
                ? 'bg-amber-500/25 border-amber-300/50 text-amber-100'
                : 'bg-red-500/25 border-red-300/50 text-red-100'
            }`}
          >
            <span>{statusNotice.message}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-white/80 hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-white/10"
              aria-label="ปิดการแจ้งเตือน"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Favorite Box */}
        <div
          className={`bg-gradient-to-r from-amber-500/20 via-indigo-900/40 to-purple-900/40 border backdrop-blur-md rounded-2xl p-6 mb-8 shadow-xl relative overflow-hidden transition-all ${
            isFavoritesEditing ? 'border-amber-400 ring-2 ring-amber-400/60' : 'border-amber-400/30'
          }`}
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/10 rounded-full blur-2xl pointer-events-none"></div>

          <header className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <span className="text-2xl shrink-0">⭐</span>
              {isFavoritesEditing ? (
                <div className="flex-1 min-w-0 space-y-1.5 max-w-md">
                  <input
                    type="text"
                    value={favorites.title}
                    onChange={(e) =>
                      setFavorites((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="ชื่อหัวข้อกล่องโปรด"
                    aria-label="แก้ไขชื่อหัวข้อกล่องโปรด"
                    className="w-full px-3 py-1.5 rounded-lg bg-white/15 border border-amber-300/60 text-lg font-bold text-amber-200 placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <input
                    type="text"
                    value={favorites.subtitle}
                    onChange={(e) =>
                      setFavorites((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder="คำอธิบายย่อย"
                    aria-label="แก้ไขคำอธิบายกล่องโปรด"
                    className="w-full px-3 py-1 rounded-lg bg-white/10 border border-white/20 text-xs text-gray-200 placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              ) : (
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-amber-300 truncate">{favorites.title}</h2>
                  <p className="text-xs text-gray-300 truncate">{favorites.subtitle}</p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleBoxEditing('favorites')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isFavoritesEditing
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  : 'bg-white/15 text-amber-200 hover:bg-white/25 border border-white/15'
              }`}
              aria-label={isFavoritesEditing ? 'เสร็จสิ้นการแก้ไข Favorites' : 'แก้ไขกล่อง Favorites'}
            >
              {isFavoritesEditing ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>เสร็จสิ้น</span>
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  <span>แก้ไข</span>
                </>
              )}
            </button>
          </header>

          {isFavoritesEditing && favorites.tools.length > 1 && (
            <p className="text-xs text-amber-200/90 font-medium mb-3">
              กดค้างที่ปุ่มเพื่อลากย้ายตำแหน่งได้
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 text-center">
            {favorites.tools.map((tool, index) => {
              const isBeingDragged =
                dragState?.scope === 'favorites' && dragState.fromIndex === index;
              const isDropTarget =
                dragState?.scope === 'favorites' &&
                dragState.overIndex === index &&
                dragState.fromIndex !== index;

              return isFavoritesEditing ? (
                <div
                  key={tool.id}
                  data-drag-scope="favorites"
                  data-drag-index={index}
                  onPointerDown={(e) => startLongPress('favorites', index, tool.name, e)}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`relative flex flex-col items-center justify-start p-4 bg-white/15 border rounded-xl transition-all select-none cursor-grab active:cursor-grabbing group ${
                    isBeingDragged
                      ? 'opacity-35 scale-95 border-dashed border-amber-300'
                      : isDropTarget
                      ? 'border-amber-300 ring-2 ring-amber-300 bg-amber-400/20 scale-[1.04] shadow-lg'
                      : 'border-amber-300/40'
                  }`}
                  title="แตะเพื่อแก้ไข หรือกดค้างเพื่อลากย้ายตำแหน่ง"
                >
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={() => requestDeleteFavoriteTool(tool.id)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow z-10 cursor-pointer"
                    title={`ลบ ${tool.name}`}
                    aria-label={`ลบ ${tool.name}`}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (shouldSuppressClick()) return;
                      setEditorTarget({ kind: 'favorites', tool });
                    }}
                    className="flex flex-col items-center w-full focus:outline-none cursor-inherit"
                    title={`แก้ไข ${tool.name}`}
                  >
                    <div className="relative mb-3">
                      <ToolIconRenderer icon={tool.icon} name={tool.name} className="w-14 h-14 drop-shadow-md pointer-events-none" />
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors duration-200 truncate w-full">
                      {tool.name}
                    </span>
                  </button>

                  <div className="flex items-center justify-center gap-1.5 mt-2" data-no-drag="true">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveFavoriteTool(index, -1)}
                      className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white disabled:opacity-30 text-xs cursor-pointer"
                      title="เลื่อนซ้าย"
                      aria-label="เลื่อนซ้าย"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={index === favorites.tools.length - 1}
                      onClick={() => handleMoveFavoriteTool(index, 1)}
                      className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white disabled:opacity-30 text-xs cursor-pointer"
                      title="เลื่อนขวา"
                      aria-label="เลื่อนขวา"
                    >
                      →
                    </button>
                  </div>
                </div>
              ) : (
                <a
                  key={tool.id}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-start p-4 bg-white/10 hover:bg-white/20 border border-white/10 hover:border-amber-400/50 rounded-xl transition-all duration-300 transform hover:scale-105 hover:shadow-lg hover:shadow-amber-500/10 group"
                  aria-label={`Visit ${tool.name} website`}
                >
                  <div className="relative mb-3 transform transition-transform group-hover:scale-110">
                    <ToolIconRenderer icon={tool.icon} name={tool.name} className="w-14 h-14 drop-shadow-md" />
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors duration-200 break-words w-full">
                    {tool.name}
                  </span>
                </a>
              );
            })}

            {isFavoritesEditing && (
              <button
                type="button"
                onClick={() => setEditorTarget({ kind: 'favorites', tool: null })}
                className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-amber-300/60 bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 transition-colors min-h-[126px]"
              >
                <svg className="w-8 h-8 mb-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-xs font-semibold">เพิ่มเครื่องมือโปรด</span>
              </button>
            )}
          </div>
        </div>

        {/* Prompts Collection Box */}
        <div
          className={`bg-gradient-to-r from-cyan-500/20 via-indigo-900/40 to-blue-900/40 border backdrop-blur-md rounded-2xl p-6 mb-8 shadow-xl relative overflow-hidden transition-all ${
            isPromptsEditing ? 'border-cyan-300 ring-2 ring-cyan-300/60' : 'border-cyan-400/30'
          }`}
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/10 rounded-full blur-2xl pointer-events-none"></div>

          <header className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <span className="text-2xl shrink-0">💬</span>
              {isPromptsEditing ? (
                <div className="flex-1 min-w-0 space-y-1.5 max-w-md">
                  <input
                    type="text"
                    value={promptsBox.title}
                    onChange={(e) =>
                      commitPromptsBoxUpdate((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="ชื่อหัวข้อกล่องรวม Prompt"
                    aria-label="แก้ไขชื่อหัวข้อกล่องรวม Prompt"
                    className="w-full px-3 py-1.5 rounded-lg bg-white/15 border border-cyan-300/60 text-lg font-bold text-cyan-200 placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                  <input
                    type="text"
                    value={promptsBox.subtitle}
                    onChange={(e) =>
                      commitPromptsBoxUpdate((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder="คำอธิบายย่อย"
                    aria-label="แก้ไขคำอธิบายกล่องรวม Prompt"
                    className="w-full px-3 py-1 rounded-lg bg-white/10 border border-white/20 text-xs text-gray-200 placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>
              ) : (
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-cyan-300 truncate">{promptsBox.title}</h2>
                  <p className="text-xs text-gray-300 truncate">{promptsBox.subtitle}</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPromptTarget({ isOpen: true, prompt: null })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-400/20 hover:bg-cyan-400/30 text-cyan-200 border border-cyan-300/30 transition-colors whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>เพิ่ม Prompt</span>
              </button>

              <button
                type="button"
                onClick={() => toggleBoxEditing('prompts')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  isPromptsEditing
                    ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                    : 'bg-white/15 text-cyan-200 hover:bg-white/25 border border-white/15'
                }`}
                aria-label={isPromptsEditing ? 'เสร็จสิ้นการแก้ไขกล่องรวม Prompt' : 'แก้ไขกล่องรวม Prompt'}
              >
                {isPromptsEditing ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>เสร็จสิ้น</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    <span>แก้ไข</span>
                  </>
                )}
              </button>
            </div>
          </header>

          {isPromptsEditing && promptsBox.prompts.length > 1 && (
            <p className="text-xs text-cyan-200/90 font-medium mb-3">
              กดค้างที่ปุ่มเพื่อลากย้ายตำแหน่งได้
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 text-center">
            {promptsBox.prompts.map((prompt, index) => {
              const isBeingDragged =
                dragState?.scope === 'prompts' && dragState.fromIndex === index;
              const isDropTarget =
                dragState?.scope === 'prompts' &&
                dragState.overIndex === index &&
                dragState.fromIndex !== index;

              return isPromptsEditing ? (
                <div
                  key={prompt.id}
                  data-drag-scope="prompts"
                  data-drag-index={index}
                  onPointerDown={(e) => startLongPress('prompts', index, prompt.name, e)}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`relative flex flex-col items-center justify-start p-4 bg-white/15 border rounded-xl transition-all select-none cursor-grab active:cursor-grabbing group ${
                    isBeingDragged
                      ? 'opacity-35 scale-95 border-dashed border-cyan-300'
                      : isDropTarget
                      ? 'border-cyan-300 ring-2 ring-cyan-300 bg-cyan-400/20 scale-[1.04] shadow-lg'
                      : 'border-cyan-300/40'
                  }`}
                  title="แตะเพื่อแก้ไข หรือกดค้างเพื่อลากย้ายตำแหน่ง"
                >
                  <button
                    type="button"
                    data-no-drag="true"
                    onClick={() => requestDeletePrompt(prompt.id)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow z-10 cursor-pointer"
                    title={`ลบ ${prompt.name}`}
                    aria-label={`ลบ ${prompt.name}`}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (shouldSuppressClick()) return;
                      setPromptTarget({ isOpen: true, prompt });
                    }}
                    className="flex flex-col items-center w-full focus:outline-none cursor-inherit"
                    title={`เปิดแก้ไข ${prompt.name}`}
                  >
                    <div className="relative mb-3">
                      <ToolIconRenderer icon={prompt.icon} name={prompt.name} className="w-14 h-14 drop-shadow-md pointer-events-none" />
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center shadow">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-white group-hover:text-cyan-300 transition-colors duration-200 truncate w-full">
                      {prompt.name}
                    </span>
                  </button>

                  <div className="flex items-center justify-center gap-1 mt-2" data-no-drag="true">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMovePrompt(index, -1)}
                      className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white disabled:opacity-30 text-xs cursor-pointer"
                      title="เลื่อนซ้าย"
                      aria-label="เลื่อนซ้าย"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicatePrompt(prompt, true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-400/25 hover:bg-cyan-400/40 text-cyan-100 border border-cyan-300/30 text-xs font-medium whitespace-nowrap cursor-pointer"
                      title="คัดลอกไอคอน ชื่อ และข้อมูลด้านในเพื่อดัดแปลง"
                      aria-label={`คัดลอก ${prompt.name} เพื่อดัดแปลง`}
                    >
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>คัดลอก</span>
                    </button>
                    <button
                      type="button"
                      disabled={index === promptsBox.prompts.length - 1}
                      onClick={() => handleMovePrompt(index, 1)}
                      className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white disabled:opacity-30 text-xs cursor-pointer"
                      title="เลื่อนขวา"
                      aria-label="เลื่อนขวา"
                    >
                      →
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  key={prompt.id}
                  type="button"
                  onClick={() => setPromptTarget({ isOpen: true, prompt })}
                  className="flex flex-col items-center justify-start p-4 bg-white/10 hover:bg-white/20 border border-white/10 hover:border-cyan-400/50 rounded-xl transition-all duration-300 transform hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/10 group text-center focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  aria-label={`เปิด Prompt ${prompt.name}`}
                >
                  <div className="relative mb-3 transform transition-transform group-hover:scale-110">
                    <ToolIconRenderer icon={prompt.icon} name={prompt.name} className="w-14 h-14 drop-shadow-md" />
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-cyan-300 transition-colors duration-200 break-words w-full">
                    {prompt.name}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setPromptTarget({ isOpen: true, prompt: null })}
              className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-cyan-300/60 bg-cyan-400/10 hover:bg-cyan-400/20 text-cyan-200 transition-colors min-h-[126px]"
            >
              <svg className="w-8 h-8 mb-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span className="text-xs font-semibold">เพิ่ม Prompt</span>
            </button>
          </div>
        </div>

        {/* Category Boxes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              isEditing={editAll || Boolean(editingBoxIds[category.id])}
              canDeleteBox={categories.length > 1}
              dragState={dragState}
              onStartLongPress={startLongPress}
              shouldSuppressClick={shouldSuppressClick}
              onToggleEdit={() => toggleBoxEditing(category.id)}
              onTitleChange={(newTitle) => handleCategoryTitleChange(category.id, newTitle)}
              onEditTool={(tool) =>
                setEditorTarget({ kind: 'category', categoryId: category.id, tool })
              }
              onAddTool={() =>
                setEditorTarget({ kind: 'category', categoryId: category.id, tool: null })
              }
              onDeleteTool={(toolId) => requestDeleteCategoryTool(category.id, toolId)}
              onMoveTool={(index, dir) => handleMoveCategoryTool(category.id, index, dir)}
              onDeleteBox={() => requestDeleteCategoryBox(category)}
            />
          ))}
        </div>
      </main>

      {/* Tool Editor Modal */}
      <ToolEditorModal
        isOpen={editorTarget !== null}
        boxTitle={modalBoxTitle}
        initialTool={editorTarget?.tool ?? null}
        onClose={() => setEditorTarget(null)}
        onSave={(savedTool) => {
          if (!editorTarget) return;
          if (editorTarget.kind === 'favorites') {
            handleSaveFavoriteTool(savedTool);
          } else {
            handleSaveCategoryTool(editorTarget.categoryId, savedTool);
          }
        }}
        onDelete={(toolId) => {
          if (!editorTarget) return;
          if (editorTarget.kind === 'favorites') {
            requestDeleteFavoriteTool(toolId);
          } else {
            requestDeleteCategoryTool(editorTarget.categoryId, toolId);
          }
        }}
      />

      {/* Prompt Viewer & Editor Modal */}
      <PromptModal
        isOpen={promptTarget.isOpen}
        boxTitle={promptsBox.title}
        initialPrompt={promptTarget.prompt}
        onClose={() => setPromptTarget({ isOpen: false, prompt: null })}
        onSave={handleSavePrompt}
        onDuplicate={(clonedPrompt) => {
          const stampedClone: PromptItem = {
            ...clonedPrompt,
            updatedAt: clonedPrompt.updatedAt || new Date().toISOString(),
          };
          commitPromptsBoxUpdate((prev) => ({
            ...prev,
            prompts: [...prev.prompts, stampedClone],
          }));
          setPromptTarget({ isOpen: false, prompt: null });
          setStatusNotice({
            type: 'success',
            message: `สร้างสำเนา "${stampedClone.name}" เรียบร้อยแล้ว`,
          });
        }}
        onDelete={requestDeletePrompt}
      />

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          onClick={() => setPendingDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
        >
          <div
            className="w-full max-w-sm bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div className="min-w-0">
                <h3 id="delete-confirm-title" className="text-lg font-bold text-slate-900">
                  {pendingDelete.kind === 'favorite-tool' && 'ยืนยันการลบเครื่องมือโปรด?'}
                  {pendingDelete.kind === 'category-tool' && 'ยืนยันการลบเครื่องมือ?'}
                  {pendingDelete.kind === 'category-box' && 'ยืนยันการลบกล่องหมวดหมู่?'}
                  {pendingDelete.kind === 'prompt' && 'ยืนยันการลบ Prompt?'}
                </h3>
                <p className="text-sm text-slate-600 mt-1 break-words">
                  {pendingDelete.kind === 'favorite-tool' &&
                    `คุณต้องการลบ "${pendingDelete.label}" ออกจากเครื่องมือโปรดใช่หรือไม่`}
                  {pendingDelete.kind === 'category-tool' &&
                    `คุณต้องการลบ "${pendingDelete.label}" ออกจากกล่องนี้ใช่หรือไม่`}
                  {pendingDelete.kind === 'category-box' &&
                    `คุณต้องการลบกล่อง "${pendingDelete.label}"${
                      pendingDelete.toolCount > 0 ? ` (มี ${pendingDelete.toolCount} รายการอยู่ด้านใน)` : ''
                    } ใช่หรือไม่`}
                  {pendingDelete.kind === 'prompt' &&
                    `คุณต้องการลบ Prompt "${pendingDelete.label}" และเนื้อหาด้านในทั้งหมดใช่หรือไม่`}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                ยืนยันการลบ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          onClick={() => setShowResetConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
        >
          <div
            className="w-full max-w-sm bg-white text-slate-900 rounded-2xl shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="reset-confirm-title" className="text-lg font-bold text-slate-900">
              รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้น?
            </h3>
            <p className="text-sm text-slate-600">
              ชื่อหัวข้อ ไอคอน และลิงก์ที่คุณแก้ไขหรือเพิ่มไว้ทั้งหมดจะถูกคืนค่าเป็นรายการเริ่มต้น
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                ยืนยันการรีเซ็ต
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Drag Preview */}
      {dragState && draggedPreviewItem && (
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${dragState.pointerX}px, ${dragState.pointerY}px, 0) translate(-50%, -50%)`,
          }}
          className="fixed top-0 left-0 z-[70] pointer-events-none flex flex-col items-center justify-center px-4 py-3 rounded-2xl bg-slate-900/90 text-white border-2 border-amber-300 shadow-2xl scale-105 backdrop-blur-md"
        >
          <ToolIconRenderer
            icon={draggedPreviewItem.icon}
            name={draggedPreviewItem.name}
            className="w-12 h-12 drop-shadow-md mb-1.5"
          />
          <span className="text-xs font-bold whitespace-nowrap max-w-[140px] truncate">
            {draggedPreviewItem.name}
          </span>
        </div>
      )}
    </div>
  );
};

export default App;
