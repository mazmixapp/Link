
import React from 'react';
import CategoryCard from './components/CategoryCard';
import type { Category } from './types';
import * as Icons from './components/icons';

const categoriesData: Category[] = [
  {
    title: 'แชทบอท AI',
    tools: [
      { name: 'ChatGPT', logo: Icons.ChatGPTIcon, url: 'https://chat.openai.com/' },
      { name: 'Gemini', logo: Icons.GeminiIcon, url: 'https://gemini.google.com/' },
      { name: 'Claude', logo: Icons.ClaudeIcon, url: 'https://claude.ai/' },
      { name: 'Perplexity', logo: Icons.PerplexityIcon, url: 'https://www.perplexity.ai/' },
    ],
  },
  {
    title: 'สร้างรูปภาพ',
    tools: [
      { name: 'Midjourney', logo: Icons.MidjourneyIcon, url: 'https://www.midjourney.com/' },
      { name: 'DALL-E 3', logo: Icons.DallE3Icon, url: 'https://openai.com/dall-e-3' },
      { name: 'Leonardo AI', logo: Icons.LeonardoAIIcon, url: 'https://leonardo.ai/' },
      { name: 'Ideogram', logo: Icons.IdeogramIcon, url: 'https://ideogram.ai/' },
    ],
  },
  {
    title: 'สร้างวิดีโอ',
    tools: [
      { name: 'Sora', logo: Icons.SoraIcon, url: 'https://openai.com/sora' },
      { name: 'Pika', logo: Icons.PikaIcon, url: 'https://pika.art/' },
      { name: 'Runway', logo: Icons.RunwayIcon, url: 'https://runwayml.com/' },
      { name: 'InVideo AI', logo: Icons.InVideoAIIcon, url: 'https://invideo.io/ai' },
    ],
  },
  {
    title: 'ผู้ช่วยเขียน AI',
    tools: [
      { name: 'Jasper', logo: Icons.JasperIcon, url: 'https://www.jasper.ai/' },
      { name: 'Copy.ai', logo: Icons.CopyAIIcon, url: 'https://www.copy.ai/' },
      { name: 'Writesonic', logo: Icons.WritesonicIcon, url: 'https://writesonic.com/' },
      { name: 'Grammarly', logo: Icons.GrammarlyIcon, url: 'https://www.grammarly.com/' },
    ],
  },
  {
    title: 'เสียงและดนตรี',
    tools: [
      { name: 'ElevenLabs', logo: Icons.ElevenLabsIcon, url: 'https://elevenlabs.io/' },
      { name: 'Suno', logo: Icons.SunoAIIcon, url: 'https://www.suno.ai/' },
      { name: 'Udio', logo: Icons.UdioIcon, url: 'https://www.udio.com/' },
      { name: 'Descript', logo: Icons.DescriptIcon, url: 'https://www.descript.com/' },
    ],
  },
  {
    title: 'เครื่องมือพรีเซนต์',
    tools: [
      { name: 'Gamma', logo: Icons.GammaIcon, url: 'https://gamma.app/' },
      { name: 'Tome', logo: Icons.TomeIcon, url: 'https://tome.app/' },
      { name: 'Beautiful.ai', logo: Icons.BeautifulAIIcon, url: 'https://www.beautiful.ai/' },
      { name: 'Pitch', logo: Icons.PitchIcon, url: 'https://pitch.com/' },
    ],
  },
  {
    title: 'ประสิทธิภาพและวิจัย',
    tools: [
      { name: 'Notion AI', logo: Icons.NotionAIIcon, url: 'https://www.notion.so/product/ai' },
      { name: 'Fireflies.ai', logo: Icons.FirefliesAIIcon, url: 'https://fireflies.ai/' },
      { name: 'Consensus', logo: Icons.ConsensusIcon, url: 'https://consensus.app/' },
      { name: 'Elicit', logo: Icons.ElicitIcon, url: 'https://elicit.com/' },
    ],
  },
  {
    title: 'การขายและการตลาด',
    tools: [
      { name: 'Lavender', logo: Icons.LavenderIcon, url: 'https://www.lavender.ai/' },
      { name: 'Gong', logo: Icons.GongIcon, url: 'https://www.gong.io/' },
      { name: 'Clay', logo: Icons.ClayIcon, url: 'https://clay.com/' },
      { name: 'HubSpot AI', logo: Icons.HubSpotAIIcon, url: 'https://www.hubspot.com/artificial-intelligence' },
    ],
  },
  {
    title: 'โค้ดและการพัฒนา',
    tools: [
      { name: 'GitHub Copilot', logo: Icons.GitHubCopilotIcon, url: 'https://github.com/features/copilot' },
      { name: 'Tabnine', logo: Icons.TabnineIcon, url: 'https://www.tabnine.com/' },
      { name: 'Replit', logo: Icons.ReplitIcon, url: 'https://replit.com/' },
      { name: 'v0 by Vercel', logo: Icons.V0Icon, url: 'https://v0.dev/' },
    ],
  },
  {
    title: 'แชทบอทบนเว็บ',
    tools: [
      { name: 'Intercom', logo: Icons.IntercomIcon, url: 'https://www.intercom.com/' },
      { name: 'Drift', logo: Icons.DriftIcon, url: 'https://www.drift.com/' },
      { name: 'Tidio', logo: Icons.TidioIcon, url: 'https://www.tidio.com/' },
      { name: 'ManyChat', logo: Icons.ManyChatIcon, url: 'https://manychat.com/' },
    ],
  },
];

const favoriteTools = [
  { name: 'Gemini', logo: Icons.GeminiIcon, url: 'https://gemini.google.com/' },
  { name: 'Google Flow', logo: Icons.GoogleFXIcon, url: 'https://flow.google/' },
  { name: 'Google AI Studio', logo: Icons.GoogleAIStudioIcon, url: 'https://aistudio.google.com/apps' },
  { name: 'Suno', logo: Icons.SunoAIIcon, url: 'https://www.suno.ai/' },
  { name: 'Shopee', logo: Icons.ShopeeIcon, url: 'https://shopee.co.th/' },
];

const Lightning: React.FC = () => (
    <svg className="absolute top-0 left-0 w-1/2 h-auto text-blue-400 opacity-20 transform -translate-x-1/4 -translate-y-1/4 pointer-events-none" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M427 0L250 311H415L322 800L650 254H427L500 0H427Z" fill="currentColor"/>
    </svg>
)

const App: React.FC = () => {
  const getFormattedDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
  };

  const getYearMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    return `${year}/${month}`;
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-blue-500 via-indigo-700 to-purple-900 text-white font-sans overflow-hidden">
      <Lightning />
      <div className="absolute top-5 right-5 flex items-center space-x-3">
        <div className="text-right">
          <p className="font-semibold text-sm">SAMAPHON</p>
          <p className="text-xs text-gray-300">Ai share</p>
        </div>
        <img src="https://picsum.photos/seed/user/40/40" alt="User Avatar" className="w-10 h-10 rounded-full border-2 border-white" />
      </div>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <span className="inline-block bg-green-400 text-green-900 text-xs font-bold px-4 py-1 rounded-full mb-4">
            อัปเดตล่าสุด: {getFormattedDate()}
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
            เพิ่มประสิทธิภาพการทำงานด้วย
            <br />
            <span className="text-cyan-300">The Best Ai{'\u00A0\u00A0\u00A0'}{getYearMonth()}</span>
          </h1>
        </div>
        
        {/* Favorite Box */}
        <div className="bg-gradient-to-r from-amber-500/20 via-indigo-900/40 to-purple-900/40 border border-amber-400/30 backdrop-blur-md rounded-2xl p-6 mb-8 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/10 rounded-full blur-2xl pointer-events-none"></div>
          
          <header className="flex justify-between items-center mb-5">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">⭐</span>
              <div>
                <h2 className="text-xl font-bold text-amber-300">เครื่องมือโปรด (Favorites)</h2>
                <p className="text-xs text-gray-300">เข้าถึงด่วนสำหรับเครื่องมือที่ใช้งานบ่อยที่สุด</p>
              </div>
            </div>
            <div className="flex space-x-1">
              <span className="w-2 h-2 bg-amber-400 rounded-full animate-ping"></span>
              <span className="w-2 h-2 bg-amber-400 rounded-full"></span>
            </div>
          </header>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 text-center">
            {favoriteTools.map((tool) => (
              <a
                key={tool.name}
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-start p-4 bg-white/10 hover:bg-white/20 border border-white/10 hover:border-amber-400/50 rounded-xl transition-all duration-300 transform hover:scale-105 hover:shadow-lg hover:shadow-amber-500/10 group"
                aria-label={`Visit ${tool.name} website`}
              >
                <div className="relative mb-3 transform transition-transform group-hover:scale-110">
                  <tool.logo className="w-14 h-14 drop-shadow-md" />
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                  </span>
                </div>
                <span className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors duration-200">{tool.name}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categoriesData.map((category) => (
            <CategoryCard key={category.title} category={category} />
          ))}
        </div>
      </main>
    </div>
  );
};

export default App;
