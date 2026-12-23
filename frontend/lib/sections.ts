import { NETWORKS } from './networks';
import type { AnyItem, ButtonItem, GalleryItem, LinkItem, ProductItem, Profile, Section, SectionType, SocialItem, VideoItem } from './types';

/** The items a visitor would actually see: anything with enough filled in to be useful. */
export function shownItems(s: Section): AnyItem[] {
  return s.items.filter((it) => {
    switch (s.type) {
      case 'social':
        return !!(it as SocialItem).value && !!NETWORKS[(it as SocialItem).network];
      case 'products': {
        const p = it as ProductItem;
        return !!(p.title || p.description || p.imageUrl);
      }
      case 'videos':
        return !!(it as VideoItem).url;
      case 'gallery':
        return !!(it as GalleryItem).imageUrl;
      case 'links':
        return !!(it as LinkItem).url;
      case 'buttons':
        return !!(it as ButtonItem).url;
      default:
        return true;
    }
  });
}

/** On, but with nothing in it yet. Visitors never see these; the owner is asked to fill them. */
export function isEmpty(s: Section, p: Profile): boolean {
  switch (s.type) {
    case 'about':
      return !s.text?.trim();
    case 'banner':
      return !s.imageUrl && !s.text?.trim();
    case 'leadCapture':
      return false;
    case 'contact':
      return !(p.phone || p.email || p.website || p.address);
    default:
      return shownItems(s).length === 0;
  }
}

export const ADD_PROMPT: Record<SectionType, string> = {
  about: 'Add a short bio',
  banner: 'Add a banner',
  social: 'Add social links',
  products: 'Add a service',
  videos: 'Add a video',
  gallery: 'Add photos',
  links: 'Add a link or file',
  buttons: 'Add a button',
  leadCapture: '',
  contact: 'Add contact info',
};

/** What to call a link that has no title: its site, without the noise. */
export const linkName = (url: string) =>
  url.replace(/^(https?:\/\/)?(www\.)?/i, '').replace(/^(mailto|tel):/i, '').split(/[/?#]/)[0] || url;
