import {
  AtSign,
  Briefcase,
  Camera,
  Dribbble,
  Facebook,
  Github,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  Pin,
  Send,
  Youtube,
} from 'lucide-react';
import type { ComponentType } from 'react';

export interface Network {
  label: string;
  icon: ComponentType<{ size?: number | string }>;
  placeholder: string;
  /** Turn what the user typed (handle, number, URL) into a link. */
  href: (v: string) => string;
}

function XGlyph({ size = 24 }: { size?: number | string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden>
      <path d="M4 4h4.2L20 20h-4.2zM19 4l-6.4 7M5 20l6.4-7" />
    </svg>
  );
}

const handle = (base: string) => (v: string) =>
  /^https?:/i.test(v) ? v : `${base}${v.replace(/^@/, '')}`;

const digits = (v: string) => v.replace(/[^\d+]/g, '');

export const NETWORKS: Record<string, Network> = {
  instagram: { label: 'Instagram', icon: Instagram, placeholder: '@handle', href: handle('https://instagram.com/') },
  linkedin: { label: 'LinkedIn', icon: Linkedin, placeholder: 'linkedin.com/in/you', href: handle('https://linkedin.com/in/') },
  x: { label: 'X', icon: XGlyph, placeholder: '@handle', href: handle('https://x.com/') },
  facebook: { label: 'Facebook', icon: Facebook, placeholder: 'facebook.com/you', href: handle('https://facebook.com/') },
  youtube: { label: 'YouTube', icon: Youtube, placeholder: '@channel', href: handle('https://youtube.com/@') },
  whatsapp: { label: 'WhatsApp', icon: MessageCircle, placeholder: '+91 98765 43210', href: (v) => (/^https?:/i.test(v) ? v : `https://wa.me/${digits(v).replace('+', '')}`) },
  telegram: { label: 'Telegram', icon: Send, placeholder: '@handle', href: handle('https://t.me/') },
  github: { label: 'GitHub', icon: Github, placeholder: 'username', href: handle('https://github.com/') },
  behance: { label: 'Behance', icon: Briefcase, placeholder: 'username', href: handle('https://behance.net/') },
  dribbble: { label: 'Dribbble', icon: Dribbble, placeholder: 'username', href: handle('https://dribbble.com/') },
  spotify: { label: 'Spotify', icon: Music, placeholder: 'open.spotify.com/…', href: handle('https://open.spotify.com/') },
  snapchat: { label: 'Snapchat', icon: Camera, placeholder: 'username', href: handle('https://snapchat.com/add/') },
  threads: { label: 'Threads', icon: AtSign, placeholder: '@handle', href: handle('https://threads.net/@') },
  pinterest: { label: 'Pinterest', icon: Pin, placeholder: 'username', href: handle('https://pinterest.com/') },
  website: { label: 'Website', icon: Globe, placeholder: 'yoursite.com', href: (v) => (/^https?:/i.test(v) ? v : `https://${v}`) },
  email: { label: 'Email', icon: Mail, placeholder: 'you@example.com', href: (v) => `mailto:${v}` },
  phone: { label: 'Call', icon: Phone, placeholder: '+91 98765 43210', href: (v) => `tel:${digits(v)}` },
  maps: { label: 'Location', icon: MapPin, placeholder: 'Address or maps link', href: (v) => (/^https?:/i.test(v) ? v : `https://maps.google.com/?q=${encodeURIComponent(v)}`) },
};

export const NETWORK_KEYS = Object.keys(NETWORKS);
