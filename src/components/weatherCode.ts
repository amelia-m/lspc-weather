/** Open-Meteo's weather codes (its "WMO Weather interpretation codes"
 *  table, read at open-meteo.com/en/docs on 2026-12-09) as a compact icon
 *  and label. Open-Meteo's own codes only; nothing in this app derives one.
 *
 *  Freezing drizzle (56, 57), freezing rain (66, 67), and hail (96, 99) have
 *  labels of their own: until 2026-12-09 the map grouped codes by range and
 *  printed them "Drizzle", "Rain", and "Thunderstorm" (the review of
 *  2026-12-08, item 11). Intensity is left out, as it always was: the
 *  outlook's cell has room for the kind of weather, not its strength. */
export function weatherCode(code: number | null): { icon: string; label: string } {
  if (code == null) return { icon: '·', label: '—' };
  if (code === 0) return { icon: '☀️', label: 'Clear' };
  if (code === 1) return { icon: '🌤️', label: 'Mainly clear' };
  if (code === 2) return { icon: '⛅', label: 'Partly cloudy' };
  if (code === 3) return { icon: '☁️', label: 'Overcast' };
  if (code === 45 || code === 48) return { icon: '🌫️', label: 'Fog' };
  if (code === 56 || code === 57) return { icon: '🌧️', label: 'Freezing drizzle' };
  if (code >= 51 && code <= 55) return { icon: '🌦️', label: 'Drizzle' };
  if (code === 66 || code === 67) return { icon: '🌧️', label: 'Freezing rain' };
  if (code >= 61 && code <= 65) return { icon: '🌧️', label: 'Rain' };
  if (code >= 71 && code <= 77) return { icon: '🌨️', label: 'Snow' };
  if (code >= 80 && code <= 82) return { icon: '🌦️', label: 'Showers' };
  if (code === 85 || code === 86) return { icon: '🌨️', label: 'Snow showers' };
  if (code === 96 || code === 99) return { icon: '⛈️', label: 'Thunderstorm, hail' };
  if (code === 95 || code === 97) return { icon: '⛈️', label: 'Thunderstorm' };
  return { icon: '·', label: `Code ${code}` };
}
