// Weather Dashboard Application
class WeatherDashboard {
    constructor() {
        this.apiKey = this.getApiKey();
        this.baseUrl = 'https://api.openweathermap.org/data/2.5/weather';
        this.isMetric = true; // Default to Celsius
        this.currentWeatherData = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.loadSavedCity();
        this.updateCurrentDate();
    }
    
    /**
     * Get API key from environment variables with fallback
     */
    getApiKey() {
        // In a real application, this would come from environment variables
        // For this demo, we'll check for a global variable or use a placeholder
        return '6929a6a3c06e82e4eabb9b438ff05fe5';
    }
    
    /**
     * Initialize DOM elements
     */
    initializeElements() {
        this.elements = {
            cityInput: document.getElementById('cityInput'),
            searchBtn: document.getElementById('searchBtn'),
            locationBtn: document.getElementById('locationBtn'),
            loadingState: document.getElementById('loadingState'),
            errorState: document.getElementById('errorState'),
            weatherCard: document.getElementById('weatherCard'),
            welcomeState: document.getElementById('welcomeState'),
            errorMessage: document.getElementById('errorMessage'),
            cityName: document.getElementById('cityName'),
            currentDate: document.getElementById('currentDate'),
            weatherIcon: document.getElementById('weatherIcon'),
            temperature: document.getElementById('temperature'),
            unitToggle: document.getElementById('unitToggle'),
            description: document.getElementById('description'),
            feelsLike: document.getElementById('feelsLike'),
            humidity: document.getElementById('humidity'),
            windSpeed: document.getElementById('windSpeed'),
            visibility: document.getElementById('visibility'),
            pressure: document.getElementById('pressure')
        };
    }
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Search button click
        this.elements.searchBtn.addEventListener('click', () => {
            this.handleSearch();
        });
        
        // Enter key press in input
        this.elements.cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        
        // Location button click
        this.elements.locationBtn.addEventListener('click', () => {
            this.getCurrentLocation();
        });
        
        // Unit toggle
        this.elements.unitToggle.addEventListener('click', () => {
            this.toggleTemperatureUnit();
        });
        
        // Input focus for better UX
        this.elements.cityInput.addEventListener('focus', () => {
            this.elements.cityInput.select();
        });
    }
    
    /**
     * Handle search functionality
     */
    async handleSearch() {
        const city = this.elements.cityInput.value.trim();
        
        if (!city) {
            this.showError('Please enter a city name');
            return;
        }
        
        await this.fetchWeatherByCity(city);
    }
    
    /**
     * Get current location using Geolocation API
     */
    getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by this browser');
            return;
        }
        
        this.showLoading();
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await this.fetchWeatherByCoords(latitude, longitude);
            },
            (error) => {
                let errorMessage = 'Unable to get your location';
                
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage = 'Location access denied. Please enable location services';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage = 'Location information unavailable';
                        break;
                    case error.TIMEOUT:
                        errorMessage = 'Location request timed out';
                        break;
                }
                
                this.showError(errorMessage);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000 // 5 minutes
            }
        );
    }
    
    /**
     * Fetch weather data by city name
     */
    async fetchWeatherByCity(city) {
        this.showLoading();
        
        try {
            const url = `${this.baseUrl}?q=${encodeURIComponent(city)}&appid=${this.apiKey}&units=metric`;
            const response = await fetch(url);
            
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('City not found. Please check the spelling and try again');
                } else if (response.status === 401) {
                    throw new Error('Invalid API key. Please check your configuration');
                } else if (response.status === 429) {
                    throw new Error('Too many requests. Please try again later');
                } else {
                    throw new Error(`Weather data unavailable (${response.status})`);
                }
            }
            
            const data = await response.json();
            this.currentWeatherData = data;
            this.displayWeatherData(data);
            this.saveCity(city);
            
        } catch (error) {
            console.error('Error fetching weather data:', error);
            this.showError(error.message || 'Failed to fetch weather data. Please try again');
        }
    }
    
    /**
     * Fetch weather data by coordinates
     */
    async fetchWeatherByCoords(lat, lon) {
        this.showLoading();
        
        try {
            const url = `${this.baseUrl}?lat=${lat}&lon=${lon}&appid=${this.apiKey}&units=metric`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`Weather data unavailable (${response.status})`);
            }
            
            const data = await response.json();
            this.currentWeatherData = data;
            this.displayWeatherData(data);
            this.saveCity(data.name);
            this.elements.cityInput.value = data.name;
            
        } catch (error) {
            console.error('Error fetching weather data:', error);
            this.showError(error.message || 'Failed to fetch weather data. Please try again');
        }
    }
    
    /**
     * Display weather data in the UI
     */
    displayWeatherData(data) {
        // Update city name and date
        this.elements.cityName.textContent = `${data.name}, ${data.sys.country}`;
        
        // Update weather icon
        const iconCode = data.weather[0].icon;
        this.elements.weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
        this.elements.weatherIcon.alt = data.weather[0].description;
        
        // Update temperature
        this.updateTemperatureDisplay(data.main.temp, data.main.feels_like);
        
        // Update weather description
        this.elements.description.textContent = data.weather[0].description;
        
        // Update weather details
        this.elements.humidity.textContent = `${data.main.humidity}%`;
        this.elements.windSpeed.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
        this.elements.visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
        this.elements.pressure.textContent = `${data.main.pressure} hPa`;
        
        // Update background based on weather
        this.updateBackground(data.weather[0].main.toLowerCase());
        
        // Show weather card
        this.showWeatherCard();
    }
    
    /**
     * Update temperature display based on current unit
     */
    updateTemperatureDisplay(temp, feelsLike) {
        const temperature = this.isMetric ? temp : this.celsiusToFahrenheit(temp);
        const feelsLikeTemp = this.isMetric ? feelsLike : this.celsiusToFahrenheit(feelsLike);
        
        this.elements.temperature.textContent = `${Math.round(temperature)}°`;
        this.elements.feelsLike.textContent = `Feels like ${Math.round(feelsLikeTemp)}°${this.isMetric ? 'C' : 'F'}`;
        this.elements.unitToggle.textContent = this.isMetric ? '°C' : '°F';
    }
    
    /**
     * Toggle between Celsius and Fahrenheit
     */
    toggleTemperatureUnit() {
        if (!this.currentWeatherData) return;
        
        this.isMetric = !this.isMetric;
        this.updateTemperatureDisplay(
            this.currentWeatherData.main.temp,
            this.currentWeatherData.main.feels_like
        );
        
        // Update wind speed unit
        const windSpeedMs = this.currentWeatherData.wind.speed;
        if (this.isMetric) {
            this.elements.windSpeed.textContent = `${Math.round(windSpeedMs * 3.6)} km/h`;
        } else {
            this.elements.windSpeed.textContent = `${Math.round(windSpeedMs * 2.237)} mph`;
        }
    }
    
    /**
     * Convert Celsius to Fahrenheit
     */
    celsiusToFahrenheit(celsius) {
        return (celsius * 9/5) + 32;
    }
    
    /**
     * Update background based on weather conditions
     */
    updateBackground(weatherCondition) {
        // Remove all weather classes
        const weatherClasses = ['sunny', 'cloudy', 'rainy', 'snowy', 'clear', 'thunderstorm'];
        document.body.classList.remove(...weatherClasses);
        
        // Add appropriate class based on weather
        switch (weatherCondition) {
            case 'clear':
                document.body.classList.add('clear');
                break;
            case 'clouds':
                document.body.classList.add('cloudy');
                break;
            case 'rain':
            case 'drizzle':
                document.body.classList.add('rainy');
                break;
            case 'snow':
                document.body.classList.add('snowy');
                break;
            case 'thunderstorm':
                document.body.classList.add('thunderstorm');
                break;
            case 'mist':
            case 'fog':
            case 'haze':
                document.body.classList.add('cloudy');
                break;
            default:
                document.body.classList.add('clear');
        }
    }
    
    /**
     * Show loading state
     */
    showLoading() {
        this.hideAllStates();
        this.elements.loadingState.classList.remove('hidden');
    }
    
    /**
     * Show error state
     */
    showError(message) {
        this.hideAllStates();
        this.elements.errorMessage.textContent = message;
        this.elements.errorState.classList.remove('hidden');
    }
    
    /**
     * Show weather card
     */
    showWeatherCard() {
        this.hideAllStates();
        this.elements.weatherCard.classList.remove('hidden');
    }
    
    /**
     * Show welcome state
     */
    showWelcome() {
        this.hideAllStates();
        this.elements.welcomeState.classList.remove('hidden');
    }
    
    /**
     * Hide all states
     */
    hideAllStates() {
        this.elements.loadingState.classList.add('hidden');
        this.elements.errorState.classList.add('hidden');
        this.elements.weatherCard.classList.add('hidden');
        this.elements.welcomeState.classList.add('hidden');
    }
    
    /**
     * Save city to localStorage
     */
    saveCity(city) {
        try {
            localStorage.setItem('lastSearchedCity', city);
        } catch (error) {
            console.warn('Could not save city to localStorage:', error);
        }
    }
    
    /**
     * Load saved city from localStorage
     */
    loadSavedCity() {
        try {
            const savedCity = localStorage.getItem('lastSearchedCity');
            if (savedCity) {
                this.elements.cityInput.value = savedCity;
                this.fetchWeatherByCity(savedCity);
            } else {
                this.showWelcome();
            }
        } catch (error) {
            console.warn('Could not load saved city from localStorage:', error);
            this.showWelcome();
        }
    }
    
    /**
     * Update current date display
     */
    updateCurrentDate() {
        const now = new Date();
        const options = {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        };
        
        this.elements.currentDate.textContent = now.toLocaleDateString('en-US', options);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new WeatherDashboard();
});

// Handle API key from environment if available
if (typeof process !== 'undefined' && process.env && process.env.OPENWEATHER_API_KEY) {
    window.OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
}


fetch();

