/**
 * Mobile API Configuration
 * Supports Android Emulator (10.0.2.2), USB debugging (localhost), and Physical Device LAN IP.
 */

export const DEFAULT_API_URLS = {
  PRODUCTION: 'https://classtrack.lytic.co.in/api',
  LOCALHOST: 'http://127.0.0.1:5001/api',
  PHYSICAL_LAN: 'http://192.168.1.6:5001/api',
  EMULATOR: 'http://10.0.2.2:5001/api',
};

export const API_CONFIG = {
  BASE_URL: DEFAULT_API_URLS.PRODUCTION,
  EMULATOR_URL: DEFAULT_API_URLS.EMULATOR,
  LAN_URL: DEFAULT_API_URLS.PHYSICAL_LAN,
  USB_REVERSE_URL: DEFAULT_API_URLS.LOCALHOST,
};

let currentBaseUrl = DEFAULT_API_URLS.PRODUCTION;

export function getBaseUrl(): string {
  return currentBaseUrl;
}

export function setBaseUrl(url: string): void {
  currentBaseUrl = url.replace(/\/+$/, '');
  API_CONFIG.BASE_URL = currentBaseUrl;
}
