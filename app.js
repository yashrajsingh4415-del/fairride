
let rides = JSON.parse(localStorage.getItem("fairride_rides") || "[]");

// Demo route distances in kilometres.
// Replace these with verified route distances later.
const routeDistances = {
  "LPU Main Gate|Law Gate": 1.8,
  "LPU Main Gate|Uni Mall": 1.2,
  "LPU Main Gate|Phagwara Railway Station": 7,
  "Law Gate|Uni Mall": 1.5,
  "Law Gate|Phagwara Railway Station": 7.5,
  "Uni Mall|Phagwara Railway Station": 6.5
};

function getDistance(pickup, drop) {
  if (pickup === drop) return 0;

  const direct = `${pickup}|${drop}`;
  const reverse = `${drop}|${pickup}`;

  return routeDistances[direct] ?? routeDistances[reverse] ?? null;
}

function calculateFare() {
  const pickup = document.getElementById("pickup").value;
  const drop = document.getElementById("drop").value;

  const distance = getDistance(pickup, drop);
  const estimateElement = document.getElementById("estimatedFare");
  const routeElement = document.getElementById("routeInfo");

  if (distance === 0) {
    estimateElement.textContent = "Invalid Route";
    routeElement.textContent = "Choose different locations.";
    compareFare();
    return;
  }

  if (distance === null) {
    estimateElement.textContent = "Unavailable";
    routeElement.textContent = "Route estimate not available.";
    compareFare();
    return;
  }

  // Illustrative prototype formula
  const estimatedFare = Math.round(20 + distance * 12);

  estimateElement.textContent = `₹${estimatedFare}`;
  routeElement.textContent =
    `${distance} km estimated demo distance`;

  compareFare();
}

function compareFare() {
  const pickup = document.getElementById("pickup").value;
  const drop = document.getElementById("drop").value;
  const demandedFare = Number(document.getElementById("fare").value);

  const distance = getDistance(pickup, drop);
  const comparison = document.getElementById("fareComparison");

  if (!distance || !Number.isFinite(demandedFare) || demandedFare <= 0) {
    comparison.textContent = "Enter the driver's fare to compare.";
    comparison.className = "fare-comparison";
    return;
  }

  const estimatedFare = Math.round(20 + distance * 12);
  const difference = demandedFare - estimatedFare;
  const percentage = Math.round(
    (difference / estimatedFare) * 100
  );

  if (difference > estimatedFare * 0.20) {
    comparison.textContent =
      `⚠️ Driver's demand is ₹${difference} (${percentage}%) above the estimate. Discuss the fare before travelling.`;

    comparison.className = "fare-comparison warning";
  } else if (difference > 0) {
    comparison.textContent =
      `ℹ️ Driver's demand is ₹${difference} above the estimated fare.`;

    comparison.className = "fare-comparison info";
  } else {
    comparison.textContent =
      `✓ Driver's demand is within or below the estimated fare.`;

    comparison.className = "fare-comparison success";
  }
}

function showBooking() {
  document.getElementById("booking").scrollIntoView({
    behavior: "smooth"
  });
}

function bookRide() {
  const pickup = document.getElementById("pickup").value;
  const drop = document.getElementById("drop").value;
  const fare = Number(document.getElementById("fare").value);
  const distance = getDistance(pickup, drop);

  if (pickup === drop) {
    alert("Pickup and drop locations must be different!");
    return;
  }

  if (distance === null) {
    alert("Fare estimate is unavailable for this route.");
    return;
  }

  if (!Number.isFinite(fare) || fare <= 0 || fare > 5000) {
    alert("Please enter a valid driver's fare!");
    return;
  }

  const estimatedFare = Math.round(20 + distance * 12);

  const ride = {
    id: "FR-" + Date.now(),
    pickup,
    drop,
    fare,
    estimatedFare,
    distance,
    date: new Date().toLocaleString()
  };

  rides.push(ride);

  localStorage.setItem(
    "fairride_rides",
    JSON.stringify(rides)
  );

  document.getElementById("fare").value = "";

  showConfirmation(ride);

  displayRides();
  compareFare();
}

function displayRides() {
  const list = document.getElementById("rideList");

  if (!list) return;

  if (rides.length === 0) {
    list.innerHTML = "<p>No rides booked yet.</p>";
    return;
  }

  list.innerHTML = rides.map(ride => `
    <div class="ride-card">
      <b>Ride ID:</b> ${ride.id}<br>
      <b>From:</b> ${ride.pickup}<br>
      <b>To:</b> ${ride.drop}<br>
      <b>Estimated Fare:</b> ₹${ride.estimatedFare ?? "--"}<br>
      <b>Agreed Fare:</b> ₹${ride.fare}<br>
      <b>Date:</b> ${ride.date}
    </div>
  `).join("");
}

calculateFare();
displayRides();

// FAIRRIDE INTERACTIVE MAP

let fairrideMap;
let pickupMarker;
let dropMarker;
let routeLine;

const locations = {
  "LPU Main Gate": [31.2555, 75.7045],
  "Law Gate": [31.2535, 75.7020],
  "Uni Mall": [31.2565, 75.7100],
  "Phagwara Railway Station": [31.2240, 75.7670]
};

function initializeMap() {
  const mapElement = document.getElementById("fairride-map");

  if (!mapElement || typeof L === "undefined") {
    console.error("Map container or Leaflet library missing.");
    return;
  }

  fairrideMap = L.map("fairride-map").setView(
    locations["LPU Main Gate"], 14
  );

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(fairrideMap);

  updateMapRoute();

  setTimeout(() => fairrideMap.invalidateSize(), 300);
}

function updateMapRoute() {
  if (!fairrideMap) return;

  const pickup = document.getElementById("pickup").value;
  const drop = document.getElementById("drop").value;

  const start = locations[pickup];
  const end = locations[drop];

  if (!start || !end || pickup === drop) return;

  if (pickupMarker) fairrideMap.removeLayer(pickupMarker);
  if (dropMarker) fairrideMap.removeLayer(dropMarker);
  if (routeLine) fairrideMap.removeLayer(routeLine);

  pickupMarker = L.marker(start)
    .addTo(fairrideMap)
    .bindPopup("Pickup: " + pickup);

  dropMarker = L.marker(end)
    .addTo(fairrideMap)
    .bindPopup("Drop: " + drop);

  routeLine = L.polyline([start, end], {
    color: "#1764e8",
    weight: 5,
    opacity: 0.8
  }).addTo(fairrideMap);

  fairrideMap.fitBounds(routeLine.getBounds(), {
    padding: [35, 35]
  });
}

// Initialize after the page has loaded
window.addEventListener("load", initializeMap);

// Update map whenever locations change
document.getElementById("pickup").addEventListener(
  "change", updateMapRoute
);

document.getElementById("drop").addEventListener(
  "change", updateMapRoute
);

function showConfirmation(ride) {
  document.getElementById("confirmRideId").textContent = ride.id;
  document.getElementById("confirmPickup").textContent = ride.pickup;
  document.getElementById("confirmDrop").textContent = ride.drop;
  document.getElementById("confirmEstimate").textContent =
    "₹" + ride.estimatedFare;
  document.getElementById("confirmFare").textContent =
    "₹" + ride.fare;

  document.getElementById("confirmation").hidden = false;
  document.getElementById("booking").hidden = true;

  document.getElementById("confirmation").scrollIntoView({
    behavior: "smooth"
  });
}

function backToBooking() {
  document.getElementById("confirmation").hidden = true;
  document.getElementById("booking").hidden = false;

  document.getElementById("booking").scrollIntoView({
    behavior: "smooth"
  });
}
