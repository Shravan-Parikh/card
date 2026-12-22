import { PRESETS } from './themes';
import type { Profile } from './types';

const { label: _label, ...graphite } = PRESETS.graphite;

/** The made-up person shown in the phone on the landing page. */
export const SAMPLE: Profile = {
  slug: '',
  published: true,
  name: 'Aarav Mehta',
  headline: 'Advocate, corporate and civil',
  company: 'Mehta & Associates',
  location: 'Ahmedabad',
  avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=70&sat=-100',
  coverUrl: '',
  phone: '+91 98765 43210',
  email: 'aarav@example.com',
  website: '',
  address: '',
  theme: { ...graphite, preset: 'graphite', font: 'inter', buttonShape: 'pill' },
  sections: [
    { id: 'a', type: 'about', enabled: true, title: 'About', layout: 'stack', items: [], text: 'Contracts, property and company matters, explained in plain language.' },
    {
      id: 's', type: 'social', enabled: true, title: 'Find me on', layout: 'stack',
      items: ['whatsapp', 'linkedin', 'instagram', 'maps'].map((network) => ({ id: network, network, value: 'supremo' })),
    },
    { id: 'c', type: 'contact', enabled: true, title: 'Contact', layout: 'stack', items: [] },
  ],
};
