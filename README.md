# 🌤️ Weather Information Web Application

A comprehensive, full-stack weather application built with Express.js that provides real-time weather data, 5-day forecasts, search history, and current location weather.

## ✨ Features

### Core Features

- **Real-time Weather Data**: Get current weather for any city worldwide
- **5-Day Forecast**: Extended weather predictions with daily summaries
- **Current Location Weather**: Automatic weather detection using geolocation
- **Search History**: Track and revisit previous searches
- **Multiple Units**: Support for Celsius, Fahrenheit, and Kelvin
- **Responsive Design**: Beautiful, modern UI that works on all devices

### Advanced Features

- **Database Integration**: SQLite database for persistent search history
- **Error Handling**: Comprehensive error handling for API failures and invalid cities
- **RESTful API**: Clean, well-documented API endpoints
- **Real-time Updates**: Dynamic weather data without page refresh
- **Weather Icons**: Visual weather representation with Font Awesome icons

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone or download the project**

   ```bash
   cd weather-app
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment variables**

   - Uses OpenMeteo (no key required) and OpenStreetMap Nominatim for geocoding.
   - Optional `config.env`:
     ```
     PORT=3000
     DB_PATH=./weather.db
     ```

4. **Start the application**

   ```bash
   npm start
   # or for development with auto-reload
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🔧 API Endpoints

### Weather Data

- `GET /weather?city=London&units=metric` - Get current weather for a city
- `GET /weather/current-location?lat=51.5074&lon=-0.1278&units=metric` - Get weather by coordinates

### Forecast

- `GET /forecast?city=London&units=metric` - Get 5-day weather forecast

### Search History

- `GET /history` - Get search history
- `DELETE /history` - Clear search history

### Parameters

- `city` (required for weather/forecast): City name
- `lat`, `lon` (required for current-location): Latitude and longitude
- `units` (optional): `metric` (default), `imperial`, or `kelvin`

## 📊 API Response Format

### Weather Response

```json
{
  "success": true,
  "data": {
    "city": "London",
    "country": "GB",
    "temperature": 15,
    "feels_like": 13,
    "humidity": 65,
    "pressure": 1013,
    "weather_condition": "Clouds",
    "weather_description": "overcast clouds",
    "weather_icon": "04d",
    "wind_speed": 3.2,
    "wind_direction": 180,
    "visibility": 10,
    "sunrise": "7:30:00 AM",
    "sunset": "5:45:00 PM",
    "units": "metric"
  }
}
```

### Forecast Response

```json
{
  "success": true,
  "data": {
    "city": "London",
    "country": "GB",
    "forecast": [
      {
        "date": "Mon Dec 18 2023",
        "temperature": 12,
        "humidity": 70,
        "wind_speed": 2.5,
        "weather_condition": "Clouds",
        "units": "metric"
      }
    ]
  }
}
```

## 🛠️ Technology Stack

### Backend

- **Express.js**: Web framework for Node.js
- **Axios**: HTTP client for API requests
- **OpenMeteo**: Weather data provider (no API key required)
- **SQLite3**: Lightweight database for search history
- **CORS**: Cross-origin resource sharing
- **dotenv**: Environment variable management

### Frontend

- **Vanilla JavaScript**: No framework dependencies
- **HTML5 & CSS3**: Modern web standards
- **Font Awesome**: Icon library
- **Google Fonts**: Typography (Poppins)
- **CSS Grid & Flexbox**: Responsive layout

## 🎨 UI Features

- **Modern Design**: Clean, professional interface with gradient backgrounds
- **Responsive Layout**: Works perfectly on desktop, tablet, and mobile
- **Interactive Elements**: Hover effects, smooth transitions, and animations
- **Weather Icons**: Visual representation of weather conditions
- **Color-coded Information**: Easy-to-read data presentation
- **Loading States**: User feedback during API calls
- **Error Handling**: Clear error messages and recovery options

## 🔒 Error Handling

The application includes comprehensive error handling for:

- Invalid city names
- API key issues
- Network connectivity problems
- Geolocation permission denied
- Database connection errors
- Malformed API responses

## 📱 Mobile Responsiveness

- **Flexible Grid System**: Adapts to different screen sizes
- **Touch-friendly Interface**: Large buttons and touch targets
- **Optimized Typography**: Readable text on all devices
- **Responsive Images**: Scalable weather icons and graphics

## 🚀 Deployment

### Environment Variables

Optional `config.env`:

```
PORT=3000
DB_PATH=./weather.db
```

### Database

- SQLite is optional. If `sqlite3` is unavailable on the host, the app falls back to an in-memory history store.
- To enable SQLite on compatible hosts, install native binaries and set `DB_PATH`.

### Production Deployment

1. Set up your production environment variables
2. Install dependencies: `npm install --production`
3. Start the application: `npm start`
4. Configure your web server (nginx, Apache) to serve the app
5. Set up SSL certificates for HTTPS

### Cloud Deployment Options

- **Heroku**: Easy deployment with automatic scaling
- **Vercel**: Serverless deployment with zero configuration
- **AWS EC2**: Full control over your server environment
- **DigitalOcean**: Simple VPS deployment
- **Railway**: Modern deployment platform

## 🔧 Development

### Project Structure

```
weather-app/
├── app.js              # Main Express application
├── package.json        # Dependencies and scripts
├── config.env          # Environment variables template
├── weather.db          # SQLite database (created automatically)
├── public/             # Static files
│   └── index.html      # Frontend application
└── README.md           # This file
```

### Available Scripts

- `npm start`: Start the production server
- `npm run dev`: Start development server with nodemon

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [OpenWeatherMap](https://openweathermap.org/) for providing the weather API
- [Font Awesome](https://fontawesome.com/) for the beautiful icons
- [Google Fonts](https://fonts.google.com/) for the Poppins font family

## 📞 Support

If you encounter any issues or have questions:

1. Check the error messages in the browser console
2. Verify your API key is correct
3. Ensure you have an active internet connection
4. Check the server logs for detailed error information

---

**Happy Weather Tracking! 🌤️**
