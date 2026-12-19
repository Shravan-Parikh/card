import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Infinity as InfinityIcon,
  Layers,
  Nfc,
  Palette,
  QrCode,
  Smartphone,
  UserPlus,
  Users,
} from 'lucide-react';
import Logo from '@/components/Logo';

// The sample page shown on the landing page: the seeded demo account once it exists, else the built-in /demo.
const DEMO = `/${process.env.NEXT_PUBLIC_DEMO_HANDLE || 'demo'}`;

const STEPS = [
  { n: '01', title: 'Tap it to their phone', body: 'Hold the card near any iPhone or Android. No NFC? The QR on the back does the same job.' },
  { n: '02', title: 'Your page opens', body: 'Straight in their browser. Nothing to install, no account to make.' },
  { n: '03', title: 'Change it whenever', body: 'New role, new number, new link. Edit, save, it’s live. The card never reprints.' },
];

const FEATURES = [
  { icon: Layers, title: 'Ten sections, your order', body: 'About, banner, socials, products, videos, gallery, links & files, buttons, lead capture, contact. Stacked, slider, or 2–4 grid.' },
  { icon: Palette, title: 'Styled to the pixel', body: 'Six presets, custom hex on every colour, six fonts, three button shapes.' },
  { icon: UserPlus, title: 'Save contact in one tap', body: 'A proper vCard with your photo, numbers and socials lands in their phonebook.' },
  { icon: Users, title: 'Connect & leads', body: 'Visitors leave their details. You get a lead inbox with CSV export.' },
  { icon: BarChart3, title: 'Insights', body: 'Views, clicks, saves and leads, split by card tap, QR scan and shared link.' },
  { icon: QrCode, title: 'QR included', body: 'Print-ready SVG and PNG for the back of the card, standees or slides.' },
];

const FAQ = [
  ['Is there an app to download?', 'No. Your page opens in the browser of whoever taps the card.'],
  ['Does it work on iPhone and Android?', 'Yes. Every iPhone since XS and nearly every Android reads NFC. For the rest, there’s the QR.'],
  ['Can I edit my page later?', 'Any time. The card only holds your link, so the page can change without touching the card.'],
  ['What does the other person need?', 'A phone. That’s it.'],
];

export default function Landing() {
  return (
    <div className="overflow-hidden">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
        <Logo />
        <nav className="flex items-center gap-2 text-sm">
          <Link href={DEMO} className="hidden px-3 text-stone-400 hover:text-stone-100 sm:inline">
            Live example
          </Link>
          <Link href="/login" className="px-3 text-stone-400 hover:text-stone-100">
            Sign in
          </Link>
          <Link href="/signup" className="btn-gold">
            Get started
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-16 px-6 pb-24 pt-10 lg:grid-cols-2">
        <div className="pointer-events-none absolute -top-20 right-0 h-[600px] w-[600px] rounded-full bg-gold/10 blur-[140px]" />
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.35em] text-gold">#BeRemembered</p>
          <h1 className="mt-5 font-display text-5xl leading-[1.05] sm:text-6xl">
            One tap.
            <br />
            <span className="gold-text">Your whole story.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-stone-400">
            A matte-black NFC card that opens your living profile: your photo, your work, every link that matters, and a
            button that saves you straight to their contacts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-gold px-6 py-3 text-base">
              Make your page <ArrowRight size={16} />
            </Link>
            <Link href={DEMO} className="btn-ghost px-6 py-3 text-base">
              <Smartphone size={16} /> See a live page
            </Link>
          </div>
          <div className="mt-10 flex gap-8 text-sm text-stone-400">
            <span className="flex items-center gap-2">
              <Nfc size={16} className="text-gold" /> Tap or scan
            </span>
            <span className="flex items-center gap-2">
              <InfinityIcon size={16} className="text-gold" /> Edit forever
            </span>
          </div>
        </div>

        <div className="relative mx-auto h-[560px] w-full max-w-[460px]">
          {/* The card */}
          <div className="absolute left-0 top-24 z-10 w-[300px] -rotate-[8deg] sm:w-[330px]">
            <div className="aspect-[1.586] rounded-2xl border border-white/10 bg-gradient-to-br from-ink-700 via-ink-900 to-black p-6 shadow-[0_40px_80px_-20px_rgba(0,0,0,.9),0_0_60px_-20px_rgba(212,175,55,.35)]">
              <div className="flex h-full flex-col justify-between">
                <div className="flex items-start justify-between">
                  <span className="h-8 w-11 rounded-md bg-gradient-to-br from-gold-300 via-gold to-gold-600 opacity-90" />
                  <Nfc className="text-gold/80" size={22} />
                </div>
                <div>
                  <p className="gold-text font-display text-2xl">Aarav Mehta</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.3em] text-stone-500">Advocate</p>
                </div>
              </div>
            </div>
          </div>
          {/* The phone */}
          <div className="absolute right-0 top-0 w-[260px] rounded-[42px] border border-white/10 bg-ink-800 p-2.5 shadow-2xl">
            <div className="relative h-[540px] overflow-hidden rounded-[34px] bg-ink">
              <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
              <iframe src={DEMO} title="Live example" className="h-[878px] w-[390px] origin-top-left scale-[0.615] border-0" />
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-white/[0.06] bg-ink-900/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n}>
              <p className="font-display text-4xl text-gold/70">{s.n}</p>
              <h3 className="mt-3 text-lg font-medium">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-400">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <p className="text-xs uppercase tracking-[0.35em] text-gold">What you get</p>
        <h2 className="mt-4 max-w-xl font-display text-4xl">A card and a page. Both yours to design.</h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="panel p-6 transition hover:border-gold/30">
              <f.icon className="text-gold" size={20} />
              <h3 className="mt-4 font-medium">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-400">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-6 pb-24">
        <h2 className="font-display text-3xl">Answered before you ask</h2>
        <div className="mt-8 divide-y divide-white/[0.07] border-y border-white/[0.07]">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                {q}
                <span className="text-gold transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm text-stone-400">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-br from-ink-800 to-black p-12 text-center">
          <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[600px] -translate-x-1/2 rounded-full bg-gold/20 blur-[100px]" />
          <h2 className="relative font-display text-4xl">Be the one they remember.</h2>
          <p className="relative mx-auto mt-3 max-w-md text-stone-400">Build your page now. Your card picks it up the moment it arrives.</p>
          <Link href="/signup" className="btn-gold relative mt-8 px-6 py-3 text-base">
            Make your page <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/[0.06] py-8 text-center text-xs text-stone-500">© {new Date().getFullYear()} Card</footer>
    </div>
  );
}
