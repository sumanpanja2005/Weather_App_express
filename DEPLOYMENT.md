# 🚀 Weather App Deployment Guide

This guide will help you deploy your Weather Information Web Application to various platforms.

## 📋 Prerequisites

1. **OpenWeatherMap API Key**: Get your free API key from [OpenWeatherMap](https://openweathermap.org/api)
2. **Node.js**: Version 14 or higher
3. **Git**: For version control (optional but recommended)

## 🔧 Local Setup

### 1. Configure Environment Variables

1. Copy `config.env` to `.env`:

   ```bash
   cp config.env .env
   ```

2. Edit `.env` and add your API key:
   ```
   OPENWEATHER_API_KEY=your_actual_api_key_here
   PORT=3000
   DB_PATH=./weather.db
   ```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run Setup Check

```bash
npm run setup
```

### 4. Start the Application

```bash
# Production mode
npm start

# Development mode (with auto-reload)
npm run dev
```

## 🌐 Cloud Deployment Options

### Option 1: Heroku (Recommended for beginners)

1. **Install Heroku CLI**
   - Download from [heroku.com](https://devcenter.heroku.com/articles/heroku-cli)

2. **Create Heroku App**

   ```bash
   heroku create your-weather-app-name
   ```

3. **Set Environment Variables**

   ```bash
   heroku config:set OPENWEATHER_API_KEY=your_api_key_here
   heroku config:set NODE_ENV=production
   ```

4. **Deploy**

   ```bash
   git add .
   git commit -m "Initial deployment"
   git push heroku main
   ```

5. **Open Your App**
   ```bash
   heroku open
   ```

### Option 2: Vercel (Serverless)

1. **Install Vercel CLI**

   ```bash
   npm i -g vercel
   ```

2. **Create vercel.json**

   ```json
   {
     "version": 2,
     "builds": [
       {
         "src": "app.js",
         "use": "@vercel/node"
       }
     ],
     "routes": [
       {
         "src": "/(.*)",
         "dest": "app.js"
       }
     ],
     "env": {
       "OPENWEATHER_API_KEY": "@openweather_api_key"
     }
   }
   ```

3. **Deploy**

   ```bash
   vercel
   ```

4. **Set Environment Variables**
   - Go to Vercel dashboard
   - Add `OPENWEATHER_API_KEY` in project settings

### Option 3: Railway

1. **Connect GitHub Repository**
   - Go to [railway.app](https://railway.app)
   - Connect your GitHub account
   - Select your repository

2. **Set Environment Variables**
   - In Railway dashboard, add:
     - `OPENWEATHER_API_KEY`: your API key
     - `NODE_ENV`: production

3. **Deploy**
   - Railway automatically deploys on git push

### Option 4: DigitalOcean App Platform

1. **Create New App**
   - Go to DigitalOcean App Platform
   - Connect your GitHub repository

2. **Configure App**
   - Runtime: Node.js
   - Build Command: `npm install`
   - Run Command: `npm start`

3. **Set Environment Variables**
   - Add `OPENWEATHER_API_KEY`
   - Add `NODE_ENV=production`

4. **Deploy**
   - Click "Create Resources"

### Option 5: AWS EC2

1. **Launch EC2 Instance**
   - Choose Ubuntu 20.04 LTS
   - Configure security groups (open port 3000)

2. **Connect and Setup**

   ```bash
   ssh -i your-key.pem ubuntu@your-ec2-ip

   # Update system
   sudo apt update && sudo apt upgrade -y

   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install PM2 for process management
   sudo npm install -g pm2
   ```

3. **Deploy Application**

   ```bash
   # Clone your repository
   git clone https://github.com/yourusername/weather-app.git
   cd weather-app

   # Install dependencies
   npm install

   # Create .env file
   echo "OPENWEATHER_API_KEY=your_api_key_here" > .env
   echo "PORT=3000" >> .env
   echo "NODE_ENV=production" >> .env

   # Start with PM2
   pm2 start app.js --name weather-app
   pm2 startup
   pm2 save
   ```

4. **Configure Nginx (Optional)**

   ```bash
   sudo apt install nginx

   # Create nginx config
   sudo nano /etc/nginx/sites-available/weather-app
   ```

   Add this configuration:

   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

   Enable the site:

   ```bash
   sudo ln -s /etc/nginx/sites-available/weather-app /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

## 🔒 Security Considerations

### Environment Variables

- Never commit `.env` files to version control
- Use strong, unique API keys
- Rotate API keys regularly

### HTTPS

- Always use HTTPS in production
- Configure SSL certificates (Let's Encrypt is free)
- Redirect HTTP to HTTPS

### Rate Limiting

Consider adding rate limiting for production:

```javascript
const rateLimit = require("express-rate-limit");

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});

app.use("/weather", limiter);
```

## 📊 Monitoring and Logging

### Health Check Endpoint

Add to your app.js:

```javascript
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});
```

### Logging

Consider adding Winston for structured logging:

```bash
npm install winston
```

## 🐛 Troubleshooting

### Common Issues

1. **API Key Not Working**
   - Verify the key is correct
   - Check if the key has proper permissions
   - Ensure the key is not expired

2. **Database Issues**
   - Check file permissions for SQLite database
   - Ensure the database directory exists

3. **Port Issues**
   - Make sure the port is not already in use
   - Check firewall settings

4. **CORS Issues**
   - Verify CORS configuration
   - Check if the frontend URL is allowed

### Debug Mode

Run with debug logging:

```bash
DEBUG=* npm start
```

## 📈 Performance Optimization

### Production Optimizations

1. **Enable Gzip Compression**

   ```javascript
   const compression = require("compression");
   app.use(compression());
   ```

2. **Cache Static Assets**

   ```javascript
   app.use(
     express.static("public", {
       maxAge: "1d",
     }),
   );
   ```

3. **Database Optimization**
   - Add indexes for frequently queried fields
   - Consider connection pooling for high traffic

## 🔄 CI/CD Pipeline

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Heroku
        uses: akhileshns/heroku-deploy@v3.12.12
        with:
          heroku_api_key: ${{secrets.HEROKU_API_KEY}}
          heroku_app_name: "your-app-name"
          heroku_email: "your-email@example.com"
```

## 📞 Support

If you encounter issues during deployment:

1. Check the application logs
2. Verify environment variables
3. Test the API endpoints manually
4. Check the browser console for errors

---

**Happy Deploying! 🚀**
