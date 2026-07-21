
import type React from 'react';

export interface Tool {
  name: string;
  logo: React.FC<React.SVGProps<SVGSVGElement>>;
  url: string;
}

export interface Category {
  title: string;
  tools: Tool[];
}