export type IconConfig =
  | { type: 'preset'; key: string }
  | { type: 'emoji'; value: string; bgColor: string }
  | { type: 'text'; value: string; bgColor: string; textColor?: string }
  | { type: 'image'; src: string };

export interface ToolItem {
  id: string;
  name: string;
  url: string;
  icon: IconConfig;
}

export interface CategoryBox {
  id: string;
  title: string;
  tools: ToolItem[];
}

export interface FavoritesBoxData {
  title: string;
  subtitle: string;
  tools: ToolItem[];
}

export interface PromptItem {
  id: string;
  name: string;
  content: string;
  icon: IconConfig;
  updatedAt?: string;
}

export interface PromptsBoxData {
  title: string;
  subtitle: string;
  prompts: PromptItem[];
  updatedAt?: string;
}