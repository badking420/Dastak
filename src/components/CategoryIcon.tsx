import {
  Briefcase,
  Cpu,
  Droplets,
  Hammer,
  Home,
  Paintbrush,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';

export function CategoryIcon({
  iconName,
  className = 'w-5 h-5',
}: {
  iconName: string;
  className?: string;
}) {
  switch (iconName) {
    case 'Droplets':
      return <Droplets className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Paintbrush':
      return <Paintbrush className={className} />;
    case 'Hammer':
      return <Hammer className={className} />;
    case 'Wind':
      return <Wind className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    default:
      return <Wrench className={className} />;
  }
}
