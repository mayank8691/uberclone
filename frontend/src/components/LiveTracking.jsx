import React, { useState, useEffect, useRef } from 'react'
import { LoadScript, GoogleMap, Marker } from '@react-google-maps/api'

const containerStyle = {
    width: '100%',
    height: '100%',
    isolation: 'isolate',
};

const defaultCenter = {
    lat: 28.6139,
    lng: 77.2090
};

function hasValidGoogleMapsKey() {
    const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    return Boolean(
        key &&
        key.trim() !== '' &&
        key !== 'YOUR_GOOGLE_MAPS_API_KEY' &&
        key !== 'your_google_maps_key'
    );
}

const OpenStreetMapView = ({ position }) => {
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markerRef = useRef(null);

    useEffect(() => {
        if (!mapContainerRef.current || !window.L || mapInstanceRef.current) return;

        const L = window.L;
        const map = L.map(mapContainerRef.current, {
            center: [ position.lat, position.lng ],
            zoom: 15,
            zoomControl: false,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
        }).addTo(map);

        const marker = L.circleMarker([ position.lat, position.lng ], {
            radius: 9,
            fillColor: '#000000',
            color: '#ffffff',
            weight: 3,
            opacity: 1,
            fillOpacity: 1,
        }).addTo(map);

        mapInstanceRef.current = map;
        markerRef.current = marker;

        return () => {
            map.remove();
            mapInstanceRef.current = null;
            markerRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (mapInstanceRef.current && markerRef.current) {
            markerRef.current.setLatLng([ position.lat, position.lng ]);
            mapInstanceRef.current.setView([ position.lat, position.lng ]);
        }
    }, [ position ]);

    return <div ref={mapContainerRef} style={containerStyle} />;
};

const LiveTracking = () => {
    const [ currentPosition, setCurrentPosition ] = useState(defaultCenter);
    const useGoogleMaps = hasValidGoogleMapsKey();

    useEffect(() => {
        if (!navigator.geolocation) return;

        const onSuccess = (position) => {
            const { latitude, longitude } = position.coords;
            setCurrentPosition({
                lat: latitude,
                lng: longitude
            });
        };

        const onError = (err) => {
            console.warn('Geolocation unavailable, using default center:', err.message);
        };

        navigator.geolocation.getCurrentPosition(onSuccess, onError);

        const watchId = navigator.geolocation.watchPosition(onSuccess, onError);

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    if (!useGoogleMaps) {
        return <OpenStreetMapView position={currentPosition} />;
    }

    return (
        <div style={containerStyle}>
            <LoadScript googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}>
                <GoogleMap
                    mapContainerStyle={containerStyle}
                    center={currentPosition}
                    zoom={15}
                >
                    <Marker position={currentPosition} />
                </GoogleMap>
            </LoadScript>
        </div>
    );
};

export default LiveTracking