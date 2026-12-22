/** The fonts a profile owner can choose from. Browser-loaded, only on pages that show a profile. */
const HREF =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Manrope:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap';

export default function ProfileFonts() {
  // eslint-disable-next-line @next/next/no-page-custom-font
  return <link rel="stylesheet" href={HREF} />;
}
