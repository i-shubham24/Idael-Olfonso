import { Suspense, lazy, useEffect } from 'react'
import { Outlet, createBrowserRouter, useLocation } from 'react-router'
import { LazyMotion } from 'motion/react'
import { ScrollProvider } from './lib/scroll'
import { TransitionProvider } from './lib/transition'
import { DEFAULT_LANG, LANGS, LocaleProvider, barePath, langFromPath } from './lib/i18n'
import { StoreProvider } from './lib/store'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Newsletter from './components/Newsletter'
import BagTray from './components/shop/BagTray'
import Home from './pages/Home'

// Only the home page ships in the first download; the rest load when visited.
const Team = lazy(() => import('./pages/Team'))
const Training = lazy(() => import('./pages/training/Training'))
const Program = lazy(() => import('./pages/training/Program'))
const Events = lazy(() => import('./pages/events/Events'))
const Event = lazy(() => import('./pages/events/Event'))
const Shop = lazy(() => import('./pages/shop/Shop'))
const Product = lazy(() => import('./pages/shop/Product'))
const Bag = lazy(() => import('./pages/shop/Bag'))
const Wishlist = lazy(() => import('./pages/shop/Wishlist'))
const Checkout = lazy(() => import('./pages/checkout/Checkout'))
const Success = lazy(() => import('./pages/checkout/Success'))
const PlanCheckout = lazy(() => import('./pages/checkout/PlanCheckout'))
const Coaches = lazy(() => import('./pages/coaches/Coaches'))
const Coach = lazy(() => import('./pages/coaches/Coach'))
const Apply = lazy(() => import('./pages/coaches/Apply'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Account = lazy(() => import('./pages/Account'))
const Live = lazy(() => import('./pages/Live'))
const Members = lazy(() => import('./pages/Members'))
const Legal = lazy(() => import('./pages/Legal'))
const NotFound = lazy(() => import('./pages/NotFound'))

// The animation engine arrives just after the first paint instead of with it.
const loadMotion = () => import('./lib/motionFeatures').then((r) => r.default)

/*
  z-index scale (kept small on purpose):
  0 grain, 1 footer, 2 page content, 50 nav, 60 menu, 65 bag tray,
  70 skip link, 80 updates pop-up
*/
function RootLayout() {
  // The login page stands on its own: no header, footer, bag or newsletter.
  const { pathname } = useLocation()
  const bare = barePath(pathname) === '/account'
  // Header and footer are built afresh when the language changes. Browser page
  // translation (Chrome, Edge) swaps text it has translated for its own copy,
  // and React's later updates to that text never show: keyed, nothing stale stays.
  const lang = langFromPath(pathname)
  // Fetch the main pages quietly once the first page has settled.
  useEffect(() => {
    const id = setTimeout(() => {
      import('./pages/shop/Shop')
      import('./pages/shop/Product')
      import('./pages/training/Training')
      import('./pages/events/Events')
    }, 3000)
    return () => clearTimeout(id)
  }, [])

  return (
    <LazyMotion features={loadMotion} strict>
      <LocaleProvider>
        <StoreProvider>
          <ScrollProvider>
            <TransitionProvider>
              {!bare && <Nav key={lang} />}
              <main id="main" tabIndex={-1} className="relative z-[2] overflow-x-clip outline-none">
                <Suspense fallback={<div className="min-h-[100svh]" />}>
                  <Outlet />
                </Suspense>
              </main>
              {!bare && (
                <>
                  <div className="relative z-[1]">
                    <Footer key={lang} />
                  </div>
                  <BagTray />
                  <Newsletter />
                </>
              )}
            </TransitionProvider>
          </ScrollProvider>
        </StoreProvider>
      </LocaleProvider>
    </LazyMotion>
  )
}

// The same pages once per language: Spanish at /..., German at /de/..., English at /en/... (see lib/langs.js).
const pages = () => [
  { index: true, element: <Home /> },
  { path: 'team', element: <Team /> },
  { path: 'training', element: <Training /> },
  { path: 'training/:slug', element: <Program /> },
  { path: 'events', element: <Events /> },
  { path: 'events/:slug', element: <Event /> },
  { path: 'shop', element: <Shop /> },
  { path: 'shop/:slug', element: <Product /> },
  { path: 'bag', element: <Bag /> },
  { path: 'wishlist', element: <Wishlist /> },
  { path: 'checkout', element: <Checkout /> },
  { path: 'checkout/success', element: <Success /> },
  { path: 'checkout/plan/:id', element: <PlanCheckout /> },
  { path: 'coaches', element: <Coaches /> },
  { path: 'coaches/apply', element: <Apply /> },
  { path: 'coaches/:slug', element: <Coach /> },
  { path: 'about', element: <About /> },
  { path: 'contact', element: <Contact /> },
  { path: 'account', element: <Account /> },
  { path: 'live', element: <Live /> },
  { path: 'members', element: <Members /> },
  { path: 'privacy', element: <Legal page="privacy" /> },
  { path: 'imprint', element: <Legal page="imprint" /> },
  { path: 'terms', element: <Legal page="terms" /> },
  { path: 'shipping', element: <Legal page="shipping" /> },
  { path: '*', element: <NotFound /> },
]

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [...LANGS.filter((l) => l !== DEFAULT_LANG).map((l) => ({ path: l, children: pages() })), ...pages()],
  },
])
