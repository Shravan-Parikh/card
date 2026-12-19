/**
 * demo.js — a built-in sample profile served at /demo, so the product can be
 * shown without signing in. Fictional person; not stored in Firestore.
 */
import { DEFAULT_THEME } from './profile.js';

const img = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

export const DEMO_PROFILE = {
  slug: 'demo',
  published: true,
  name: 'Adv. Aarav Mehta',
  headline: 'Advocate, Corporate & Civil Litigation',
  company: 'Mehta & Associates',
  location: 'Ahmedabad, India',
  avatarUrl: img('photo-1507003211169-0a1dd7228f2d', 400),
  coverUrl: img('photo-1589829545856-d10d557cf95f'),
  phone: '+91 98765 43210',
  email: 'aarav@example.com',
  website: 'https://example.com',
  address: '4th Floor, Law Garden Chambers, Ahmedabad 380006',
  theme: { ...DEFAULT_THEME },
  sections: [
    {
      id: 'about-1', type: 'about', enabled: true, title: 'About', layout: 'stack', items: [],
      text: '12 years at the Gujarat High Court. I help founders and families with contracts, property disputes and company matters, in plain language and on time.',
    },
    {
      id: 'social-1', type: 'social', enabled: true, title: 'Find me on', layout: 'stack',
      items: [
        { id: 's1', network: 'whatsapp', value: '+919876543210' },
        { id: 's2', network: 'linkedin', value: 'https://linkedin.com' },
        { id: 's3', network: 'instagram', value: 'https://instagram.com' },
        { id: 's4', network: 'x', value: 'https://x.com' },
        { id: 's5', network: 'youtube', value: 'https://youtube.com' },
        { id: 's6', network: 'maps', value: 'Law Garden, Ahmedabad' },
      ],
    },
    {
      id: 'buttons-1', type: 'buttons', enabled: true, title: 'Quick actions', layout: 'grid2',
      items: [
        { id: 'b1', label: 'Book a consultation', url: 'https://calendly.com', icon: 'calendar' },
        { id: 'b2', label: 'Pay fees (UPI)', url: 'upi://pay?pa=demo@upi&pn=Aarav%20Mehta', icon: 'wallet' },
      ],
    },
    {
      id: 'products-1', type: 'products', enabled: true, title: 'Practice areas', layout: 'slider',
      items: [
        { id: 'p1', title: 'Contract drafting & review', price: 'From ₹5,000', description: 'Founders’ agreements, NDAs, vendor and employment contracts.', imageUrl: img('photo-1450101499163-c8848c66ca85', 800), link: '' },
        { id: 'p2', title: 'Property disputes', price: 'Consultation ₹2,000', description: 'Title checks, tenancy, partition and possession suits.', imageUrl: img('photo-1560518883-ce09059eeffa', 800), link: '' },
        { id: 'p3', title: 'Company law', price: 'On request', description: 'Incorporation, ROC compliance, shareholder disputes.', imageUrl: img('photo-1497366216548-37526070297c', 800), link: '' },
      ],
    },
    {
      id: 'gallery-1', type: 'gallery', enabled: true, title: 'Chambers', layout: 'grid3',
      items: [
        { id: 'g1', imageUrl: img('photo-1505664194779-8beaceb93744', 600), caption: '' },
        { id: 'g2', imageUrl: img('photo-1521791055366-0d553872125f', 600), caption: '' },
        { id: 'g3', imageUrl: img('photo-1436450412740-6b988f486c6b', 600), caption: '' },
      ],
    },
    {
      id: 'links-1', type: 'links', enabled: true, title: 'Links & files', layout: 'stack',
      items: [
        { id: 'l1', title: 'Fee schedule (PDF)', url: 'https://example.com/fees.pdf', kind: 'file' },
        { id: 'l2', title: 'Recent judgement notes', url: 'https://example.com/notes', kind: 'link' },
      ],
    },
    {
      id: 'lead-1', type: 'leadCapture', enabled: true, title: 'Let’s connect', layout: 'stack', items: [],
      text: 'Share your details and I’ll call you back within a working day.',
    },
    { id: 'contact-1', type: 'contact', enabled: true, title: 'Contact', layout: 'stack', items: [] },
  ],
};
