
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
const saveCityButton = document.getElementById("saveCityButton");
const savedCitiesContainer = document.getElementById("savedCities");

let unit = localStorage.getItem("weatherUnit") || "C";
let savedCities = [];
let currentWeatherData = null;
let currentLocation = null;

// Load saved cities safely
try {
    savedCities = JSON.parse(
        localStorage.getItem("savedCities") || "[]"
    );

    if (!Array.isArray(savedCities)) {
        savedCities = [];
    }
} catch (error) {
    savedCities = [];
}

// Get weather emoji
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

// Celsius to Fahrenheit
function toFahrenheit(c) {
    return Math.round((c * 9 / 5) + 32);
}

// Get city coordinates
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

// Get live weather
async function getWeather(lat, lon) {
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch weather.");
    }

    return await response.json();
}

// Convert API data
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

// Render current weather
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

    unitToggle.textContent =
        unit === "C" ? "Switch to °F" : "Switch to °C";

    const isSaved = savedCities.some(
        city => city.name.toLowerCase() === data.city.toLowerCase()
    );

    saveCityButton.textContent =
        isSaved ? "★ Saved" : "☆ Save City";
}

// Render 7-day forecast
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

        const dayName = document.createElement("p");
        dayName.textContent = date.toLocaleDateString(
            "en-US",
            { weekday: "short" }
        );

        const emoji = document.createElement("div");
        emoji.className = "emoji";
        emoji.textContent = info[1];

        const description = document.createElement("p");
        description.textContent = info[0];

        const temperatures = document.createElement("p");
        temperatures.textContent = `${max}° / ${min}°`;

        card.append(dayName, emoji, description, temperatures);
        forecast.appendChild(card);
    });
}

// Render complete dashboard
function renderWeather(data) {
    renderCurrent(data);
    renderForecast(data.daily);
}

// Save cities to localStorage
function saveCities() {
    localStorage.setItem(
        "savedCities",
        JSON.stringify(savedCities)
    );
}

// Render favourite city buttons
function renderSavedCities() {
    savedCitiesContainer.innerHTML = "";

    if (savedCities.length === 0) {
        savedCitiesContainer.textContent = "No saved cities yet.";
        return;
    }

    savedCities.forEach(city => {
        const item = document.createElement("div");
        item.className = "saved-item";

        const cityButton = document.createElement("button");
        cityButton.className = "city-chip";
        cityButton.type = "button";
        cityButton.textContent = city.name;

        cityButton.addEventListener("click", () => {
            loadSavedCity(city);
        });

        const removeButton = document.createElement("button");
        removeButton.className = "remove-city";
        removeButton.type = "button";
        removeButton.textContent = "×";
        removeButton.setAttribute(
            "aria-label",
            `Remove ${city.name}`
        );

        removeButton.addEventListener("click", () => {
            removeCity(city);
        });

        item.append(cityButton, removeButton);
        savedCitiesContainer.appendChild(item);
    });
}

// Save current city
function saveCurrentCity() {
    if (!currentLocation || !currentWeatherData) {
        return;
    }

    const alreadySaved = savedCities.some(
        city => city.name.toLowerCase() ===
            currentLocation.name.toLowerCase()
    );

    if (alreadySaved) {
        message.textContent = "City already saved!";
        return;
    }

    savedCities.push({
        name: currentLocation.name,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude
    });

    saveCities();
    renderSavedCities();
    renderCurrent(currentWeatherData);

    message.textContent = "City saved successfully! ⭐";
}

// Remove favourite city
function removeCity(cityToRemove) {
    savedCities = savedCities.filter(
        city => city.name.toLowerCase() !==
            cityToRemove.name.toLowerCase()
    );

    saveCities();
    renderSavedCities();

    if (currentWeatherData) {
        renderCurrent(currentWeatherData);
    }

    message.textContent = "City removed from favourites.";
}

// Load saved city directly using coordinates
async function loadSavedCity(city) {
    try {
        message.textContent = "Loading " + city.name + "...";

        searchButton.disabled = true;

        const weatherData = await getWeather(
            city.latitude,
            city.longitude
        );

        currentLocation = {
            name: city.name,
            latitude: city.latitude,
            longitude: city.longitude
        };

        currentWeatherData = convertWeatherData(
            city.name,
            weatherData
        );

        renderWeather(currentWeatherData);

        localStorage.setItem("lastCity", city.name);

        message.textContent = "";

    } catch (error) {
        message.textContent = "Unable to load saved city.";
    } finally {
        searchButton.disabled = false;
    }
}

// Search any city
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

        currentLocation = {
            name: location.name,
            latitude: location.latitude,
            longitude: location.longitude
        };

        currentWeatherData = convertWeatherData(
            location.name,
            weatherData
        );

        renderWeather(currentWeatherData);

        localStorage.setItem("lastCity", location.name);

        message.textContent = "";

    } catch (error) {
        message.textContent =
            error instanceof TypeError
                ? "Network error. Check your internet connection."
                : error.message;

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

// Save city button
saveCityButton.addEventListener("click", saveCurrentCity);

// Celsius / Fahrenheit toggle
unitToggle.addEventListener("click", function() {
    unit = unit === "C" ? "F" : "C";

    localStorage.setItem("weatherUnit", unit);

    if (currentWeatherData) {
        renderWeather(currentWeatherData);
    }
});

// Start application
async function initializeApp() {
    renderSavedCities();

    const lastCity = localStorage.getItem("lastCity") || "Madurai";

    await searchCity(lastCity);
}

initializeApp();
