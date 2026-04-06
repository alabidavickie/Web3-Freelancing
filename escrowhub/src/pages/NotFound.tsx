import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        {/* Animated 404 number */}
        <div className="relative mb-6">
          <h1 className="text-[120px] sm:text-[160px] font-bold leading-none bg-gradient-to-b from-yellow-400 via-amber-500 to-yellow-600/30 bg-clip-text text-transparent select-none">
            404
          </h1>
          <div className="absolute inset-0 text-[120px] sm:text-[160px] font-bold leading-none text-yellow-400/5 blur-2xl select-none pointer-events-none">
            404
          </div>
        </div>

        <h2 className="text-xl sm:text-2xl font-semibold text-white mb-3">
          Page not found
        </h2>
        <p className="text-gray-400 mb-8 text-sm sm:text-base leading-relaxed">
          The page you're looking for doesn't exist or has been moved.
          Let's get you back on track.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-500 to-amber-500 text-gray-900 font-semibold rounded-xl hover:from-yellow-400 hover:to-amber-400 transition-all duration-200 shadow-lg shadow-yellow-500/20"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Go home
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-gray-700 text-gray-300 font-medium rounded-xl hover:bg-gray-800 hover:border-gray-600 transition-all duration-200"
          >
            Dashboard
          </Link>
        </div>

        {/* Decorative elements */}
        <div className="mt-12 flex justify-center gap-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-yellow-500/30"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
