
import React from 'react';
import type { Category } from '../types';

interface CategoryCardProps {
  category: Category;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg p-5">
      <header className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-800">{category.title}</h2>
        <div className="flex space-x-1">
          <span className="w-2 h-2 bg-gray-300 rounded-full"></span>
          <span className="w-2 h-2 bg-gray-300 rounded-full"></span>
          <span className="w-2 h-2 bg-gray-300 rounded-full"></span>
        </div>
      </header>
      <div className="grid grid-cols-4 gap-4 text-center">
        {category.tools.map((tool) => (
          <a
            key={tool.name}
            href={tool.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-start group transition-transform transform hover:scale-105"
            aria-label={`Visit ${tool.name} website`}
          >
            <tool.logo className="w-12 h-12 mb-2" />
            <span className="text-xs font-medium text-gray-600 group-hover:text-indigo-600">{tool.name}</span>
          </a>
        ))}
      </div>
    </div>
  );
};

export default CategoryCard;
