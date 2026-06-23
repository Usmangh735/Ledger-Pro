import * as Icons from 'lucide-react';

interface CategoryIconProps {
  name: string;
  className?: string;
  size?: number;
}

export default function CategoryIcon({ name, className = '', size = 18 }: CategoryIconProps) {
  // Try to find the icon dynamically. Fallback to DollarSign if not found
  const IconComponent = (Icons as any)[name] || Icons.DollarSign;
  return <IconComponent className={className} size={size} />;
}
