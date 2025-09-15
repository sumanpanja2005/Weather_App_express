const express = require("express");
const cors = require("cors");
const path = require("path");
let sqlite3;
try {
  sqlite3 = require("sqlite3").verbose();
} catch (_) {
  console.warn(
    "SQLite3 not available. Falling back to in-memory history store."
  );
}
const WeatherService = require("./weatherService");
require("dotenv").config({ path: "./config.env" });

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Database setup (optional)
let db = null;
let memoryHistory = [];
if (sqlite3) {
  db = new sqlite3.Database(process.env.DB_PATH || "./weather.db");
}

// Initialize database tables
if (db) {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS search_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      city TEXT NOT NULL,
      country TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      temperature REAL,
      weather_condition TEXT
    )`);
  });
}

// Initialize weather service
const weatherService = new WeatherService();

// Helper functions now use the WeatherService
async function getWeatherData(city, units = "metric") {
  return await weatherService.getWeatherData(city, units);
}

async function getForecastData(city, units = "metric") {
  return await weatherService.getForecastData(city, units);
}

async function getWeatherByCoords(lat, lon, units = "metric") {
  return await weatherService.getWeatherByCoords(lat, lon, units);
}

// Reverse geocode coordinates to city/country using available providers
async function reverseGeocode(lat, lon) {
  // Use WeatherService reverse geocoding (Nominatim)
  try {
    const place = await weatherService.reverseGeocode(lat, lon);
    if (place) return place;
  } catch (_) {}

  return null;
}

// Resolve a user-provided city name to coordinates (and normalized city/country)
async function resolveCityToCoords(cityName) {
  // Use WeatherService geocoding (Nominatim)
  try {
    const resolved = await weatherService.geocodeCityToCoords(cityName);
    if (resolved) return resolved;
  } catch (_) {}

  return null;
}

// Helper function to save search history
function saveSearchHistory(weatherData) {
  const { city, country, temperature, weather_condition } = weatherData;
  if (db) {
    db.run(
      `INSERT INTO search_history (city, country, temperature, weather_condition) 
       VALUES (?, ?, ?, ?)`,
      [city, country, temperature, weather_condition],
      (err) => {
        if (err) {
          console.error("Error saving search history:", err);
        }
      }
    );
  } else {
    memoryHistory.unshift({
      id: Date.now(),
      city,
      country,
      timestamp: new Date().toISOString(),
      temperature,
      weather_condition,
    });
    // Cap memory history
    if (memoryHistory.length > 50) memoryHistory.length = 50;
  }
}

// Remove Visual Crossing helper; we now standardize on OpenMeteo only

// Routes

// Main weather route
app.get("/weather", async (req, res) => {
  try {
    const { city, units = "metric" } = req.query;

    if (!city) {
      return res.status(400).json({
        success: false,
        error: "City name is required",
      });
    }

    // Resolve the city and fetch weather via OpenMeteo
    let weatherData;
    const resolved = await resolveCityToCoords(city);
    if (resolved && resolved.latitude && resolved.longitude) {
      const coordData = await getWeatherByCoords(
        resolved.latitude,
        resolved.longitude,
        units
      );
      coordData.city = resolved.city || coordData.city;
      coordData.country = resolved.country || coordData.country;
      weatherData = coordData;
    } else {
      weatherData = await getWeatherData(city, units);
    }

    saveSearchHistory(weatherData);

    res.json({
      success: true,
      data: {
        city: weatherData.city,
        country: weatherData.country,
        temperature: weatherData.temperature,
        feels_like: weatherData.feels_like,
        humidity: weatherData.humidity,
        pressure: weatherData.pressure,
        weather_condition: weatherData.weather_condition,
        weather_description: weatherData.weather_description,
        weather_icon: weatherData.weather_icon,
        wind_speed: weatherData.wind_speed,
        wind_direction: weatherData.wind_direction,
        visibility: weatherData.visibility,
        sunrise: weatherData.sunrise,
        sunset: weatherData.sunset,
        units: weatherData.units,
        source: weatherData.source,
        uv_index: weatherData.uv_index ?? 0,
        rain: weatherData.rain ?? 0,
      },
    });
  } catch (error) {
    const status = /not found/i.test(error.message)
      ? 404
      : /missing|invalid|key/i.test(error.message)
      ? 500
      : 502;
    res.status(status).json({
      success: false,
      error: error.message,
    });
  }
});

// 5-day forecast route
app.get("/forecast", async (req, res) => {
  try {
    const { city, units = "metric" } = req.query;

    if (!city) {
      return res.status(400).json({
        success: false,
        error: "City name is required",
      });
    }

    // Try coordinate-based forecast first
    let forecastData;
    let resolved = null;
    try {
      resolved = await resolveCityToCoords(city);
    } catch (_) {}

    if (resolved && resolved.latitude && resolved.longitude) {
      try {
        // Reuse OpenMeteo forecast with coordinates
        forecastData = await weatherService.getOpenMeteoForecast(
          Number(resolved.latitude),
          Number(resolved.longitude),
          units
        );
        // Attach normalized city/country
        forecastData.city = resolved.city || forecastData.city;
        forecastData.country = resolved.country || forecastData.country;
      } catch (_) {
        // fallback to original path
      }
    }

    if (!forecastData) {
      // Fall back to existing static forecast
      forecastData = await getForecastData(city, units);
    }

    res.json({
      success: true,
      data: {
        city: forecastData.city,
        country: forecastData.country,
        forecast: forecastData.forecast,
        source: forecastData.source,
      },
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      error: error.message,
    });
  }
});

// Current location weather route
app.get("/weather/current-location", async (req, res) => {
  try {
    const { lat, lon, units = "metric" } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({
        success: false,
        error: "Latitude and longitude are required",
      });
    }

    // Fetch weather by coordinates
    const weatherData = await getWeatherByCoords(lat, lon, units);

    // Try to resolve real city/country names for coordinates
    try {
      const place = await reverseGeocode(lat, lon);
      if (place) {
        weatherData.city = place.city || weatherData.city;
        weatherData.country = place.country || weatherData.country;
      }
    } catch (_) {
      // keep original names
    }

    // Save to search history
    saveSearchHistory(weatherData);

    const formattedData = {
      success: true,
      data: {
        city: weatherData.city,
        country: weatherData.country,
        temperature: weatherData.temperature,
        feels_like: weatherData.feels_like,
        humidity: weatherData.humidity,
        pressure: weatherData.pressure,
        weather_condition: weatherData.weather_condition,
        weather_description: weatherData.weather_description,
        weather_icon: weatherData.weather_icon,
        wind_speed: weatherData.wind_speed,
        wind_direction: weatherData.wind_direction,
        visibility: weatherData.visibility,
        sunrise: weatherData.sunrise,
        sunset: weatherData.sunset,
        units: weatherData.units,
        source: weatherData.source,
        uv_index: weatherData.uv_index || 0,
        rain: weatherData.rain || 0,
        coordinates: weatherData.coordinates,
      },
    };

    res.json(formattedData);
  } catch (error) {
    res.status(404).json({
      success: false,
      error: error.message,
    });
  }
});

// Search history route
app.get("/history", (req, res) => {
  if (db) {
    db.all(
      `SELECT * FROM search_history 
       ORDER BY timestamp DESC 
       LIMIT 20`,
      (err, rows) => {
        if (err) {
          return res.status(500).json({
            success: false,
            error: "Failed to fetch search history",
          });
        }
        res.json({ success: true, data: rows });
      }
    );
  } else {
    res.json({ success: true, data: memoryHistory.slice(0, 20) });
  }
});

// Clear history route
app.delete("/history", (req, res) => {
  if (db) {
    db.run("DELETE FROM search_history", (err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          error: "Failed to clear search history",
        });
      }
      res.json({
        success: true,
        message: "Search history cleared successfully",
      });
    });
  } else {
    memoryHistory = [];
    res.json({ success: true, message: "Search history cleared successfully" });
  }
});

// Serve the main page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: "Something went wrong!",
  });
});

// Google search fallback route for city not found
app.get("/google-search", async (req, res) => {
  try {
    const { city } = req.query;

    if (!city) {
      return res.status(400).json({
        success: false,
        error: "City name is required",
      });
    }

    // Create Google search URL for weather
    const searchQuery = encodeURIComponent(`${city} weather today`);
    const googleSearchUrl = `https://www.google.com/search?q=${searchQuery}`;

    res.json({
      success: true,
      data: {
        city: city,
        searchUrl: googleSearchUrl,
        message: `Weather data not found for "${city}". Click to search on Google.`,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to generate search URL",
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🌤️  Weather App is running on http://localhost:${PORT}`);
  console.log(`📊 API Documentation:`);
  console.log(`   GET /weather?city=London&units=metric`);
  console.log(`   GET /forecast?city=London&units=metric`);
  console.log(
    `   GET /weather/current-location?lat=51.5074&lon=-0.1278&units=metric`
  );
  console.log(`   GET /history`);
  console.log(`   DELETE /history`);
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down Weather App...");
  if (db) {
    db.close((err) => {
      if (err) {
        console.error("Error closing database:", err);
      } else {
        console.log("✅ Database connection closed.");
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});
