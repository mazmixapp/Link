import React from 'react';
import * as Icons from './icons';

export interface PresetIconEntry {
  key: string;
  label: string;
  component: React.FC<React.SVGProps<SVGSVGElement>>;
}

export const PRESET_ICONS: PresetIconEntry[] = [
  // Favorites & Google
  { key: 'gemini', label: 'Gemini', component: Icons.GeminiIcon },
  { key: 'google-flow', label: 'Google Flow', component: Icons.GoogleFXIcon },
  { key: 'google-ai-studio', label: 'Google AI Studio', component: Icons.GoogleAIStudioIcon },
  { key: 'shopee', label: 'Shopee', component: Icons.ShopeeIcon },

  // Chatbots
  { key: 'chatgpt', label: 'ChatGPT', component: Icons.ChatGPTIcon },
  { key: 'claude', label: 'Claude', component: Icons.ClaudeIcon },
  { key: 'perplexity', label: 'Perplexity', component: Icons.PerplexityIcon },

  // Image Generation
  { key: 'midjourney', label: 'Midjourney', component: Icons.MidjourneyIcon },
  { key: 'dalle3', label: 'DALL-E 3', component: Icons.DallE3Icon },
  { key: 'leonardo', label: 'Leonardo AI', component: Icons.LeonardoAIIcon },
  { key: 'ideogram', label: 'Ideogram', component: Icons.IdeogramIcon },

  // Video Generation
  { key: 'sora', label: 'Sora', component: Icons.SoraIcon },
  { key: 'pika', label: 'Pika', component: Icons.PikaIcon },
  { key: 'runway', label: 'Runway', component: Icons.RunwayIcon },
  { key: 'invideo', label: 'InVideo AI', component: Icons.InVideoAIIcon },

  // Writing
  { key: 'jasper', label: 'Jasper', component: Icons.JasperIcon },
  { key: 'copyai', label: 'Copy.ai', component: Icons.CopyAIIcon },
  { key: 'writesonic', label: 'Writesonic', component: Icons.WritesonicIcon },
  { key: 'grammarly', label: 'Grammarly', component: Icons.GrammarlyIcon },

  // Voice & Music
  { key: 'elevenlabs', label: 'ElevenLabs', component: Icons.ElevenLabsIcon },
  { key: 'suno', label: 'Suno', component: Icons.SunoAIIcon },
  { key: 'udio', label: 'Udio', component: Icons.UdioIcon },
  { key: 'descript', label: 'Descript', component: Icons.DescriptIcon },

  // Presentation
  { key: 'gamma', label: 'Gamma', component: Icons.GammaIcon },
  { key: 'tome', label: 'Tome', component: Icons.TomeIcon },
  { key: 'beautifulai', label: 'Beautiful.ai', component: Icons.BeautifulAIIcon },
  { key: 'pitch', label: 'Pitch', component: Icons.PitchIcon },

  // Productivity & Research
  { key: 'notion', label: 'Notion AI', component: Icons.NotionAIIcon },
  { key: 'fireflies', label: 'Fireflies.ai', component: Icons.FirefliesAIIcon },
  { key: 'consensus', label: 'Consensus', component: Icons.ConsensusIcon },
  { key: 'elicit', label: 'Elicit', component: Icons.ElicitIcon },

  // Sales & Marketing
  { key: 'lavender', label: 'Lavender', component: Icons.LavenderIcon },
  { key: 'gong', label: 'Gong', component: Icons.GongIcon },
  { key: 'clay', label: 'Clay', component: Icons.ClayIcon },
  { key: 'hubspot', label: 'HubSpot AI', component: Icons.HubSpotAIIcon },

  // Code & Development
  { key: 'copilot', label: 'GitHub Copilot', component: Icons.GitHubCopilotIcon },
  { key: 'tabnine', label: 'Tabnine', component: Icons.TabnineIcon },
  { key: 'replit', label: 'Replit', component: Icons.ReplitIcon },
  { key: 'v0', label: 'v0 by Vercel', component: Icons.V0Icon },

  // Website Chatbots
  { key: 'intercom', label: 'Intercom', component: Icons.IntercomIcon },
  { key: 'drift', label: 'Drift', component: Icons.DriftIcon },
  { key: 'tidio', label: 'Tidio', component: Icons.TidioIcon },
  { key: 'manychat', label: 'ManyChat', component: Icons.ManyChatIcon },
];

export const PRESET_ICON_MAP: Record<string, React.FC<React.SVGProps<SVGSVGElement>>> =
  Object.fromEntries(PRESET_ICONS.map((entry) => [entry.key, entry.component]));
