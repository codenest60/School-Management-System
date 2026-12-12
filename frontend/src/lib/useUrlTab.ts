'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Syncs a portal's active tab/view state with the browser URL query parameter
 * (`?tab=...`) via History API so the browser Back/Forward buttons navigate
 * across portal sections just like webpage navigation.
 */
export function useUrlTab<T extends string>(
  defaultTab: T,
  validTabs: readonly T[],
  paramName: string = 'tab'
): [T, (next: T) => void] {
  const [tab, setTabState] = useState<T>(defaultTab);
  const validSetRef = useRef<Set<string>>(new Set(validTabs));

  useEffect(() => {
    validSetRef.current = new Set(validTabs);
  }, [validTabs]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const readFromUrl = (): T => {
      const val = new URLSearchParams(window.location.search).get(paramName);
      if (val && validSetRef.current.has(val)) {
        return val as T;
      }
      return defaultTab;
    };

    const initial = readFromUrl();
    setTabState(initial);

    const onPopState = () => {
      setTabState(readFromUrl());
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [defaultTab, paramName]);

  const setTab = useCallback(
    (next: T) => {
      setTabState(next);
      if (typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      const currentParam = url.searchParams.get(paramName);
      const currentEffective =
        currentParam && validSetRef.current.has(currentParam) ? currentParam : defaultTab;
      if (currentEffective === next) return;

      if (next === defaultTab) {
        url.searchParams.delete(paramName);
      } else {
        url.searchParams.set(paramName, next);
      }
      window.history.pushState({ [paramName]: next }, '', `${url.pathname}${url.search}${url.hash}`);
    },
    [defaultTab, paramName]
  );

  return [tab, setTab];
}

/**
 * Pushes a lightweight history entry when a modal/drawer/lightbox opens so pressing
 * the browser Back button closes that overlay instead of leaving the current page.
 */
export function useHistoryBackClose(
  isOpen: boolean,
  onClose: () => void,
  stateKey: string
): void {
  const pushedRef = useRef(false);
  const closedByPopRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isOpen && !pushedRef.current) {
      pushedRef.current = true;
      closedByPopRef.current = false;
      const currentState =
        window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
      window.history.pushState(
        { ...currentState, __overlayModal: stateKey },
        '',
        window.location.href
      );
    } else if (!isOpen && pushedRef.current) {
      pushedRef.current = false;
      if (
        !closedByPopRef.current &&
        window.history.state &&
        typeof window.history.state === 'object' &&
        window.history.state.__overlayModal === stateKey
      ) {
        window.history.back();
      }
      closedByPopRef.current = false;
    }
  }, [isOpen, stateKey]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isOpen) return;

    const handlePopState = () => {
      if (!pushedRef.current) return;
      const currentKey =
        window.history.state && typeof window.history.state === 'object'
          ? window.history.state.__overlayModal
          : undefined;
      if (currentKey !== stateKey) {
        pushedRef.current = false;
        closedByPopRef.current = true;
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isOpen, stateKey]);
}
