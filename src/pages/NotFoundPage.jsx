import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col items-center justify-center px-4 py-28 text-center">
      <p className="font-mono text-xs font-bold tracking-widest text-[#b8ff29] uppercase">
        Error 404 // Route Not Mapped
      </p>
      <h1 className="mt-3 text-4xl font-black tracking-tight text-white uppercase sm:text-5xl">
        Sector Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-zinc-400">
        The route you requested is outside the active CampusFix AI command
        surface.
      </p>
      <Link
        to="/"
        className="mt-8 rounded-xl bg-[#b8ff29] px-6 py-3 text-xs font-extrabold tracking-wider text-black uppercase shadow-[0_0_24px_rgba(184,255,41,0.3)] transition hover:bg-[#c8ff57]"
      >
        Return to Command Home
      </Link>
    </main>
  )
}
