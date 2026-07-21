export interface WeatherData {
  hourly: {
    time: string[];
    temperature2m: number[];
    precipitationProbability: number[];
    precipitationMm: number[];
    pressureMsl: number[];
    windSpeed10m: number[];
    windGusts10m: number[];
    windDirection10m: number[];
    weatherCode: number[];
  };
  daily: {
    sunrise: string;
    sunset: string;
  };
}

export interface MarineData {
  hourly: {
    time: string[];
    waveHeightM: number[];
    wavePeriodS: number[];
    swellWaveHeightM: number[];
    swellWavePeriodS: number[];
    seaSurfaceTempC: number[];
  };
}

export async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set(
    'hourly',
    'temperature_2m,precipitation_probability,precipitation,pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code'
  );
  url.searchParams.set('daily', 'sunrise,sunset');
  url.searchParams.set('temperature_unit', 'fahrenheit');
  url.searchParams.set('wind_speed_unit', 'mph');
  url.searchParams.set('past_days', '1');
  url.searchParams.set('forecast_days', '2');
  url.searchParams.set('timezone', 'auto');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Open-Meteo weather request failed: ${res.status}`);
  const json = await res.json();

  return {
    hourly: {
      time: json.hourly.time,
      temperature2m: json.hourly.temperature_2m,
      precipitationProbability: json.hourly.precipitation_probability,
      precipitationMm: json.hourly.precipitation,
      pressureMsl: json.hourly.pressure_msl,
      windSpeed10m: json.hourly.wind_speed_10m,
      windGusts10m: json.hourly.wind_gusts_10m,
      windDirection10m: json.hourly.wind_direction_10m,
      weatherCode: json.hourly.weather_code,
    },
    daily: {
      sunrise: json.daily.sunrise[1] ?? json.daily.sunrise[0],
      sunset: json.daily.sunset[1] ?? json.daily.sunset[0],
    },
  };
}

export async function fetchMarine(lat: number, lon: number): Promise<MarineData> {
  const url = new URL('https://marine-api.open-meteo.com/v1/marine');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set(
    'hourly',
    'wave_height,wave_period,swell_wave_height,swell_wave_period,sea_surface_temperature'
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '2');

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Open-Meteo marine request failed: ${res.status}`);
  const json = await res.json();

  return {
    hourly: {
      time: json.hourly.time,
      waveHeightM: json.hourly.wave_height,
      wavePeriodS: json.hourly.wave_period,
      swellWaveHeightM: json.hourly.swell_wave_height,
      swellWavePeriodS: json.hourly.swell_wave_period,
      seaSurfaceTempC: json.hourly.sea_surface_temperature,
    },
  };
}

export function nearestHourIndex(times: string[], now: Date = new Date()): number {
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const diff = Math.abs(new Date(times[i]).getTime() - now.getTime());
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return best;
}

export const weatherCodeDescriptions: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  71: 'Light snow',
  80: 'Rain showers',
  81: 'Rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm w/ hail',
  99: 'Thunderstorm w/ hail',
};
