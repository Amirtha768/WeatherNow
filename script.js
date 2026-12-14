
const sampleWeather = {
    current: {
        city: "Madurai",
        temperature: 30,
        condition: "sunny",
        humidity: 65,
        windSpeed: 12
    },

    daily: [
        { day: "Monday", temperature: 30, condition: "sunny" },
        { day: "Tuesday", temperature: 32, condition: "cloudy" },
        { day: "Wednesday", temperature: 29, condition: "rain" },
        { day: "Thursday", temperature: 31, condition: "sunny" },
        { day: "Friday", temperature: 28, condition: "cloudy" },
        { day: "Saturday", temperature: 27, condition: "rain" },
        { day: "Sunday", temperature: 33, condition: "sunny" }
    ]
};

let unit = "C";

function toFahrenheit(c) {
    return Math.round(c * 9 / 5 + 32);
}

function getWeatherEmoji(condition) {
    const emojis = {
        sunny: "☀️",
        cloudy: "☁️",
        rain: "🌧️"
    };

    return emojis[condition.toLowerCase()] || "🌤️";
}

function formatTemperature(celsius) {
    return unit === "C"
        ? celsius + "°C"
        : toFahrenheit(celsius) + "°F";
}

function renderCurrent(data) {
    document.getElementById("city").textContent = data.city;

    document.getElementById("temperature").textContent =
        formatTemperature(data.temperature);

    document.getElementById("currentEmoji").textContent =
        getWeatherEmoji(data.condition);

    document.getElementById("condition").textContent =
        data.condition;

    document.getElementById("humidity").textContent =
        data.humidity + "%";

    document.getElementById("wind").textContent =
        data.windSpeed + " km/h";
}

function renderForecast(days) {
    const container = document.getElementById("forecast");

    container.innerHTML = "";

    days.forEach(day => {
        const card = document.createElement("div");

        card.className = "forecast-card";

        card.innerHTML = `
            <h3>${day.day}</h3>
            <p>${getWeatherEmoji(day.condition)}</p>
            <h2>${formatTemperature(day.temperature)}</h2>
            <p>${day.condition}</p>
        `;

        container.appendChild(card);
    });
}

function renderWeather() {
    renderCurrent(sampleWeather.current);
    renderForecast(sampleWeather.daily);
}

document.getElementById("unitToggle").addEventListener("click", function() {
    unit = unit === "C" ? "F" : "C";

    this.textContent = unit === "C"
        ? "Switch to °F"
        : "Switch to °C";

    renderWeather();
});

document.getElementById("searchForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const city = document.getElementById("cityInput").value.trim();
    const message = document.getElementById("message");

    if (city === "") {
        message.textContent = "Please enter a city name!";
        return;
    }

    sampleWeather.current.city = city;

    message.textContent = "Sample weather displayed for " + city;

    renderWeather();
});

renderWeather();
