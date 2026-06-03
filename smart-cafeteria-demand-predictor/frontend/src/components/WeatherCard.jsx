import { CloudRain, CloudSun, Droplets, MapPin, ThermometerSun } from "lucide-react";

export default function WeatherCard({ weather, message }) {
  if (!weather) {
    return (
      <section className="panel-card">
        <div className="section-title">
          <h3>Weather Signal</h3>
          <CloudSun size={20} />
        </div>
        <div className="empty-state">Weather data will appear after the backend is running.</div>
      </section>
    );
  }

  return (
    <section className="panel-card weather-card">
      <div className="section-title">
        <div>
          <p className="eyebrow">Weather Signal</p>
          <h3>{weather.weather_condition}</h3>
        </div>
        <CloudSun size={24} />
      </div>
      <div className="weather-stats">
        <div>
          <ThermometerSun size={18} />
          <strong>{Number(weather.temperature).toFixed(1)} deg C</strong>
          <span>Temperature</span>
        </div>
        <div>
          <Droplets size={18} />
          <strong>{weather.humidity}%</strong>
          <span>Humidity</span>
        </div>
        <div>
          <CloudRain size={18} />
          <strong>{Number(weather.rain_probability).toFixed(0)}%</strong>
          <span>Rain probability</span>
        </div>
      </div>
      <p className="weather-message">{message}</p>
      <div className="location-row">
        <MapPin size={16} />
        {weather.city}
      </div>
    </section>
  );
}
