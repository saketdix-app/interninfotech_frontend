import Image from 'next/image';
import { PAGE_IMAGES } from '@/lib/images';

// Light hero used across the website. Desktop: big headline on the left, photo fading in from the right.
// Phone: the photo comes first as a rounded card, then the headline and full-width buttons.
export default function PageHero({ eyebrow, title, text, children, image = PAGE_IMAGES.students, imageAlt = '', tall = false }) {
  return (
    <section className={`relative overflow-hidden bg-white ${tall ? 'md:min-h-[600px] lg:min-h-[680px]' : 'md:min-h-[380px]'}`}>
      {image && (
        <div className="relative mx-4 mt-4 h-52 overflow-hidden rounded-2xl sm:h-64 md:absolute md:inset-y-0 md:right-0 md:m-0 md:h-auto md:w-[62%] md:rounded-none">
          <Image src={image} alt={imageAlt} fill preload fetchPriority="high" placeholder={typeof image === 'object' ? 'blur' : 'empty'}
            sizes="(min-width: 768px) 62vw, 100vw" className="object-cover object-center" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-white via-white/40 via-30% to-white/0 md:block" />
        </div>
      )}
      <div className={`relative mx-auto flex w-full max-w-7xl flex-col justify-center px-6 sm:px-10 ${tall ? 'pt-8 pb-12 md:min-h-[600px] md:pt-14 md:pb-20 lg:min-h-[680px]' : 'pt-8 pb-10 md:min-h-[380px] md:pt-14 md:pb-14'}`}>
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-4 text-sm font-bold tracking-[0.2em] text-brand-700 uppercase">{eyebrow}</p>}
          <h1 className={`font-extrabold tracking-tight text-balance text-neutral-950 ${tall ? 'text-4xl leading-[1.05] sm:text-6xl lg:text-7xl' : 'text-4xl leading-tight sm:text-5xl'}`}>{title}</h1>
          {text && <p className={`mt-5 text-pretty text-neutral-500 ${tall ? 'text-lg leading-relaxed sm:text-2xl' : 'text-lg'}`}>{text}</p>}
          {children && <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 [&>a]:w-full sm:[&>a]:w-auto">{children}</div>}
        </div>
      </div>
    </section>
  );
}
