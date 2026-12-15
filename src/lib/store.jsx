import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import { MAX_QTY, lineId, priceBag, resolveLine } from './pricing'

/*
  The bag and the wishlist, kept in this browser (localStorage) so they
  survive a reload. Lines hold ids only; prices are looked up in the
  catalogue every time (see pricing.js).
*/
const BAG_KEY = 'okyfit-bag'
const WISH_KEY = 'okyfit-wishlist'

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null')
    return Array.isArray(v) ? v : fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage blocked: the bag still works for this visit */
  }
}

function bagReducer(lines, action) {
  switch (action.type) {
    case 'add': {
      const id = lineId(action.line)
      const found = lines.find((l) => lineId(l) === id)
      if (found) {
        return lines.map((l) => (lineId(l) === id ? { ...l, qty: Math.min(MAX_QTY, l.qty + (action.line.qty || 1)) } : l))
      }
      return [...lines, { ...action.line, qty: Math.min(MAX_QTY, action.line.qty || 1) }]
    }
    case 'qty':
      return lines
        .map((l) => (lineId(l) === action.id ? { ...l, qty: Math.max(0, Math.min(MAX_QTY, action.qty)) } : l))
        .filter((l) => l.qty > 0)
    case 'remove':
      return lines.filter((l) => lineId(l) !== action.id)
    case 'clear':
      return []
    default:
      return lines
  }
}

const BagCtx = createContext(null)

export function StoreProvider({ children }) {
  // Lines that no longer match the catalogue (a removed size, a past event) are dropped on load.
  const [lines, dispatch] = useReducer(bagReducer, null, () => load(BAG_KEY, []).filter((l) => resolveLine(l)))
  const [wish, setWish] = useState(() => load(WISH_KEY, []))
  const [open, setOpen] = useState(false)
  const [added, setAdded] = useState(null)

  useEffect(() => save(BAG_KEY, lines), [lines])
  useEffect(() => save(WISH_KEY, wish), [wish])

  // Another tab changed the bag: follow it.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === WISH_KEY) setWish(load(WISH_KEY, []))
      if (e.key === BAG_KEY) {
        dispatch({ type: 'clear' })
        load(BAG_KEY, []).forEach((line) => dispatch({ type: 'add', line }))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((line, { openBag = true } = {}) => {
    dispatch({ type: 'add', line })
    setAdded({ ...line, id: lineId(line), at: Date.now() })
    if (openBag) setOpen(true)
  }, [])
  const setQty = useCallback((id, qty) => dispatch({ type: 'qty', id, qty }), [])
  const remove = useCallback((id) => dispatch({ type: 'remove', id }), [])
  const clear = useCallback(() => dispatch({ type: 'clear' }), [])
  const toggleWish = useCallback(
    (slug) => setWish((w) => (w.includes(slug) ? w.filter((s) => s !== slug) : [...w, slug])),
    [],
  )

  const value = useMemo(
    () => ({
      lines,
      totals: priceBag(lines),
      add,
      setQty,
      remove,
      clear,
      open,
      setOpen,
      added,
      wish,
      toggleWish,
    }),
    [lines, add, setQty, remove, clear, open, added, wish, toggleWish],
  )
  return <BagCtx.Provider value={value}>{children}</BagCtx.Provider>
}

export function useStore() {
  const ctx = useContext(BagCtx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
