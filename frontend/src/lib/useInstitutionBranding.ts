'use client';

import { useEffect, useState } from 'react';
import { api, INITIAL_SCHOOL_SETTINGS, MediaItem } from '@/lib/api';

export const DEFAULT_SCHOOL_LOGO = '/school_logo.jpeg';
export const DEFAULT_SHOMITY_LOGO = '/committee_logo.jpeg';

export function extractLogoUrls(mediaList: MediaItem[]) {
  const logos = Array.isArray(mediaList) ? mediaList.filter(m => m && m.category === 'logo') : [];
  const schoolLogoUrl =
    logos.find(m => String(m.subtitle || '').toLowerCase() === 'school')?.url || DEFAULT_SCHOOL_LOGO;
  const shomityLogoUrl =
    logos.find(m => String(m.subtitle || '').toLowerCase() === 'shomity')?.url || DEFAULT_SHOMITY_LOGO;
  return { schoolLogoUrl, shomityLogoUrl };
}

export function useInstitutionBranding() {
  const [settings, setSettings] = useState<any>(INITIAL_SCHOOL_SETTINGS);
  const [schoolLogoUrl, setSchoolLogoUrl] = useState<string>(DEFAULT_SCHOOL_LOGO);
  const [shomityLogoUrl, setShomityLogoUrl] = useState<string>(DEFAULT_SHOMITY_LOGO);

  useEffect(() => {
    try {
      const cachedSettings = localStorage.getItem('bornomala_settings');
      if (cachedSettings) {
        setSettings((prev: any) => ({ ...prev, ...JSON.parse(cachedSettings) }));
      }
      const cachedMedia = localStorage.getItem('bornomala_media');
      if (cachedMedia) {
        const parsed = JSON.parse(cachedMedia);
        if (Array.isArray(parsed)) {
          const urls = extractLogoUrls(parsed);
          setSchoolLogoUrl(urls.schoolLogoUrl);
          setShomityLogoUrl(urls.shomityLogoUrl);
        }
      }
    } catch {
      // ignore invalid localStorage
    }

    let cancelled = false;
    Promise.all([api.getSettingsSecure(), api.getMediaSecure('logo')]).then(([setRes, logoRes]) => {
      if (cancelled) return;
      if (setRes.ok && setRes.data && typeof setRes.data === 'object') {
        setSettings((prev: any) => {
          const merged = { ...prev, ...setRes.data };
          try {
            localStorage.setItem('bornomala_settings', JSON.stringify(merged));
          } catch {
            // ignore
          }
          return merged;
        });
      }
      if (logoRes.ok && Array.isArray(logoRes.data)) {
        const urls = extractLogoUrls(logoRes.data);
        setSchoolLogoUrl(urls.schoolLogoUrl);
        setShomityLogoUrl(urls.shomityLogoUrl);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return {
    settings,
    schoolName: settings?.schoolName || INITIAL_SCHOOL_SETTINGS.schoolName,
    bengaliName: settings?.bengaliName || INITIAL_SCHOOL_SETTINGS.bengaliName,
    shomityName: settings?.shomityName || INITIAL_SCHOOL_SETTINGS.shomityName,
    shomityNameBn: settings?.shomityNameBn || INITIAL_SCHOOL_SETTINGS.shomityNameBn,
    schoolLogoUrl,
    shomityLogoUrl,
  };
}
