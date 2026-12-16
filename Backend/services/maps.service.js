const axios = require('axios');
const captainModel = require('../models/captain.model');

const NOMINATIM_HEADERS = {
    'User-Agent': 'UberVideoApp/1.0 (https://localhost)'
};

function hasValidGoogleKey() {
    const key = process.env.GOOGLE_MAPS_API;
    return Boolean(
        key &&
        key.trim() !== '' &&
        key !== 'YOUR_GOOGLE_MAPS_API_KEY' &&
        key !== 'your_google_maps_key'
    );
}

function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function geocodeWithNominatim(address) {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;
    const response = await axios.get(url, { headers: NOMINATIM_HEADERS, timeout: 8000 });
    if (Array.isArray(response.data) && response.data.length > 0) {
        return {
            ltd: parseFloat(response.data[0].lat),
            lng: parseFloat(response.data[0].lon)
        };
    }
    throw new Error('Unable to fetch coordinates');
}

module.exports.getAddressCoordinate = async (address) => {
    if (hasValidGoogleKey()) {
        try {
            const apiKey = process.env.GOOGLE_MAPS_API;
            const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
            const response = await axios.get(url, { timeout: 8000 });
            if (response.data.status === 'OK' && response.data.results.length > 0) {
                const location = response.data.results[0].geometry.location;
                return {
                    ltd: location.lat,
                    lng: location.lng
                };
            }
            console.warn('Google Geocoding failed, falling back to OpenStreetMap:', response.data.status, response.data.error_message || '');
        } catch (error) {
            console.warn('Google Geocoding error, falling back to OpenStreetMap:', error.message);
        }
    }

    return geocodeWithNominatim(address);
};

module.exports.getDistanceTime = async (origin, destination) => {
    if (!origin || !destination) {
        throw new Error('Origin and destination are required');
    }

    if (hasValidGoogleKey()) {
        try {
            const apiKey = process.env.GOOGLE_MAPS_API;
            const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origin)}&destinations=${encodeURIComponent(destination)}&key=${apiKey}`;
            const response = await axios.get(url, { timeout: 8000 });
            if (response.data.status === 'OK') {
                const element = response.data.rows[0].elements[0];
                if (element.status === 'ZERO_RESULTS') {
                    throw new Error('No routes found');
                }
                if (element.status === 'OK') {
                    return element;
                }
            }
            console.warn('Google Distance Matrix failed, falling back to OSRM/Nominatim:', response.data.status, response.data.error_message || '');
        } catch (err) {
            if (err.message === 'No routes found') {
                throw err;
            }
            console.warn('Google Distance Matrix error, falling back to OSRM/Nominatim:', err.message);
        }
    }

    const [originCoords, destCoords] = await Promise.all([
        geocodeWithNominatim(origin),
        geocodeWithNominatim(destination)
    ]);

    try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originCoords.lng},${originCoords.ltd};${destCoords.lng},${destCoords.ltd}?overview=false`;
        const osrmRes = await axios.get(osrmUrl, { timeout: 8000 });
        if (osrmRes.data.code === 'Ok' && osrmRes.data.routes && osrmRes.data.routes.length > 0) {
            const route = osrmRes.data.routes[0];
            const distanceMeters = Math.round(route.distance);
            const durationSeconds = Math.max(60, Math.round(route.duration));
            return {
                distance: {
                    text: `${(distanceMeters / 1000).toFixed(1)} km`,
                    value: distanceMeters
                },
                duration: {
                    text: `${Math.round(durationSeconds / 60)} mins`,
                    value: durationSeconds
                },
                status: 'OK'
            };
        }
    } catch (osrmErr) {
        console.warn('OSRM routing error, falling back to Haversine estimate:', osrmErr.message);
    }

    const straightMeters = haversineDistanceMeters(
        originCoords.ltd,
        originCoords.lng,
        destCoords.ltd,
        destCoords.lng
    );
    const roadMeters = Math.max(500, Math.round(straightMeters * 1.3));
    const durationSeconds = Math.max(60, Math.round((roadMeters / 1000 / 30) * 3600));

    return {
        distance: {
            text: `${(roadMeters / 1000).toFixed(1)} km`,
            value: roadMeters
        },
        duration: {
            text: `${Math.round(durationSeconds / 60)} mins`,
            value: durationSeconds
        },
        status: 'OK'
    };
};

module.exports.getAutoCompleteSuggestions = async (input) => {
    if (!input) {
        throw new Error('query is required');
    }

    if (hasValidGoogleKey()) {
        try {
            const apiKey = process.env.GOOGLE_MAPS_API;
            const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}`;
            const response = await axios.get(url, { timeout: 8000 });
            if (response.data.status === 'OK') {
                return response.data.predictions
                    .map(prediction => prediction.description)
                    .filter(Boolean);
            }
            console.warn('Google Places Autocomplete failed, falling back to OpenStreetMap:', response.data.status, response.data.error_message || '');
        } catch (err) {
            console.warn('Google Places Autocomplete error, falling back to OpenStreetMap:', err.message);
        }
    }

    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(input)}&format=json&limit=5`;
    const response = await axios.get(url, { headers: NOMINATIM_HEADERS, timeout: 8000 });
    if (Array.isArray(response.data)) {
        return response.data.map(item => item.display_name).filter(Boolean);
    }
    throw new Error('Unable to fetch suggestions');
};

module.exports.getCaptainsInTheRadius = async (ltd, lng, radius) => {
    const toRad = (deg) => deg * Math.PI / 180;

    const captains = await captainModel.find({
        'location.ltd': { $exists: true, $ne: null },
        'location.lng': { $exists: true, $ne: null }
    });

    return captains.filter(captain => {
        const dLat = toRad(captain.location.ltd - ltd);
        const dLng = toRad(captain.location.lng - lng);
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(ltd)) * Math.cos(toRad(captain.location.ltd)) * Math.sin(dLng / 2) ** 2;
        const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return distanceKm <= radius;
    });
};
