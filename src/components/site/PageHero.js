import Image from 'next/image';

// Light hero used across the website: big bold headline on the left, photo fading in from the right.
export default function PageHero({ eyebrow, title, text, children, image = '/students.jpg', tall = false }) {
  return (
    <section className={`relative overflow-hidden bg-white ${tall ? 'md:min-h-[600px] lg:min-h-[680px]' : 'md:min-h-[380px]'}`}>
      {image && (
        <div className="absolute inset-y-0 right-0 hidden w-[62%] md:block">
          <Image src={image} alt="" fill priority sizes="62vw" className="object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/40 via-30% to-white/0" />
        </div>
      )}
      <div className={`relative mx-auto flex w-full max-w-7xl flex-col justify-center px-6 sm:px-10 ${tall ? 'pt-14 pb-12 md:min-h-[600px] md:pb-20 lg:min-h-[680px]' : 'pt-14 pb-10 md:min-h-[380px] md:pb-14'}`}>
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-4 text-sm font-bold tracking-[0.2em] text-brand-700 uppercase">{eyebrow}</p>}
          <h1 className={`font-extrabold tracking-tight text-neutral-950 ${tall ? 'text-5xl leading-[1.05] sm:text-6xl lg:text-7xl' : 'text-4xl leading-tight sm:text-5xl'}`}>{title}</h1>
          {text && <p className={`mt-6 text-neutral-500 ${tall ? 'text-xl leading-relaxed sm:text-2xl' : 'text-lg'}`}>{text}</p>}
          {children && <div className="mt-10 flex flex-wrap gap-4">{children}</div>}
        </div>
      </div>
      {image && (
        <div className="relative h-56 md:hidden">
          <Image src={image} alt="" fill sizes="100vw" className="object-cover" />
        </div>
      )}
    </section>
  );
}
