
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");

const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");
const weatherCard = document.getElementById("weatherCard");
const historyList = document.getElementById("historyList");

// Get saved searches from local storage
let recentSearches = JSON.parse(
  localStorage.getItem("weatherSearches") || "[]"
);

// Weather descriptions and icons
function getWeatherInfo(code) {
  if (code === 0) return ["Clear sky", "☀️"];
  if (code === 1) return ["Mainly clear", "🌤️"];
  if (code === 2) return ["Partly cloudy", "⛅"];
  if (code === 3) return ["Overcast", "☁️"];
  if ([45, 48].includes(code)) return ["Foggy", "🌫️"];
  if ([51, 53, 55, 56, 57].includes(code)) {
    return ["Drizzle", "🌦️"];
  }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return ["Rainy", "🌧️"];
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return ["Snowy", "❄️"];
  }
  if ([95, 96, 99].includes(code)) {
    return ["Thunderstorm", "⛈️"];
  }
  return ["Unknown weather", "🌡️"];
}

// Show or hide loading
function setLoading(isLoading) {
  loading.classList.toggle("hidden", !isLoading);
  searchButton.disabled = isLoading;
  searchButton.textContent = isLoading ? "Searching..." : "Search";
}

// Save a city and keep only the last 3
function saveSearch(city) {
  recentSearches = [
    city,
    ...recentSearches.filter(
      item => item.toLowerCase() !== city.toLowerCase()
    )
  ].slice(0, 3);

  localStorage.setItem(
    "weatherSearches",
    JSON.stringify(recentSearches)
  );

  displayHistory();
}

// Display recent searches as buttons
function displayHistory() {
  historyList.replaceChildren();

  recentSearches.forEach(city => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = city;

    button.addEventListener("click", () => {
      cityInput.value = city;
      getWeather(city);
    });

    historyList.appendChild(button);
  });
}

// Fetch weather data
async function getWeather(city) {
  const searchCity = city.trim();

  if (!searchCity) {
    errorMessage.textContent = "Please enter a city name.";
    errorMessage.classList.remove("hidden");
    return;
  }

  setLoading(true);
  errorMessage.classList.add("hidden");
  weatherCard.classList.add("hidden");

  try {
    // First, find the city's location
    const geoURL =
      "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(searchCity) +
      "&count=1&language=en&format=json";

    const geoResponse = await fetch(geoURL);

    if (!geoResponse.ok) {
      throw new Error("Could not search for this city.");
    }

    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("City not found. Please try another name.");
    }

    const place = geoData.results[0];

    // Now get the weather using the city's coordinates
    const weatherURL =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}` +
      `&longitude=${place.longitude}` +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
      "&timezone=auto";

    const weatherResponse = await fetch(weatherURL);

    if (!weatherResponse.ok) {
      throw new Error("Unable to get weather information.");
    }

    const weatherData = await weatherResponse.json();
    const current = weatherData.current;

    if (!current) {
      throw new Error("Weather information is not available.");
    }

    // Get weather description and icon
    const [description, icon] = getWeatherInfo(current.weather_code);

    // Display information
    document.getElementById("cityName").textContent = place.name;
    document.getElementById("countryName").textContent =
      place.country || "Country not available";
    document.getElementById("weatherIcon").textContent = icon;
    document.getElementById("temperature").textContent =
      Math.round(current.temperature_2m);
    document.getElementById("weatherDescription").textContent =
      description;
    document.getElementById("feelsLike").textContent =
      Math.round(current.apparent_temperature) + "°C";
    document.getElementById("humidity").textContent =
      current.relative_humidity_2m + "%";
    document.getElementById("windSpeed").textContent =
      current.wind_speed_10m + " km/h";

    // Restart the card animation
    weatherCard.classList.remove("hidden");
    weatherCard.style.animation = "none";
    void weatherCard.offsetWidth;
    weatherCard.style.animation = "appear 0.5s ease";

    saveSearch(place.name);

  } catch (error) {
    errorMessage.textContent =
      error.message || "Something went wrong. Please try again.";
    errorMessage.classList.remove("hidden");

  } finally {
    setLoading(false);
  }
}

// Search form
searchForm.addEventListener("submit", event => {
  event.preventDefault();
  getWeather(cityInput.value);
});

// Show saved searches when the page opens
displayHistory();
