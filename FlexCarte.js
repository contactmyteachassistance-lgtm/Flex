// Token Mapbox
mapboxgl.accessToken = 'pk.eyJ1IjoiZmxleC1kZXYiLCJhIjoiY21oMWY0dWg1MGE3ODJqcXo3ZmptbXpyayJ9.sJXGt5AdKospydyXfnEXog';

// Variables globales
let map;
let userMarker = null;
let userLocation = null;
let destinationMarker = null;
let routeLayer = null;
const bouakeCoords = [-5.0306, 7.6931];

// === NOUVELLES VARIABLES POUR LE SUIVI DE COURSE ===
let userTripListener = null;
let driverLocationMarker = null;
let driverToUserRoute = null;
let userToDestinationRoute = null;
let currentUserTrip = null;

// Éléments DOM
const permissionOverlay = document.getElementById('permissionOverlay');
const grantPermissionBtn = document.getElementById('grantPermission');
const denyPermissionBtn = document.getElementById('denyPermission');
const locationBtn = document.getElementById('locationBtn');

// Vérifier si la permission est déjà accordée
function checkExistingPermission() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) {
            resolve(false);
            return;
        }

        // Test rapide pour voir si on a déjà la permission
        navigator.geolocation.getCurrentPosition(
            () => {
                console.log('✅ Permission déjà accordée');
                resolve(true);
            },
            (error) => {
                if (error.code === error.PERMISSION_DENIED) {
                    console.log('❌ Permission refusée précédemment');
                    resolve(false);
                } else {
                    console.log('⚠️ Autre erreur, on demande la permission');
                    resolve(false);
                }
            },
            {
                enableHighAccuracy: false,
                timeout: 1000, // Timeout court pour le test
                maximumAge: 60000
            }
        );
    });
}

// Initialisation intelligente
async function initApp() {
    console.log('🗺️ Initialisation de l\'application carte...');
    
    if (!navigator.geolocation) {
        showLocalizationError('Votre navigateur ne supporte pas la géolocalisation');
        initMap();
        return;
    }
    
    // Vérifier si on a déjà la permission
    const hasPermission = await checkExistingPermission();
    
    if (hasPermission) {
        // Permission déjà accordée, on localise directement
        console.log('🚀 Localisation automatique...');
        getUserLocationAuto();
    } else {
        // Afficher l'overlay de permission
        console.log('🔍 Demande de permission...');
        permissionOverlay.style.display = 'flex';
    }
    
    // === AJOUT: Démarrer l'écoute des courses ===
    startUserTripListener();
}

// Localisation automatique quand permission déjà accordée
function getUserLocationAuto() {
    const options = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000 // 30 secondes max pour éviter les refresh constants
    };

    navigator.geolocation.getCurrentPosition(
        // SUCCÈS
        (position) => {
            console.log('📍 Position obtenue automatiquement');
            userLocation = [position.coords.longitude, position.coords.latitude];
            
            initMap(userLocation);
            updateDepartureLocation('Position actuelle');
            addUserMarker(userLocation, 'Votre position');
            locationBtn.classList.add('active');
            
            // Gérer la destination
            handleSelectedDestination();
        },
        // ERREUR
        (error) => {
            console.error('Erreur localisation auto:', error);
            initMap();
            updateDepartureLocation('Bouaké (Position par défaut)');
            addUserMarker(bouakeCoords, 'Bouaké');
        },
        options
    );
}

// Fonction pour le bouton "Autoriser" - UNE SEULE FOIS
function enableGeolocation() {
    console.log('👤 Utilisateur clique sur Autoriser');
    
    const options = {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
    };

    // Cacher l'overlay immédiatement pour meilleur UX
    permissionOverlay.style.display = 'none';

    // Cette demande sera mémorisée par le navigateur
    navigator.geolocation.getCurrentPosition(
        // SUCCÈS - Permission accordée POUR TOUJOURS
        (position) => {
            console.log('🎉 Permission accordée définitivement');
            userLocation = [position.coords.longitude, position.coords.latitude];
            
            initMap(userLocation);
            updateDepartureLocation('Position actuelle');
            addUserMarker(userLocation, 'Votre position');
            locationBtn.classList.add('active');
            
            showSuccess('Localisation activée !');
            handleSelectedDestination();
        },
        // ÉCHEC
        (error) => {
            console.error('Erreur après autorisation:', error);
            initMap();
            updateDepartureLocation('Bouaké (Position par défaut)');
            addUserMarker(bouakeCoords, 'Bouaké');
            
            if (error.code === error.PERMISSION_DENIED) {
                showLocalizationError('Vous avez refusé la localisation');
            } else {
                showLocalizationError('Erreur de localisation');
            }
        },
        options
    );
}

// Fonction pour le bouton "Refuser"
function disableGeolocation() {
    console.log('👤 Utilisateur refuse la localisation');
    permissionOverlay.style.display = 'none';
    initMap();
    updateDepartureLocation('Bouaké (Position par défaut)');
    addUserMarker(bouakeCoords, 'Bouaké');
    showLocalizationError('Localisation désactivée');
}

// Vérifier la permission au chargement de la page
function checkPermissionOnLoad() {
    if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' }).then((result) => {
            console.log('État de la permission:', result.state);
            
            if (result.state === 'granted') {
                // Permission déjà accordée, localiser auto
                getUserLocationAuto();
            } else if (result.state === 'prompt') {
                // Demander la permission
                permissionOverlay.style.display = 'flex';
            } else {
                // Permission refusée
                permissionOverlay.style.display = 'none';
                initMap();
            }
            
            // Écouter les changements de permission
            result.onchange = function() {
                console.log('Changement de permission:', this.state);
            };
        });
    } else {
        // Fallback pour les navigateurs qui ne supportent pas permissions API
        permissionOverlay.style.display = 'flex';
    }
}

// Initialisation de la carte
function initMap(center = bouakeCoords) {
    if (map) return; // Éviter la double initialisation
    
    console.log('🗺️ Initialisation de la carte...');
    
    map = new mapboxgl.Map({
        container: 'map',
        style: 'mapbox://styles/mapbox/streets-v11',
        center: center,
        zoom: center === bouakeCoords ? 12 : 15,
        pitch: 45,
        bearing: -17.6,
        antialias: true
    });

    map.addControl(new mapboxgl.NavigationControl());

    map.on('load', function() {
        console.log('✅ Carte chargée');
        handleSelectedDestination();
    });
}

// Gérer la destination depuis la recherche
function handleSelectedDestination() {
    const selectedDestination = localStorage.getItem('selectedDestination');
    
    if (selectedDestination) {
        const destination = JSON.parse(selectedDestination);
        console.log('📍 Destination chargée depuis localStorage:', destination.name);
        
        updateArrivalLocation(destination.name);
        addDestinationMarker(destination.coordinates, destination.name);
        
        if (userLocation) {
            calculateAndDrawRoute(userLocation, destination.coordinates);
        } else {
            calculateAndDrawRoute(bouakeCoords, destination.coordinates);
        }
        
        // NE PAS SUPPRIMER - Garder pour la commande
    } else {
        console.log('ℹ️ Aucune destination sélectionnée');
    }
}

function updateDepartureLocation(locationName) {
    const departureElement = document.querySelector('.route-point:first-child .point-name');
    if (departureElement) {
        departureElement.textContent = locationName;
    }
}

function updateArrivalLocation(locationName) {
    const arrivalElement = document.querySelector('.route-point:nth-child(2) .point-name');
    if (arrivalElement) {
        arrivalElement.textContent = locationName;
    }
}

function addUserMarker(coordinates, locationName) {
    if (userMarker) {
        userMarker.remove();
    }
    
    const el = document.createElement('div');
    el.className = 'user-marker';
    
    userMarker = new mapboxgl.Marker({
        element: el,
        anchor: 'center'
    })
    .setLngLat(coordinates)
    .addTo(map);
}

function addDestinationMarker(coordinates, name) {
    if (destinationMarker) {
        destinationMarker.remove();
    }
    
    const el = document.createElement('div');
    el.className = 'destination-marker';
    
    destinationMarker = new mapboxgl.Marker({
        element: el,
        anchor: 'center'
    })
    .setLngLat(coordinates)
    .addTo(map);
}

async function calculateAndDrawRoute(start, end) {
    try {
        console.log('🔄 Calcul de l\'itinéraire...');
        const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start[0]},${start[1]};${end[0]},${end[1]}?geometries=geojson&access_token=${mapboxgl.accessToken}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            drawRouteOnMap(route.geometry);
            updateRouteInfo(route);
            adjustMapView(start, end);
            console.log('✅ Itinéraire calculé');
        }
    } catch (error) {
        console.error('Erreur itinéraire:', error);
        drawStraightLine(start, end);
        adjustMapView(start, end);
    }
}

function drawRouteOnMap(routeGeometry) {
    if (routeLayer) {
        if (map.getSource('route')) {
            map.removeLayer('route');
            map.removeSource('route');
        }
    }
    
    map.addSource('route', {
        type: 'geojson',
        data: {
            type: 'Feature',
            properties: {},
            geometry: routeGeometry
        }
    });
    
    map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
            'line-join': 'round',
            'line-cap': 'round'
        },
        paint: {
            'line-color': '#FF6B35',
            'line-width': 6,
            'line-opacity': 0.9
        }
    });
    
    routeLayer = 'route';
}

function drawStraightLine(start, end) {
    if (map.getSource('route')) {
        map.removeLayer('route');
        map.removeSource('route');
    }
    
    map.addSource('route', {
        type: 'geojson',
        data: {
            type: 'Feature',
            properties: {},
            geometry: {
                type: 'LineString',
                coordinates: [start, end]
            }
        }
    });
    
    map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
            'line-join': 'round',
            'line-cap': 'round'
        },
        paint: {
            'line-color': '#FF6B35',
            'line-width': 6,
            'line-opacity': 0.8,
            'line-dasharray': [2, 2]
        }
    });
    
    routeLayer = 'route';
}

function adjustMapView(start, end) {
    const bounds = new mapboxgl.LngLatBounds()
        .extend(start)
        .extend(end);
    
    map.fitBounds(bounds, {
        padding: { top: 50, bottom: 150, left: 50, right: 50 },
        duration: 1500
    });
}

function updateRouteInfo(route) {
    const duration = Math.round(route.duration / 60);
    const distance = (route.distance / 1000).toFixed(1);
    
    const durationElement = document.querySelector('.duration-time');
    if (durationElement) {
        durationElement.textContent = `${duration} min`;
    }
    
    const price = calculatePrice(distance, duration);
    const priceElement = document.querySelector('.price-amount');
    if (priceElement) {
        priceElement.textContent = `${price} F`;
    }
    
    console.log(`💰 Prix calculé: ${price} F pour ${distance}km et ${duration}min`);
}

function calculatePrice(distance, duration) {
    const basePrice = 200;
    const pricePerKm = 100;
    const pricePerMinute = 10;
    
    const totalPrice = basePrice + (distance * pricePerKm) + (duration * pricePerMinute);
    return Math.round(totalPrice / 50) * 50;
}

// Fonction pour récupérer le prix actuel
function getCurrentPrice() {
    const priceElement = document.querySelector('.price-amount');
    if (priceElement && priceElement.textContent) {
        const priceText = priceElement.textContent.replace(' F', '');
        return parseInt(priceText) || 200;
    }
    return 200; // Prix par défaut
}

function centerOnUser() {
    if (userLocation) {
        map.flyTo({
            center: userLocation,
            zoom: 15,
            essential: true
        });
    } else {
        getUserLocationAuto();
    }
}

function showSuccess(message) {
    showStatus(message, 'success');
}

function showLocalizationError(message) {
    showStatus(message, 'error');
}

function showStatus(message, type) {
    let statusEl = document.getElementById('statusMessage');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'statusMessage';
        statusEl.className = 'status-message';
        document.body.appendChild(statusEl);
    }
    
    statusEl.textContent = message;
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';
    
    setTimeout(() => {
        statusEl.style.display = 'none';
    }, 4000);
}

// === NOUVELLES FONCTIONNALITÉS POUR LE SUIVI DE COURSE ===

// Démarrer l'écoute des courses pour l'utilisateur
function startUserTripListener() {
    // Vérifier si on a une course en cours depuis ChauffeursDisponibles
    const currentTrip = localStorage.getItem('currentTrip');
    
    if (currentTrip) {
        const tripData = JSON.parse(currentTrip);
        console.log('📦 Course en cours détectée:', tripData);
        
        // Démarrer l'écoute en temps réel de cette course
        listenToUserTrip(tripData.orderId);
    } else {
        console.log('ℹ️ Aucune course en cours');
    }
}

function listenToUserTrip(orderId) {
    console.log('👂 Démarrage écoute course utilisateur pour:', orderId);
    
    if (userTripListener) {
        userTripListener();
    }
    
    userTripListener = db.collection('commandes')
        .doc(orderId)
        .onSnapshot((doc) => {
            if (doc.exists) {
                const trip = doc.data();
                currentUserTrip = { ...trip, id: doc.id };
                handleUserTripUpdate(trip);
            } else {
                console.log('❌ Course non trouvée');
                clearUserTrip();
            }
        }, (error) => {
            console.error('❌ Erreur écoute course:', error);
        });
}

function handleUserTripUpdate(trip) {
    console.log('📦 Mise à jour course utilisateur:', trip.status);
    
    switch(trip.status) {
        case 'accepted':
            handleUserTripAccepted(trip);
            break;
        case 'en_route':
            handleUserEnRoute(trip);
            break;
        case 'in_progress':
            handleUserTripInProgress(trip);
            break;
        case 'completed':
            handleUserTripCompleted(trip);
            break;
    }
}

function handleUserTripAccepted(trip) {
    console.log('✅ Course acceptée par un chauffeur');
    
    // Afficher les infos du chauffeur
    showDriverInfo(trip.acceptedDriverId);
    
    // Mettre à jour le bouton
    updateUserCommandButton('CHAUFFEUR EN ROUTE', 'orange');
    
    showStatus('Chauffeur en route vers vous !', 'success');
}

function handleUserEnRoute(trip) {
    console.log('🚗 Chauffeur en route');
    
    // Afficher la position du chauffeur
    if (trip.driverLocation) {
        showDriverLocation(trip.driverLocation);
        
        // Tracer l'itinéraire du chauffeur
        if (userLocation) {
            drawDriverToUserRouteForUser(userLocation, trip.driverLocation);
        }
    }
    
    updateUserCommandButton('CHAUFFEUR EN ROUTE', 'orange');
}

function handleUserTripInProgress(trip) {
    console.log('🎯 Course en cours');
    
    // Mettre à jour le bouton
    updateUserCommandButton('EN COURS', 'orange');
    
    // Supprimer l'itinéraire du chauffeur
    removeDriverToUserRouteForUser();
    
    // Tracer l'itinéraire vers la destination
    if (trip.destination && trip.destination.coordinates) {
        drawUserToDestinationRoute(trip.destination.coordinates);
    }
    
    showStatus('Course en cours - Direction destination', 'success');
}

function handleUserTripCompleted(trip) {
    console.log('🏁 Course terminée');
    
    // Mettre à jour le bouton
    updateUserCommandButton('COURSE TERMINÉE', 'green');
    
    // Nettoyer l'affichage
    clearUserTrip();
    
    showStatus('Course terminée - Merci d\'avoir choisi FLEX !', 'success');
    
    // Rediriger après 3 secondes
    setTimeout(() => {
        window.location.href = 'Accueil.html';
    }, 3000);
}

async function showDriverInfo(driverId) {
    try {
        const driverDoc = await db.collection('Chauffeur').doc(driverId).get();
        if (driverDoc.exists) {
            const driverData = driverDoc.data();
            
            // Afficher les infos du chauffeur dans un panel
            showDriverInfoPanel(driverData);
        }
    } catch (error) {
        console.error('❌ Erreur chargement infos chauffeur:', error);
    }
}

function showDriverInfoPanel(driverData) {
    // Créer le panel d'info chauffeur
    const panel = document.createElement('div');
    panel.className = 'driver-info-panel';
    panel.innerHTML = `
        <div class="driver-header">
            <h4>Votre chauffeur</h4>
        </div>
        <div class="driver-details">
            <div class="driver-avatar">
                <i class="fas fa-user"></i>
            </div>
            <div class="driver-info">
                <div class="driver-name">${driverData.nom || driverData.prenom || 'Chauffeur FLEX'}</div>
                <div class="driver-vehicle">${driverData.vehicleType || 'Moto'} • ${driverData.matricule || 'Non renseigné'}</div>
                <div class="driver-rating">
                    <i class="fas fa-star"></i>
                    ${driverData.note || '4.8'}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(panel);
}

function showDriverLocation(driverCoords) {
    // Convertir les coordonnées si nécessaire
    const coordinates = Array.isArray(driverCoords) ? 
        [driverCoords[0], driverCoords[1]] : 
        [driverCoords.longitude || driverCoords[0], driverCoords.latitude || driverCoords[1]];
    
    // Supprimer l'ancien marqueur
    if (driverLocationMarker) {
        driverLocationMarker.remove();
    }
    
    // Créer le marqueur chauffeur (moto bleue)
    const el = document.createElement('div');
    el.className = 'driver-marker';
    
    driverLocationMarker = new mapboxgl.Marker({
        element: el,
        anchor: 'center'
    })
    .setLngLat(coordinates)
    .addTo(map);
}

function drawDriverToUserRouteForUser(userCoords, driverCoords) {
    // Nettoyer l'ancien itinéraire
    removeDriverToUserRouteForUser();
    
    // Tracer la ligne rouge entre le chauffeur et l'utilisateur
    map.addSource('driver-to-user-route-user', {
        type: 'geojson',
        data: {
            type: 'Feature',
            properties: {},
            geometry: {
                type: 'LineString',
                coordinates: [driverCoords, userCoords]
            }
        }
    });
    
    map.addLayer({
        id: 'driver-to-user-route-user',
        type: 'line',
        source: 'driver-to-user-route-user',
        layout: {
            'line-join': 'round',
            'line-cap': 'round'
        },
        paint: {
            'line-color': '#FF0000',
            'line-width': 6,
            'line-opacity': 0.8,
            'line-dasharray': [2, 2]
        }
    });
    
    driverToUserRoute = 'driver-to-user-route-user';
}

function drawUserToDestinationRoute(destinationCoords) {
    if (!userLocation) return;
    
    // Tracer l'itinéraire orange vers la destination
    map.addSource('user-to-destination-route-user', {
        type: 'geojson',
        data: {
            type: 'Feature',
            properties: {},
            geometry: {
                type: 'LineString',
                coordinates: [userLocation, destinationCoords]
            }
        }
    });
    
    map.addLayer({
        id: 'user-to-destination-route-user',
        type: 'line',
        source: 'user-to-destination-route-user',
        layout: {
            'line-join': 'round',
            'line-cap': 'round'
        },
        paint: {
            'line-color': '#FF6B35',
            'line-width': 6,
            'line-opacity': 0.9
        }
    });
    
    userToDestinationRoute = 'user-to-destination-route-user';
}

function removeDriverToUserRouteForUser() {
    if (driverToUserRoute && map.getSource(driverToUserRoute)) {
        map.removeLayer(driverToUserRoute);
        map.removeSource(driverToUserRoute);
        driverToUserRoute = null;
    }
}

function removeUserToDestinationRouteForUser() {
    if (userToDestinationRoute && map.getSource(userToDestinationRoute)) {
        map.removeLayer(userToDestinationRoute);
        map.removeSource(userToDestinationRoute);
        userToDestinationRoute = null;
    }
}

function updateUserCommandButton(text, color) {
    const btn = document.getElementById('commandBtn');
    if (!btn) return;
    
    btn.innerHTML = `<i class="fas fa-${getUserButtonIcon(text)}"></i> ${text}`;
    
    // Changer la couleur selon le statut
    if (color === 'orange') {
        btn.style.background = 'linear-gradient(135deg, #FF6B35, #FF8C42)';
    } else if (color === 'green') {
        btn.style.background = 'linear-gradient(135deg, #2E8B57, #3CB371)';
    } else {
        btn.style.background = 'linear-gradient(135deg, #FF6B35, #FF8C42)';
    }
}

function getUserButtonIcon(status) {
    switch(status) {
        case 'CHAUFFEUR EN ROUTE': return 'motorcycle';
        case 'EN COURS': return 'flag-checkered';
        case 'COURSE TERMINÉE': return 'check-circle';
        default: return 'motorcycle';
    }
}

function clearUserTrip() {
    // Supprimer les marqueurs et itinéraires
    if (driverLocationMarker) {
        driverLocationMarker.remove();
        driverLocationMarker = null;
    }
    
    removeDriverToUserRouteForUser();
    removeUserToDestinationRouteForUser();
    
    // Supprimer le panel d'info chauffeur
    const driverPanel = document.querySelector('.driver-info-panel');
    if (driverPanel) {
        driverPanel.remove();
    }
    
    // Réinitialiser le bouton
    updateUserCommandButton('COMMANDER', 'orange');
    
    // Nettoyer le localStorage
    localStorage.removeItem('currentTrip');
    localStorage.removeItem('currentOrderId');
    
    // Arrêter l'écoute
    if (userTripListener) {
        userTripListener();
        userTripListener = null;
    }
    
    currentUserTrip = null;
}

// ÉVÉNEMENTS
grantPermissionBtn.addEventListener('click', enableGeolocation);
denyPermissionBtn.addEventListener('click', disableGeolocation);
locationBtn.addEventListener('click', centerOnUser);

// ÉVÉNEMENT PRINCIPAL - BOUTON COMMANDER
document.getElementById('commandBtn').addEventListener('click', function() {
    console.log('🟡 Bouton COMMANDER cliqué');
    
    // Vérifier si une course est en cours
    if (currentUserTrip) {
        console.log('ℹ️ Course déjà en cours');
        return;
    }
    
    // Vérifier la localisation
    if (!userLocation) {
        console.log('🔴 Erreur: Pas de localisation utilisateur');
        showStatus('Localisation requise pour commander', 'error');
        return;
    }
    
    // Vérifier si une destination est sélectionnée
    const selectedDestination = localStorage.getItem('selectedDestination');
    console.log('📋 Destination dans localStorage:', selectedDestination);
    
    if (!selectedDestination) {
        console.log('🔴 Erreur: Pas de destination sélectionnée');
        showStatus('Veuillez d\'abord sélectionner une destination', 'error');
        return;
    }
    
    const destination = JSON.parse(selectedDestination);
    console.log('📍 Destination parsée:', destination);
    
    // Vérifier que la destination est valide
    if (!destination || !destination.coordinates) {
        console.log('🔴 Erreur: Destination invalide');
        showStatus('Destination invalide', 'error');
        return;
    }
    
    // Récupérer le prix actuel
    const currentPrice = getCurrentPrice();
    console.log('💰 Prix récupéré:', currentPrice);
    
    // Sauvegarder les données de course dans localStorage
    const courseData = {
        userLocation: userLocation,
        destination: destination,
        price: currentPrice,
        timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('currentCourse', JSON.stringify(courseData));
    console.log('💾 Données de course sauvegardées:', courseData);
    
    // Afficher le message de confirmation
    const successMessage = `Course vers ${destination.name} - ${currentPrice} F`;
    console.log('✅ ' + successMessage);
    showStatus(successMessage + ' - Recherche des chauffeurs...', 'success');
    
    // REDIRECTION VERS LA PAGE DES CHAUFFEURS DISPONIBLES
    console.log('🔄 Redirection vers ChauffeursDisponibles.html dans 1.5 secondes...');
    
    setTimeout(() => {
        console.log('🎯 Redirection en cours...');
        window.location.href = 'ChauffeursDisponibles.html';
    }, 1500);
});

// DÉMARRAGE DE L'APPLICATION
console.log('🚀 Démarrage de FlexCarte...');
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM chargé - Initialisation de l\'app');
    initApp();
});

// Fallback si DOMContentLoaded est déjà passé
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// Nettoyer à la fermeture
window.addEventListener('beforeunload', function() {
    if (userTripListener) {
        userTripListener();
    }
});