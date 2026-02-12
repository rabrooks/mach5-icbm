// ICBM: Immediate Consumption Business Model
// "Delivering Flavor at Terminal Velocity"

// Configuration
const CONFIG = {
    // Launch site - "ICBM Kitchen HQ" (hardcoded location)
    LAUNCH_SITE: { lat: 30.2672, lng: -97.7431 }, // Downtown Austin, TX

    // Default target if geolocation fails
    DEFAULT_TARGET: { lat: 30.2849, lng: -97.7341 }, // UT Austin area

    // Mission timing
    MISSION_DURATION_MS: 30000, // 30 seconds total flight time
    WARNING_THRESHOLD_SECONDS: 10, // Show warning at T-10

    // Animation settings
    ANIMATION_INTERVAL_MS: 50 // Update every 50ms (~20 FPS)
};

// Global state
let map = null;
let payloadMarker = null;
let launchMarker = null;
let targetMarker = null;
let flightPath = null;
let pathPoints = [];
let animationInterval = null;
let missionStartTime = null;
let targetLocation = null;
let warningShown = false;
let squidGameInterval = null;
let targetPulseInterval = null;

// Order state
const order = {
    burger: 0,
    fries: 0,
    coke: 0
};

const ITEM_EMOJIS = {
    burger: '🍔',
    fries: '🍟',
    coke: '🥤'
};

// Loyalty stats (resets on refresh)
const loyaltyStats = {
    deployments: 0,
    flightTimeSeconds: 0,
    daysSinceFallout: Math.floor(Math.random() * 13) + 1 // Random 1-13
};

// DOM Elements
const elements = {
    landingScreen: null,
    mapScreen: null,
    deployBtn: null,
    countdown: null,
    countdownPhase: null,
    missionStatus: null,
    velocity: null,
    payloadContents: null,
    warningOverlay: null,
    warningText: null,
    successOverlay: null,
    reorderBtn: null,
    redLight: null,
    greenLight: null,
    launchLabel: null,
    targetLabel: null,
    confettiContainer: null,
    deliveredItems: null,
    qtyBurger: null,
    qtyFries: null,
    qtyCoke: null,
    statDeployments: null,
    statFlightTime: null,
    statFallout: null
};

// Initialize DOM element references
function initElements() {
    elements.landingScreen = document.getElementById('landing-screen');
    elements.mapScreen = document.getElementById('map-screen');
    elements.deployBtn = document.getElementById('deploy-btn');
    elements.countdown = document.getElementById('countdown');
    elements.countdownPhase = document.getElementById('countdown-phase');
    elements.missionStatus = document.getElementById('mission-status');
    elements.velocity = document.getElementById('velocity');
    elements.payloadContents = document.getElementById('payload-contents');
    elements.warningOverlay = document.getElementById('warning-overlay');
    elements.warningText = document.getElementById('warning-text');
    elements.successOverlay = document.getElementById('success-overlay');
    elements.reorderBtn = document.getElementById('reorder-btn');
    elements.redLight = document.getElementById('red-light');
    elements.greenLight = document.getElementById('green-light');
    elements.launchLabel = document.getElementById('launch-label');
    elements.targetLabel = document.getElementById('target-label');
    elements.confettiContainer = document.getElementById('confetti-container');
    elements.deliveredItems = document.getElementById('delivered-items');
    elements.qtyBurger = document.getElementById('qty-burger');
    elements.qtyFries = document.getElementById('qty-fries');
    elements.qtyCoke = document.getElementById('qty-coke');
    elements.statDeployments = document.getElementById('stat-deployments');
    elements.statFlightTime = document.getElementById('stat-flight-time');
    elements.statFallout = document.getElementById('stat-fallout');
}

// Initialize app on page load
function initApp() {
    initElements();
    setupEventListeners();
    updateLoyaltyDisplay();
    console.log('ICBM System Initialized - Ready for Deployment');
}

// Set up event listeners
function setupEventListeners() {
    elements.deployBtn.addEventListener('click', handleDeployClick);
    elements.reorderBtn.addEventListener('click', handleReorder);

    // Quantity button listeners
    document.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', handleQuantityClick);
    });
}

// Handle quantity button clicks
function handleQuantityClick(e) {
    const item = e.target.dataset.item;
    const isPlus = e.target.classList.contains('plus');

    if (isPlus) {
        order[item]++;
    } else if (order[item] > 0) {
        order[item]--;
    }

    updateQuantityDisplay();
    updateDeployButtonState();
}

// Update quantity displays
function updateQuantityDisplay() {
    elements.qtyBurger.textContent = order.burger;
    elements.qtyFries.textContent = order.fries;
    elements.qtyCoke.textContent = order.coke;
}

// Update deploy button state based on order
function updateDeployButtonState() {
    const hasItems = order.burger > 0 || order.fries > 0 || order.coke > 0;
    elements.deployBtn.disabled = !hasItems;
}

// Get order summary string
function getOrderSummary() {
    const parts = [];
    if (order.burger > 0) parts.push(`${order.burger}${ITEM_EMOJIS.burger}`);
    if (order.fries > 0) parts.push(`${order.fries}${ITEM_EMOJIS.fries}`);
    if (order.coke > 0) parts.push(`${order.coke}${ITEM_EMOJIS.coke}`);
    return parts.join(' ');
}

// Format seconds as M:SS
function formatFlightTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// Update loyalty stats display
function updateLoyaltyDisplay() {
    elements.statDeployments.textContent = loyaltyStats.deployments;
    elements.statFlightTime.textContent = formatFlightTime(loyaltyStats.flightTimeSeconds);
    elements.statFallout.textContent = loyaltyStats.daysSinceFallout;
}

// Render delivered items in success screen
function renderDeliveredItems() {
    elements.deliveredItems.innerHTML = '';

    if (order.burger > 0) {
        elements.deliveredItems.innerHTML += `
            <div class="delivered-item">
                <span class="emoji">${ITEM_EMOJIS.burger}</span>
                <span class="count">x${order.burger}</span>
            </div>`;
    }
    if (order.fries > 0) {
        elements.deliveredItems.innerHTML += `
            <div class="delivered-item">
                <span class="emoji">${ITEM_EMOJIS.fries}</span>
                <span class="count">x${order.fries}</span>
            </div>`;
    }
    if (order.coke > 0) {
        elements.deliveredItems.innerHTML += `
            <div class="delivered-item">
                <span class="emoji">${ITEM_EMOJIS.coke}</span>
                <span class="count">x${order.coke}</span>
            </div>`;
    }
}

// Handle deploy button click
function handleDeployClick() {
    elements.deployBtn.disabled = true;
    elements.deployBtn.querySelector('.btn-text').textContent = 'ACQUIRING TARGET...';

    // Request geolocation
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                targetLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                startMission();
            },
            (error) => {
                console.warn('Geolocation failed, using default target:', error.message);
                targetLocation = CONFIG.DEFAULT_TARGET;
                startMission();
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    } else {
        console.warn('Geolocation not supported, using default target');
        targetLocation = CONFIG.DEFAULT_TARGET;
        startMission();
    }
}

// Start the delivery mission
function startMission() {
    // Update payload contents in HUD
    elements.payloadContents.textContent = getOrderSummary();

    // Transition to map screen
    elements.landingScreen.classList.remove('active');
    setTimeout(() => {
        elements.mapScreen.classList.add('active');
        initializeMap();
    }, 500);
}

// Initialize Leaflet Map
function initializeMap() {
    // Calculate center point between launch and target
    const center = [
        (CONFIG.LAUNCH_SITE.lat + targetLocation.lat) / 2,
        (CONFIG.LAUNCH_SITE.lng + targetLocation.lng) / 2
    ];

    // Create map with dark tile layer
    map = L.map('map', {
        center: center,
        zoom: 13,
        zoomControl: true
    });

    // Bright map tiles (CartoDB Voyager - free, no API key)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    // Set up markers and path after tiles load
    setupMarkers();
    drawFlightPath();
    fitMapToBounds();
    setTimeout(startAnimation, 1000);
}

// Create custom icon
function createIcon(emoji, size, bgColor, borderColor) {
    return L.divIcon({
        className: 'custom-marker',
        html: `<div style="
            width: ${size}px;
            height: ${size}px;
            background: ${bgColor};
            border: 3px solid ${borderColor};
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: ${size * 0.5}px;
            box-shadow: 0 0 15px ${borderColor};
        ">${emoji}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
    });
}

// Set up map markers
function setupMarkers() {
    // Launch site marker
    launchMarker = L.marker(
        [CONFIG.LAUNCH_SITE.lat, CONFIG.LAUNCH_SITE.lng],
        { icon: createIcon('🏭', 40, '#004466', '#00aaff') }
    ).addTo(map);
    launchMarker.bindTooltip('ICBM Kitchen HQ', { permanent: false, direction: 'top' });

    // Target marker (pulsing circle)
    targetMarker = L.circleMarker(
        [targetLocation.lat, targetLocation.lng],
        {
            radius: 20,
            fillColor: '#ff4444',
            fillOpacity: 0.3,
            color: '#ff4444',
            weight: 3
        }
    ).addTo(map);
    targetMarker.bindTooltip('TARGET ZONE', { permanent: false, direction: 'top' });

    // Add pulsing effect to target
    let targetRadius = 20;
    let growing = true;
    targetPulseInterval = setInterval(() => {
        targetRadius += growing ? 0.5 : -0.5;
        if (targetRadius >= 30) growing = false;
        if (targetRadius <= 15) growing = true;
        targetMarker.setRadius(targetRadius);
    }, 50);

    // Payload marker (the "missile")
    payloadMarker = L.marker(
        [CONFIG.LAUNCH_SITE.lat, CONFIG.LAUNCH_SITE.lng],
        {
            icon: L.divIcon({
                className: 'payload-marker',
                html: `<div style="
                    width: 50px;
                    height: 50px;
                    background: radial-gradient(circle, #ff8800 0%, #ff4400 100%);
                    border: 3px solid #ffaa00;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 28px;
                    box-shadow: 0 0 20px #ff6600, 0 0 40px #ff4400;
                    animation: glow 0.5s ease-in-out infinite alternate;
                ">🍔</div>
                <style>
                    @keyframes glow {
                        from { box-shadow: 0 0 20px #ff6600, 0 0 40px #ff4400; }
                        to { box-shadow: 0 0 30px #ff8800, 0 0 60px #ff6600; }
                    }
                </style>`,
                iconSize: [50, 50],
                iconAnchor: [25, 25]
            }),
            zIndexOffset: 1000
        }
    ).addTo(map);

    // Show location labels
    elements.launchLabel.classList.add('visible');
    elements.targetLabel.classList.add('visible');
}

// Generate an arc path between two points
function generateArcPath(start, end, numPoints) {
    const points = [];
    const maxAltitude = 0.015; // Maximum "altitude" offset for the arc

    for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;
        const lat = start.lat + (end.lat - start.lat) * t;
        const lng = start.lng + (end.lng - start.lng) * t;

        // Add parabolic arc effect (simulates altitude)
        const arcOffset = Math.sin(t * Math.PI) * maxAltitude;

        // Offset perpendicular to the flight path
        const dx = end.lng - start.lng;
        const dy = end.lat - start.lat;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len > 0) {
            const perpLat = -dx / len;
            const perpLng = dy / len;
            points.push([lat + perpLat * arcOffset, lng + perpLng * arcOffset]);
        } else {
            points.push([lat, lng]);
        }
    }

    return points;
}

// Draw the flight path
function drawFlightPath() {
    // Generate arc path
    pathPoints = generateArcPath(CONFIG.LAUNCH_SITE, targetLocation, 100);

    // Main flight path
    flightPath = L.polyline(pathPoints, {
        color: '#ff6600',
        weight: 4,
        opacity: 0.8,
        dashArray: '10, 10',
        lineCap: 'round'
    }).addTo(map);

    // Add glow effect (wider line behind)
    L.polyline(pathPoints, {
        color: '#ff4400',
        weight: 8,
        opacity: 0.3
    }).addTo(map);
}

// Fit map to show both markers
function fitMapToBounds() {
    const bounds = L.latLngBounds([
        [CONFIG.LAUNCH_SITE.lat, CONFIG.LAUNCH_SITE.lng],
        [targetLocation.lat, targetLocation.lng]
    ]);
    map.fitBounds(bounds, { padding: [100, 100] });
}

// Start the payload animation
function startAnimation() {
    missionStartTime = Date.now();
    warningShown = false;

    elements.missionStatus.textContent = 'PAYLOAD IN FLIGHT';
    elements.missionStatus.style.color = '#00ff88';

    const totalPoints = pathPoints.length;

    animationInterval = setInterval(() => {
        const elapsed = Date.now() - missionStartTime;
        const progress = Math.min(elapsed / CONFIG.MISSION_DURATION_MS, 1);
        const remainingSeconds = Math.max(
            0,
            Math.ceil((CONFIG.MISSION_DURATION_MS - elapsed) / 1000)
        );

        // Update countdown display
        updateCountdown(remainingSeconds, progress);

        // Calculate current position along the path
        const pointIndex = Math.min(
            Math.floor(progress * (totalPoints - 1)),
            totalPoints - 1
        );
        const currentPoint = pathPoints[pointIndex];

        // Update payload marker position
        payloadMarker.setLatLng(currentPoint);

        // Update velocity display
        const velocity = Math.round(500 + Math.sin(progress * Math.PI) * 200);
        elements.velocity.textContent = `${velocity} MPH`;

        // Check for warning threshold
        if (remainingSeconds <= CONFIG.WARNING_THRESHOLD_SECONDS && !warningShown) {
            showWarning();
            warningShown = true;
        }

        // Check for mission complete
        if (progress >= 1) {
            completeMission();
        }
    }, CONFIG.ANIMATION_INTERVAL_MS);
}

// Update countdown display
function updateCountdown(seconds, progress) {
    elements.countdown.textContent = `T-${String(seconds).padStart(2, '0')}`;

    // Update phase indicator
    if (seconds > 20) {
        elements.countdownPhase.textContent = 'LAUNCH PHASE';
        elements.countdown.style.color = '#00ff88';
    } else if (seconds > 10) {
        elements.countdownPhase.textContent = 'CRUISE PHASE';
        elements.countdown.style.color = '#ffaa00';
    } else if (seconds > 0) {
        elements.countdownPhase.textContent = 'TERMINAL PHASE';
        elements.countdown.style.color = '#ff4444';
    } else {
        elements.countdownPhase.textContent = 'IMPACT IMMINENT';
        elements.countdown.style.color = '#ff0000';
    }
}

// Show warning overlay
function showWarning() {
    elements.warningOverlay.classList.add('active');
    elements.missionStatus.textContent = 'WARNING: IMPACT IMMINENT';
    elements.missionStatus.style.color = '#ff4444';

    // Start squid game light sequence
    startSquidGameLights();
}

// Squid Game style red/green light sequence
function startSquidGameLights() {
    let isRed = true;

    // Initial state
    elements.redLight.classList.add('active');
    elements.greenLight.classList.remove('active');

    squidGameInterval = setInterval(() => {
        isRed = !isRed;

        if (isRed) {
            elements.redLight.classList.add('active');
            elements.greenLight.classList.remove('active');
            elements.warningText.textContent = 'DEPLOYING THERMAL INTEGRITY SHIELD';
        } else {
            elements.redLight.classList.remove('active');
            elements.greenLight.classList.add('active');
            elements.warningText.textContent = 'SHIELD DEPLOYED - PROCEED WITH DELIVERY';
        }
    }, 2000);
}

// Complete the mission
function completeMission() {
    // Stop animations
    clearInterval(animationInterval);
    clearInterval(squidGameInterval);
    clearInterval(targetPulseInterval);

    // Hide warning overlay
    elements.warningOverlay.classList.remove('active');

    // Update final position
    payloadMarker.setLatLng([targetLocation.lat, targetLocation.lng]);

    // Change payload marker to delivered state
    payloadMarker.setIcon(L.divIcon({
        className: 'delivered-marker',
        html: `<div style="
            width: 60px;
            height: 60px;
            background: radial-gradient(circle, #00ff88 0%, #00aa66 100%);
            border: 4px solid #00ffaa;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 32px;
            box-shadow: 0 0 30px #00ff88;
            animation: delivered-pulse 0.5s ease-in-out infinite;
        ">✓</div>
        <style>
            @keyframes delivered-pulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.1); }
            }
        </style>`,
        iconSize: [60, 60],
        iconAnchor: [30, 30]
    }));

    // Update HUD
    elements.countdown.textContent = 'T-00';
    elements.countdownPhase.textContent = 'DELIVERY COMPLETE';
    elements.countdown.style.color = '#00ff88';
    elements.missionStatus.textContent = 'FLAVOR DELIVERED';
    elements.missionStatus.style.color = '#00ff88';
    elements.velocity.textContent = '0 MPH';

    // Show success overlay after a brief delay
    setTimeout(() => {
        showSuccess();
    }, 500);
}

// Show success overlay
function showSuccess() {
    // Update loyalty stats
    loyaltyStats.deployments++;
    loyaltyStats.flightTimeSeconds += Math.round(CONFIG.MISSION_DURATION_MS / 1000);

    // 5% chance of a "fallout incident" resetting the counter
    if (Math.random() < 0.05) {
        loyaltyStats.daysSinceFallout = 0;
    } else {
        loyaltyStats.daysSinceFallout++;
    }

    updateLoyaltyDisplay();
    renderDeliveredItems();
    elements.successOverlay.classList.add('active');
    createConfetti();
}

// Create confetti animation
function createConfetti() {
    const colors = ['#ff4444', '#00ff88', '#ffaa00', '#00aaff', '#ff66ff', '#ffff00'];
    const confettiCount = 100;

    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = `${Math.random() * 100}%`;
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDuration = `${2 + Math.random() * 3}s`;
            confetti.style.transform = `rotate(${Math.random() * 360}deg)`;

            // Random shapes
            if (Math.random() > 0.5) {
                confetti.style.borderRadius = '50%';
            }

            elements.confettiContainer.appendChild(confetti);

            // Remove after animation
            setTimeout(() => confetti.remove(), 5000);
        }, i * 30);
    }
}

// Handle reorder button
function handleReorder() {
    // Reset state
    elements.successOverlay.classList.remove('active');
    elements.mapScreen.classList.remove('active');
    elements.confettiContainer.innerHTML = '';

    // Clean up map
    if (map) {
        map.remove();
        map = null;
    }

    payloadMarker = null;
    launchMarker = null;
    targetMarker = null;
    flightPath = null;
    pathPoints = [];
    warningShown = false;

    // Reset order
    order.burger = 0;
    order.fries = 0;
    order.coke = 0;
    updateQuantityDisplay();

    // Reset button (disabled until items added)
    elements.deployBtn.disabled = true;
    elements.deployBtn.querySelector('.btn-text').textContent = 'ORDER / DEPLOY MEAL';

    // Hide location labels
    elements.launchLabel.classList.remove('visible');
    elements.targetLabel.classList.remove('visible');

    // Show landing screen
    setTimeout(() => {
        elements.landingScreen.classList.add('active');
    }, 300);
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', initApp);
