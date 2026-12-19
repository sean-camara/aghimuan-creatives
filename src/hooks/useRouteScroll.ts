import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const withoutSmoothScrolling = (scroll: () => void) => {
  const root = document.documentElement
  const previousBehavior = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  scroll()
  root.style.scrollBehavior = previousBehavior
}

const scrollImmediately = (target: number | HTMLElement) => {
  if (window.aghimuanLenis) {
    window.aghimuanLenis.scrollTo(target, { immediate: true, force: true })
    return
  }
  withoutSmoothScrolling(() => {
    if (typeof target === 'number') window.scrollTo({ top: target })
    else target.scrollIntoView()
  })
}

export function useRouteScroll() {
  const { pathname, hash, key, state } = useLocation()
  const navigationType = useNavigationType()
  const previousLocationKey = useRef<string | null>(null)
  const scrollPositions = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = previousRestoration
    }
  }, [])

  useEffect(
    () => () => {
      scrollPositions.current.set(key, window.scrollY)
    },
    [key],
  )

  useEffect(() => {
    const locationKey = `${pathname}${hash}`
    const previousKey = previousLocationKey.current
    const focusInquiry =
      navigationType !== 'POP' && hash === '#inquiry' && state?.focusInquiry === true

    // Query-only navigation is used for overlays, menus, filters, and pages.
    // It must leave the current document position untouched.
    if (previousKey === locationKey && !focusInquiry) return undefined

    const savedPosition = navigationType === 'POP' && previousKey !== null
      ? scrollPositions.current.get(key)
      : undefined
    if (savedPosition !== undefined || !hash) {
      previousLocationKey.current = locationKey
      scrollImmediately(savedPosition ?? 0)
      return undefined
    }

    const timer = window.setTimeout(() => {
      previousLocationKey.current = locationKey
      const id = decodeURIComponent(hash.slice(1))
      const target = document.getElementById(id)
      if (!target) return

      if (focusInquiry) target.focus({ preventScroll: true })

      if (navigationType === 'POP') {
        scrollImmediately(target)
      } else if (window.aghimuanLenis) {
        window.aghimuanLenis.scrollTo(target, {
          duration: 1.05,
          force: true,
        })
      } else {
        withoutSmoothScrolling(() => target.scrollIntoView())
      }
    }, navigationType === 'POP' ? 0 : 40)
    return () => window.clearTimeout(timer)
  }, [hash, key, navigationType, pathname, state])
}
