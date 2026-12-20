import {
  Globe,
  Terminal,
  BarChart3,
  ShieldCheck,
  Layers,
  Cpu,
  Coffee,
  Code2,
  Smartphone,
  Palette,
  Cloud,
  Megaphone,
} from 'lucide-react';

export default function DomainIcon({ name, className = 'h-6 w-6' }) {
  switch (name) {
    case 'globe':
      return <Globe className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'bar-chart-3':
      return <BarChart3 className={className} />;
    case 'shield-check':
      return <ShieldCheck className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'code-2':
      return <Code2 className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'cloud':
      return <Cloud className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    default:
      return <Layers className={className} />;
  }
}
