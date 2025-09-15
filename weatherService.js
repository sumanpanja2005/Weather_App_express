const { fetchWeatherApi } = require("openmeteo");
const axios = require("axios");

class WeatherService {
  constructor() {
    this.openMeteoBaseUrl = "https://api.open-meteo.com/v1/forecast";
  }

  // Geocoding using OpenStreetMap Nominatim
  async geocodeCityToCoords(cityName) {
    const response = await axios.get(
      "https://nominatim.openstreetmap.org/search",
      {
        params: {
          q: cityName,
          format: "jsonv2",
          addressdetails: 1,
          limit: 1,
        },
        headers: { "User-Agent": "weather-app/1.0" },
      }
    );
    if (Array.isArray(response.data) && response.data[0]) {
      const entry = response.data[0];
      const addr = entry.address || {};
      const name =
        entry.display_name?.split(",")[0] ||
        addr.city ||
        addr.town ||
        addr.village ||
        cityName;
      const country = addr.country_code
        ? addr.country_code.toUpperCase()
        : addr.country || "";
      return {
        latitude: Number(entry.lat),
        longitude: Number(entry.lon),
        city: name,
        country,
      };
    }
    return null;
  }

  // OpenMeteo API methods
  async getOpenMeteoData(lat, lon, units = "metric") {
    try {
      const params = {
        latitude: lat,
        longitude: lon,
        current: [
          "temperature_2m",
          "relative_humidity_2m",
          "is_day",
          "wind_speed_10m",
          "rain",
          "weather_code",
          "pressure_msl",
          "visibility",
          "uv_index",
        ],
        daily: [
          "weather_code",
          "temperature_2m_max",
          "temperature_2m_min",
          "wind_speed_10m_max",
          "precipitation_sum",
          "uv_index_max",
        ],
        hourly: [
          "temperature_2m",
          "relative_humidity_2m",
          "wind_speed_10m",
          "rain",
          "weather_code",
        ],
        timezone: "auto",
      };

      const url = this.openMeteoBaseUrl;
      const responses = await fetchWeatherApi(url, params);
      const response = responses[0];

      return this.formatOpenMeteoData(response, units);
    } catch (error) {
      throw new Error(`OpenMeteo: ${error.message}`);
    }
  }

  async getOpenMeteoForecast(lat, lon, units = "metric") {
    try {
      const params = {
        latitude: lat,
        longitude: lon,
        daily: [
          "weather_code",
          "temperature_2m_max",
          "temperature_2m_min",
          "wind_speed_10m_max",
          "precipitation_sum",
          "uv_index_max",
          "sunrise",
          "sunset",
        ],
        timezone: "auto",
        forecast_days: 5,
      };

      const url = this.openMeteoBaseUrl;
      const responses = await fetchWeatherApi(url, params);
      const response = responses[0];

      return this.formatOpenMeteoForecast(response, units);
    } catch (error) {
      throw new Error(`OpenMeteo Forecast: ${error.message}`);
    }
  }

  // Format OpenMeteo data
  formatOpenMeteoData(response, units) {
    const unitSymbol = this.getUnitSymbol(units);
    const utcOffsetSeconds = response.utcOffsetSeconds();
    const current = response.current();
    const daily = response.daily();

    // Get current weather
    const currentData = {
      time: new Date((Number(current.time()) + utcOffsetSeconds) * 1000),
      temperature_2m: current.variables(0).value(),
      relative_humidity_2m: current.variables(1).value(),
      is_day: current.variables(2).value(),
      wind_speed_10m: current.variables(3).value(),
      rain: current.variables(4).value(),
      weather_code: current.variables(5).value(),
      pressure_msl: current.variables(6)?.value() || 1013,
      visibility: current.variables(7)?.value() || 10,
      uv_index: current.variables(8)?.value() || 0,
    };

    // Get today's daily data
    const dailyData = {
      time: new Date((Number(daily.time()) + utcOffsetSeconds) * 1000),
      weather_code: daily.variables(0).valuesArray()[0],
      temperature_2m_max: daily.variables(1).valuesArray()[0],
      temperature_2m_min: daily.variables(2).valuesArray()[0],
      wind_speed_10m_max: daily.variables(3).valuesArray()[0],
      precipitation_sum: daily.variables(4).valuesArray()[0],
      uv_index_max: daily.variables(5).valuesArray()[0],
    };

    return {
      source: "OpenMeteo",
      city: "Current Location", // OpenMeteo doesn't provide city names
      country: "",
      temperature: Math.round(currentData.temperature_2m),
      feels_like: Math.round(currentData.temperature_2m), // Approximate
      humidity: Math.round(currentData.relative_humidity_2m),
      pressure: Math.round(currentData.pressure_msl),
      weather_condition: this.getWeatherConditionFromCode(
        currentData.weather_code
      ),
      weather_description: this.getWeatherDescriptionFromCode(
        currentData.weather_code
      ),
      weather_icon: this.getWeatherIconFromCode(
        currentData.weather_code,
        currentData.is_day
      ),
      wind_speed: Math.round(currentData.wind_speed_10m * 10) / 10,
      wind_direction: 0, // Not provided by OpenMeteo
      visibility: Math.round(currentData.visibility / 1000),
      uv_index: Math.round(currentData.uv_index),
      rain: Math.round(currentData.rain * 10) / 10,
      sunrise: "N/A", // Would need separate API call
      sunset: "N/A", // Would need separate API call
      units: units,
      unit_symbol: unitSymbol,
      coordinates: {
        latitude: response.latitude(),
        longitude: response.longitude(),
      },
    };
  }

  formatOpenMeteoForecast(response, units) {
    const unitSymbol = this.getUnitSymbol(units);
    const utcOffsetSeconds = response.utcOffsetSeconds();
    const daily = response.daily();

    const dailyData = {
      time: Array.from(
        { length: Number(daily.timeEnd() - daily.time()) / daily.interval() },
        (_, i) =>
          new Date(
            (Number(daily.time()) + i * daily.interval() + utcOffsetSeconds) *
              1000
          )
      ),
      weather_code: daily.variables(0).valuesArray(),
      temperature_2m_max: daily.variables(1).valuesArray(),
      temperature_2m_min: daily.variables(2).valuesArray(),
      wind_speed_10m_max: daily.variables(3).valuesArray(),
      precipitation_sum: daily.variables(4).valuesArray(),
      uv_index_max: daily.variables(5).valuesArray(),
      sunrise: daily.variables(6)?.valuesArray() || [],
      sunset: daily.variables(7)?.valuesArray() || [],
    };

    const forecast = dailyData.time.slice(0, 5).map((date, index) => ({
      date: date.toDateString(),
      temperature: Math.round(
        (dailyData.temperature_2m_max[index] +
          dailyData.temperature_2m_min[index]) /
          2
      ),
      temperature_max: Math.round(dailyData.temperature_2m_max[index]),
      temperature_min: Math.round(dailyData.temperature_2m_min[index]),
      humidity: 0, // Not provided in daily data
      wind_speed: Math.round(dailyData.wind_speed_10m_max[index] * 10) / 10,
      weather_condition: this.getWeatherConditionFromCode(
        dailyData.weather_code[index]
      ),
      precipitation: Math.round(dailyData.precipitation_sum[index] * 10) / 10,
      uv_index: Math.round(dailyData.uv_index_max[index]),
      units: units,
      unit_symbol: unitSymbol,
    }));

    return {
      source: "OpenMeteo",
      city: "Current Location",
      country: "",
      forecast: forecast,
    };
  }

  // Helper methods
  getUnitSymbol(units) {
    const symbols = {
      metric: "C",
      imperial: "F",
      kelvin: "K",
    };
    return symbols[units] || "C";
  }

  getWeatherConditionFromCode(code) {
    const weatherCodes = {
      0: "Clear",
      1: "Clear",
      2: "Partly Cloudy",
      3: "Overcast",
      45: "Fog",
      48: "Fog",
      51: "Drizzle",
      53: "Drizzle",
      55: "Drizzle",
      61: "Rain",
      63: "Rain",
      65: "Rain",
      71: "Snow",
      73: "Snow",
      75: "Snow",
      77: "Snow",
      80: "Rain Showers",
      81: "Rain Showers",
      82: "Rain Showers",
      85: "Snow Showers",
      86: "Snow Showers",
      95: "Thunderstorm",
      96: "Thunderstorm",
      99: "Thunderstorm",
    };
    return weatherCodes[code] || "Unknown";
  }

  getWeatherDescriptionFromCode(code) {
    const descriptions = {
      0: "Clear sky",
      1: "Mainly clear",
      2: "Partly cloudy",
      3: "Overcast",
      45: "Fog",
      48: "Depositing rime fog",
      51: "Light drizzle",
      53: "Moderate drizzle",
      55: "Dense drizzle",
      61: "Slight rain",
      63: "Moderate rain",
      65: "Heavy rain",
      71: "Slight snow",
      73: "Moderate snow",
      75: "Heavy snow",
      77: "Snow grains",
      80: "Slight rain showers",
      81: "Moderate rain showers",
      82: "Violent rain showers",
      85: "Slight snow showers",
      86: "Heavy snow showers",
      95: "Thunderstorm",
      96: "Thunderstorm with slight hail",
      99: "Thunderstorm with heavy hail",
    };
    return descriptions[code] || "Unknown weather";
  }

  getWeatherIconFromCode(code, isDay = true) {
    const iconMap = {
      0: isDay ? "01d" : "01n",
      1: isDay ? "02d" : "02n",
      2: isDay ? "03d" : "03n",
      3: "04d",
      45: "50d",
      48: "50d",
      51: "09d",
      53: "09d",
      55: "09d",
      61: "10d",
      63: "10d",
      65: "10d",
      71: "13d",
      73: "13d",
      75: "13d",
      77: "13d",
      80: "09d",
      81: "09d",
      82: "09d",
      85: "13d",
      86: "13d",
      95: "11d",
      96: "11d",
      99: "11d",
    };
    return iconMap[code] || "01d";
  }

  // Main method to get weather data by city using geocoding + OpenMeteo
  async getWeatherData(city, units = "metric") {
    const resolved = await this.geocodeCityToCoords(city);
    if (!resolved) throw new Error(`City not found: ${city}`);
    const data = await this.getOpenMeteoData(
      resolved.latitude,
      resolved.longitude,
      units
    );
    data.city = resolved.city || data.city;
    data.country = resolved.country || data.country;
    return data;
  }

  async getWeatherByCoords(lat, lon, units = "metric") {
    return await this.getOpenMeteoData(Number(lat), Number(lon), units);
  }

  async getForecastData(city, units = "metric") {
    const resolved = await this.geocodeCityToCoords(city);
    if (!resolved) throw new Error(`City not found: ${city}`);
    const data = await this.getOpenMeteoForecast(
      resolved.latitude,
      resolved.longitude,
      units
    );
    data.city = resolved.city || data.city;
    data.country = resolved.country || data.country;
    return data;
  }

  // Reverse geocoding using Nominatim
  async reverseGeocode(lat, lon) {
    try {
      const nom = await axios.get(
        "https://nominatim.openstreetmap.org/reverse",
        {
          params: { format: "jsonv2", lat, lon, addressdetails: 1 },
          headers: { "User-Agent": "weather-app/1.0" },
        }
      );
      const addr = nom.data && nom.data.address ? nom.data.address : {};
      const city =
        addr.city || addr.town || addr.village || addr.hamlet || nom.data.name;
      const country = addr.country_code
        ? addr.country_code.toUpperCase()
        : addr.country || "";
      if (city) return { city, country };
    } catch (_) {}
    return null;
  }
}

module.exports = WeatherService;
