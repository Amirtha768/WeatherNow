
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const message = document.getElementById("message");

const cityElement = document.getElementById("city");
const temperature = document.getElementById("temperature");
const condition = document.getElementById("condition");
const currentEmoji = document.getElementById("currentEmoji");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const forecast = document.getElementById("forecast");
const unitToggle = document.getElementById("unitToggle");

let unit = "C";
let currentWeatherData = null;

// Convert Celsius to Fahrenheit
function toFahrenheit(c) {
    return Math.round((c * 9 / 5) + 32);
}

// Weather code description and emoji
function getWeatherEmoji(code) {
    if (code === 0) return ["Clear Sky", "☀️"];
    if (code === 1 || code === 2) return ["Partly Cloudy", "🌤️"];
    if (code === 3) return ["Cloudy", "☁️"];
    if (code >= 45 && code <= 48) return ["Foggy", "🌫️"];
    if (code >= 51 && code <= 57) return ["Drizzle", "🌦️"];
    if (code >= 61 && code <= 67) return ["Rain", "🌧️"];
    if (code >= 71 && code <= 77) return ["Snow", "❄️"];
    if (code >= 80 && code <= 82) return ["Rain Showers", "🌦️"];
    if (code >= 85 && code <= 86) return ["Snow Showers", "🌨️"];
    if (code >= 95) return ["Thunderstorm", "⛈️"];

    return ["Unknown", "🌡️"];
}

// API 1: Get city coordinates
async function getCoordinates(city) {
    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to find city.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found.");
    }

    return data.results[0];
}

// API 2: Get live weather
async function getWeather(lat, lon) {
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch weather.");
    }

    return await response.json();
}

// Convert API data into our dashboard format
function convertWeatherData(city, data) {
    return {
        city: city,
        current: {
            temperature: data.current.temperature_2m,
            humidity: data.current.relative_humidity_2m,
            windSpeed: data.current.wind_speed_10m,
            weatherCode: data.current.weather_code
        },
        daily: data.daily.time.map((date, index) => ({
            date: date,
            max: data.daily.temperature_2m_max[index],
            min: data.daily.temperature_2m_min[index],
            weatherCode: data.daily.weather_code[index]
        }))
    };
}

// Display current weather
function renderCurrent(data) {
    cityElement.textContent = data.city;

    const info = getWeatherEmoji(data.current.weatherCode);

    currentEmoji.textContent = info[1];
    condition.textContent = info[0];

    const temp = unit === "C"
        ? Math.round(data.current.temperature)
        : toFahrenheit(data.current.temperature);

    temperature.textContent = `${temp}°${unit}`;

    humidity.textContent = data.current.humidity;
    wind.textContent = data.current.windSpeed;
}

// Display 7-day forecast
function renderForecast(days) {
    forecast.innerHTML = "";

    days.forEach(day => {
        const info = getWeatherEmoji(day.weatherCode);

        const max = unit === "C"
            ? Math.round(day.max)
            : toFahrenheit(day.max);

        const min = unit === "C"
            ? Math.round(day.min)
            : toFahrenheit(day.min);

        const date = new Date(day.date + "T00:00:00");

        const card = document.createElement("div");
        card.className = "forecast-card";

        card.innerHTML = `
            <p>${date.toLocaleDateString("en-US", {
                weekday: "short"
            })}</p>
            <div class="emoji">${info[1]}</div>
            <p>${info[0]}</p>
            <p><strong>${max}° / ${min}°</strong></p>
        `;

        forecast.appendChild(card);
    });
}

// Render complete dashboard
function renderWeather(data) {
    renderCurrent(data);
    renderForecast(data.daily);
}

// Search city and fetch live weather
async function searchCity(city) {
    if (!city.trim()) {
        message.textContent = "Please enter a city name.";
        return;
    }

    try {
        message.textContent = "Loading weather...";
        searchButton.disabled = true;
        searchButton.textContent = "Loading...";

        const location = await getCoordinates(city);

        const weatherData = await getWeather(
            location.latitude,
            location.longitude
        );

        currentWeatherData = convertWeatherData(
            location.name,
            weatherData
        );

        renderWeather(currentWeatherData);
        message.textContent = "";

    } catch (error) {
        message.textContent =
            error instanceof TypeError
                ? "Network error. Please check your internet connection."
                : error.message;

        if (error.message === "City not found.") {
            forecast.innerHTML = "";
        }

    } finally {
        searchButton.disabled = false;
        searchButton.textContent = "Search";
    }
}

// Search form event
searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const city = cityInput.value.trim();

    searchCity(city);
});

// Celsius / Fahrenheit toggle
unitToggle.addEventListener("click", function() {
    unit = unit === "C" ? "F" : "C";

    unitToggle.textContent =
        unit === "C" ? "Switch to °F" : "Switch to °C";

    if (currentWeatherData) {
        renderWeather(currentWeatherData);
    }
});

// Load default city
searchCity("Madurai");
