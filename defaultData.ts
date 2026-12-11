import type { CategoryBox, FavoritesBoxData, PromptsBoxData } from './types';

export const DEFAULT_PROMPTS: PromptsBoxData = {
  title: 'รวม Prompt',
  subtitle: 'กดที่ไอคอนเพื่อดู คัดลอก แก้ไข และบันทึกเนื้อหา Prompt',
  prompts: [
    {
      id: 'prompt-summary',
      name: 'สรุปเนื้อหาสำคัญ',
      icon: { type: 'emoji', value: '📝', bgColor: '#4F46E5' },
      content:
        'ช่วยสรุปเนื้อหาต่อไปนี้ให้เข้าใจง่าย กระชับ เป็นข้อๆ พร้อมประเด็นสำคัญและสิ่งที่ควรทำต่อ (Action Items):\n\n[วางเนื้อหาที่นี่]',
    },
    {
      id: 'prompt-content',
      name: 'เขียนโพสต์คอนเทนต์',
      icon: { type: 'emoji', value: '✍️', bgColor: '#EC4899' },
      content:
        'ช่วยเขียนแคปชั่น/โพสต์สำหรับโซเชียลมีเดีย หัวข้อ: [ระบุหัวข้อ]\nกลุ่มเป้าหมาย: [ระบุกลุ่มเป้าหมาย]\nโทนภาษา: เป็นกันเอง อ่านง่าย น่าสนใจ พร้อม Call-to-Action และแฮชแท็กที่เกี่ยวข้อง 5 คำ',
    },
    {
      id: 'prompt-image',
      name: 'สร้างภาพ AI',
      icon: { type: 'emoji', value: '🎨', bgColor: '#8B5CF6' },
      content:
        'Create a detailed, high-resolution image prompt in English for:\nSubject: [อธิบายสิ่งที่ต้องการ]\nStyle: cinematic lighting, ultra-detailed, photorealistic\nComposition: wide shot, shallow depth of field\nAspect ratio: 16:9',
    },
    {
      id: 'prompt-code',
      name: 'ช่วยเขียนและแก้โค้ด',
      icon: { type: 'emoji', value: '💻', bgColor: '#0EA5E9' },
      content:
        'คุณเป็น Senior Software Engineer ช่วยตรวจสอบและปรับปรุงโค้ดด้านล่างนี้ พร้อมอธิบายสาเหตุของปัญหาและแนวทางแก้ไขทีละขั้นตอน:\n\n```\n[วางโค้ดที่นี่]\n```',
    },
    {
      id: 'prompt-translate',
      name: 'แปลและเกลาภาษา',
      icon: { type: 'emoji', value: '🌐', bgColor: '#10B981' },
      content:
        'ช่วยแปลข้อความต่อไปนี้เป็นภาษา [ไทย / อังกฤษ] โดยปรับสำนวนให้เป็นธรรมชาติ สละสลวย และเหมาะกับการใช้งานระดับมืออาชีพ:\n\n[วางข้อความที่นี่]',
    },
  ],
};

export const DEFAULT_FAVORITES: FavoritesBoxData = {
  title: 'เครื่องมือโปรด (Favorites)',
  subtitle: 'เข้าถึงด่วนสำหรับเครื่องมือที่ใช้งานบ่อยที่สุด',
  tools: [
    {
      id: 'fav-gemini',
      name: 'Gemini',
      url: 'https://gemini.google.com/',
      icon: { type: 'preset', key: 'gemini' },
    },
    {
      id: 'fav-google-flow',
      name: 'Google Flow',
      url: 'https://flow.google/',
      icon: { type: 'preset', key: 'google-flow' },
    },
    {
      id: 'fav-google-ai-studio',
      name: 'Google AI Studio',
      url: 'https://aistudio.google.com/apps',
      icon: { type: 'preset', key: 'google-ai-studio' },
    },
    {
      id: 'fav-suno',
      name: 'Suno',
      url: 'https://www.suno.ai/',
      icon: { type: 'preset', key: 'suno' },
    },
    {
      id: 'fav-shopee',
      name: 'Shopee',
      url: 'https://shopee.co.th/',
      icon: { type: 'preset', key: 'shopee' },
    },
  ],
};

export const DEFAULT_CATEGORIES: CategoryBox[] = [
  {
    id: 'cat-chatbots',
    title: 'แชทบอท AI',
    tools: [
      { id: 't-chatgpt', name: 'ChatGPT', url: 'https://chat.openai.com/', icon: { type: 'preset', key: 'chatgpt' } },
      { id: 't-gemini', name: 'Gemini', url: 'https://gemini.google.com/', icon: { type: 'preset', key: 'gemini' } },
      { id: 't-claude', name: 'Claude', url: 'https://claude.ai/', icon: { type: 'preset', key: 'claude' } },
      { id: 't-perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/', icon: { type: 'preset', key: 'perplexity' } },
    ],
  },
  {
    id: 'cat-images',
    title: 'สร้างรูปภาพ',
    tools: [
      { id: 't-midjourney', name: 'Midjourney', url: 'https://www.midjourney.com/', icon: { type: 'preset', key: 'midjourney' } },
      { id: 't-dalle3', name: 'DALL-E 3', url: 'https://openai.com/dall-e-3', icon: { type: 'preset', key: 'dalle3' } },
      { id: 't-leonardo', name: 'Leonardo AI', url: 'https://leonardo.ai/', icon: { type: 'preset', key: 'leonardo' } },
      { id: 't-ideogram', name: 'Ideogram', url: 'https://ideogram.ai/', icon: { type: 'preset', key: 'ideogram' } },
    ],
  },
  {
    id: 'cat-videos',
    title: 'สร้างวิดีโอ',
    tools: [
      { id: 't-sora', name: 'Sora', url: 'https://openai.com/sora', icon: { type: 'preset', key: 'sora' } },
      { id: 't-pika', name: 'Pika', url: 'https://pika.art/', icon: { type: 'preset', key: 'pika' } },
      { id: 't-runway', name: 'Runway', url: 'https://runwayml.com/', icon: { type: 'preset', key: 'runway' } },
      { id: 't-invideo', name: 'InVideo AI', url: 'https://invideo.io/ai', icon: { type: 'preset', key: 'invideo' } },
    ],
  },
  {
    id: 'cat-writing',
    title: 'ผู้ช่วยเขียน AI',
    tools: [
      { id: 't-jasper', name: 'Jasper', url: 'https://www.jasper.ai/', icon: { type: 'preset', key: 'jasper' } },
      { id: 't-copyai', name: 'Copy.ai', url: 'https://www.copy.ai/', icon: { type: 'preset', key: 'copyai' } },
      { id: 't-writesonic', name: 'Writesonic', url: 'https://writesonic.com/', icon: { type: 'preset', key: 'writesonic' } },
      { id: 't-grammarly', name: 'Grammarly', url: 'https://www.grammarly.com/', icon: { type: 'preset', key: 'grammarly' } },
    ],
  },
  {
    id: 'cat-audio',
    title: 'เสียงและดนตรี',
    tools: [
      { id: 't-elevenlabs', name: 'ElevenLabs', url: 'https://elevenlabs.io/', icon: { type: 'preset', key: 'elevenlabs' } },
      { id: 't-suno', name: 'Suno', url: 'https://www.suno.ai/', icon: { type: 'preset', key: 'suno' } },
      { id: 't-udio', name: 'Udio', url: 'https://www.udio.com/', icon: { type: 'preset', key: 'udio' } },
      { id: 't-descript', name: 'Descript', url: 'https://www.descript.com/', icon: { type: 'preset', key: 'descript' } },
    ],
  },
  {
    id: 'cat-presentation',
    title: 'เครื่องมือพรีเซนต์',
    tools: [
      { id: 't-gamma', name: 'Gamma', url: 'https://gamma.app/', icon: { type: 'preset', key: 'gamma' } },
      { id: 't-tome', name: 'Tome', url: 'https://tome.app/', icon: { type: 'preset', key: 'tome' } },
      { id: 't-beautifulai', name: 'Beautiful.ai', url: 'https://www.beautiful.ai/', icon: { type: 'preset', key: 'beautifulai' } },
      { id: 't-pitch', name: 'Pitch', url: 'https://pitch.com/', icon: { type: 'preset', key: 'pitch' } },
    ],
  },
  {
    id: 'cat-productivity',
    title: 'ประสิทธิภาพและวิจัย',
    tools: [
      { id: 't-notion', name: 'Notion AI', url: 'https://www.notion.so/product/ai', icon: { type: 'preset', key: 'notion' } },
      { id: 't-fireflies', name: 'Fireflies.ai', url: 'https://fireflies.ai/', icon: { type: 'preset', key: 'fireflies' } },
      { id: 't-consensus', name: 'Consensus', url: 'https://consensus.app/', icon: { type: 'preset', key: 'consensus' } },
      { id: 't-elicit', name: 'Elicit', url: 'https://elicit.com/', icon: { type: 'preset', key: 'elicit' } },
    ],
  },
  {
    id: 'cat-sales',
    title: 'การขายและการตลาด',
    tools: [
      { id: 't-lavender', name: 'Lavender', url: 'https://www.lavender.ai/', icon: { type: 'preset', key: 'lavender' } },
      { id: 't-gong', name: 'Gong', url: 'https://www.gong.io/', icon: { type: 'preset', key: 'gong' } },
      { id: 't-clay', name: 'Clay', url: 'https://clay.com/', icon: { type: 'preset', key: 'clay' } },
      { id: 't-hubspot', name: 'HubSpot AI', url: 'https://www.hubspot.com/artificial-intelligence', icon: { type: 'preset', key: 'hubspot' } },
    ],
  },
  {
    id: 'cat-code',
    title: 'โค้ดและการพัฒนา',
    tools: [
      { id: 't-copilot', name: 'GitHub Copilot', url: 'https://github.com/features/copilot', icon: { type: 'preset', key: 'copilot' } },
      { id: 't-tabnine', name: 'Tabnine', url: 'https://www.tabnine.com/', icon: { type: 'preset', key: 'tabnine' } },
      { id: 't-replit', name: 'Replit', url: 'https://replit.com/', icon: { type: 'preset', key: 'replit' } },
      { id: 't-v0', name: 'v0 by Vercel', url: 'https://v0.dev/', icon: { type: 'preset', key: 'v0' } },
    ],
  },
  {
    id: 'cat-webchat',
    title: 'แชทบอทบนเว็บ',
    tools: [
      { id: 't-intercom', name: 'Intercom', url: 'https://www.intercom.com/', icon: { type: 'preset', key: 'intercom' } },
      { id: 't-drift', name: 'Drift', url: 'https://www.drift.com/', icon: { type: 'preset', key: 'drift' } },
      { id: 't-tidio', name: 'Tidio', url: 'https://www.tidio.com/', icon: { type: 'preset', key: 'tidio' } },
      { id: 't-manychat', name: 'ManyChat', url: 'https://manychat.com/', icon: { type: 'preset', key: 'manychat' } },
    ],
  },
];
