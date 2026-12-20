/*
  The OKYFIT mark: the crowned "o" from the old okyfit.com and the clothing,
  traced as vector paths so it stays sharp at any size. Takes the current
  text colour. PLACEHOLDER: replace with the client's master SVG when it arrives.
*/
export function Mark({ className = '', title }) {
  return (
    <svg
      viewBox="0 0 814 1276"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      fill="currentColor"
    >
      <path d="M545.55 946.13c-1.76 67.31-8.73 156.66-30.31 214.01-11.82 31.42-28.58 52.86-54.01 67.51-27.06 15.6-71.1 18.44-102.24 6.34-55.53-21.58-73.76-89.28-83.49-161.24-14.61-108.06-18.96-348.9 22.14-446.34 13.36-31.68 28.76-52.75 53.64-67.88 26.88-16.35 68.27-18.23 98.89-4.56 54.51 24.34 75.57 85.92 85.67 159.05 10.37 75.13 11.73 155.83 9.71 233.1zm211.58-14.84c15.16-230.81-98.67-401.06-311.94-418.34C227.12 495.28 71.64 626.83 57.73 855.59c-13.33 219.34 75.06 399.92 311.81 418.85 133.96 10.71 256-40.42 319.98-135.93 43.14-64.41 62.1-123.35 67.61-207.22" />
      <path d="M701.38 408.61c14.96-31.43 110.07-228.48 112.65-237.8-42.16 17.41-137.83 76.58-179.21 94.13 3.36 18.94 9.23 23.7 3.67 46.79-3.67 15.25-10.19 26.15-19.74 35.06-10 9.33-16.83 15.92-33.46 21.39-45.01 14.8-90.63-16.48-96.69-60.43-4.73-34.29 15.28-53.7 38.13-69.24l-18.63-27.26c-36.07-56.42-63.72-116.91-89.05-179.46-3.44-8.49-8.33-25.63-12.23-31.78-4.51 7.73-8.66 23.23-12.63 33.32-23.26 59.24-54.84 126.66-89.71 178.77l-18.14 26.41c21.3 16 43.32 34.26 37.9 70.58-4.27 28.61-26.11 50.62-49.47 58.6-46.55 15.9-119.15-18.7-97.64-100.99-5.27-4.53-116.97-64.21-132.69-72.48L.01 170.85c3.98 14.06 66.59 143.14 74.38 159.46 12.51 26.21 24.6 52.23 38.16 79.04l37.61 78.26c13.13-.12 44.9-9.26 60.2-12.18 107.37-20.5 223.68-24.24 332.29-10.85 20.33 2.51 43.23 5.69 62.72 9.87 11.61 2.49 49.12 13.01 57.81 13.11l38.21-78.95z" />
    </svg>
  )
}

/** The word OKYFIT, set wide. Size, colour and spacing come from the surrounding element. */
export function Wordmark({ className = '' }) {
  return <span translate="no" className={`font-sans font-semibold uppercase [font-stretch:125%] tracking-[0.14em] ${className}`}>Okyfit</span>
}

/**
 * The full logo: mark and word. `markClass` sizes the mark relative to the
 * word; `nameClass` can hide the word on very small screens.
 */
export default function Logo({ className = '', markClass = 'h-[1.55em]', nameClass = '', showName = true }) {
  return (
    <span className={`inline-flex items-center gap-[0.55em] leading-none ${className}`}>
      <Mark className={`w-auto shrink-0 -translate-y-[0.06em] ${markClass}`} />
      {showName && <Wordmark className={nameClass} />}
    </span>
  )
}
