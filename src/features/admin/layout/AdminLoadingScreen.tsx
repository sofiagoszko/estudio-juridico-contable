export function AdminLoadingScreen() {
  return (
    <div className="flex min-h-dvh bg-cream-50" aria-busy="true">
      <p role="status" className="sr-only">
        Cargando…
      </p>
      <div
        aria-hidden="true"
        className="hidden w-68 flex-none flex-col gap-3 border-r border-line bg-mist-100 p-4 lg:flex"
      >
        {Array.from({ length: 10 }, (_, index) => (
          <span key={index} className="skeleton h-9 w-full" />
        ))}
      </div>
      <div aria-hidden="true" className="flex flex-1 flex-col">
        <div className="flex h-16 items-center border-b border-line bg-white px-6">
          <span className="skeleton h-5 w-40" />
        </div>
        <div className="mx-auto flex w-full max-w-200 flex-col gap-4 px-gutter py-14">
          <span className="skeleton h-12 w-56" />
          <span className="skeleton h-6 w-80 max-w-full" />
        </div>
      </div>
    </div>
  );
}
