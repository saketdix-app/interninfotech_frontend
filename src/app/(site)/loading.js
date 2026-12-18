// Shown instantly while a website page loads: a hero-shaped skeleton instead of a blank screen.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="container-x py-12">
      <div className="skeleton h-52 w-full rounded-2xl md:hidden" />
      <div className="mt-8 max-w-2xl space-y-4 md:mt-16">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton h-12 w-full" />
        <div className="skeleton h-12 w-3/4" />
        <div className="skeleton h-5 w-2/3" />
      </div>
      <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-72 rounded-lg" />)}
      </div>
    </div>
  );
}
