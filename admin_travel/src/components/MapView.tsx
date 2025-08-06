import React, { useEffect, useState } from "react";
import { GoogleMap, useLoadScript, Marker } from "@react-google-maps/api";

const containerStyle = {
  width: "100%",
  height: "300px",
  borderRadius: "1rem",
};

const center = {
  lat: 10.9452, // Latitude của Biên Hòa
  lng: 106.8147, // Longitude của Biên Hòa
};

// Định nghĩa kiểu dữ liệu cho Weather
interface WeatherData {
  temp: number;
  description: string;
  icon: string;
}

export default function MapView() {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: "AIzaSyAOVYRIgupAurZup5y1PRh8Ismb1A3lLao", // Your Google Maps API Key
  });

  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const apiKey = "f5c379f9618101365ea7a9bdd58e4f84"; // <-- Thay bằng API Key của bạn
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${center.lat}&lon=${center.lng}&appid=${apiKey}&units=metric`
        );
        const data = await response.json();
        console.log(data);
        setWeather({
          temp: data.main.temp,
          description: data.weather[0].description,
          icon: data.weather[0].icon,
        });
      } catch (error) {
        console.error("Error fetching weather data:", error);
      }
    };

    fetchWeather();
  }, []);

  if (loadError) return <div>Error loading maps</div>;
  if (!isLoaded) return <div>Loading Maps...</div>;

  return (
    <div className="col-span-5 bg-white p-4 rounded-2xl shadow flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-gray-500 text-sm">Rome</h4>

        {/* Hiển thị nhiệt độ và icon thời tiết */}
        {weather ? (
          <div className="flex items-center space-x-2">
            <img
              src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
              alt={weather.description}
              className="w-10 h-10"
            />
            <span className="text-yellow-500 text-2xl">{Math.round(weather.temp)}°C</span>
          </div>
        ) : (
          <div className="text-gray-400 text-sm">Loading Weather...</div>
        )}
      </div>

      <div className="flex-1">
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={center}
          zoom={12}
        >
          {/* Marker cho vị trí trung tâm */}
          <Marker position={center} />
        </GoogleMap>
      </div>
    </div>
  );
}
