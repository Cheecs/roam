
const destinations = [
  {
    name: "Kyoto",
    country: "Japan",
    continent: "Asia",
    description: "Lost between temples, lanterns and quiet streets.",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Dolomites",
    country: "Italy",
    continent: "Europe",
    description: "Mountain mornings, alpine lakes and endless trails.",
    image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "New York",
    country: "United States",
    continent: "America",
    description: "Concrete jungle, late nights and city lights.",
    image: "https://images.unsplash.com/photo-149 NYC_PLACEHOLDER?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Bali",
    country: "Indonesia",
    continent: "Asia",
    description: "Slow days, tropical skies and ocean sunsets.",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Marrakech",
    country: "Morocco",
    continent: "Africa",
    description: "A colorful maze of markets, culture and magic.",
    image: "https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Amalfi Coast",
    country: "Italy",
    continent: "Europe",
    description: "Sea views, summer evenings and Italian slow living.",
    image: "https://images.unsplash.com/photo-1533587851505-f2b9c9b8b2f3?auto=format&fit=crop&w=900&q=85"
  }
];

// Replace this example image if it doesn't load:
// https://images.unsplash.com/photo-151 NYC_PLACEHOLDER

const grid = document.getElementById("destinationGrid");
const count = document.getElementById("destinationCount");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const emptyState = document.getElementById("emptyState");

const modal = document.getElementById("modalBackdrop");
const openModalBtn = document.getElementById("openModal");
const closeModalBtn = document.getElementElementById
  ? document.getElementById("closeModal")
  : document.getElementById("closeModal");

const form = document.getElementById("destinationForm");

let currentFilter = "All";
let searchTerm = "";

// Load user-added destinations & favorites
let customDestinations = JSON.parse(
  localStorage.getItem("roam-custom") || "[]"
);

let favorites = JSON.parse(
  localStorage.getItem("roam-favorites") || "[]"
);

function saveData() {
  localStorage.setItem("roam-custom", JSON.stringify(customDestinations));
  localStorage.setItem("roam-favorites", JSON.stringify(favorites));
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function allDestinations() {
  return [...destinations, ...customDestinations];
}

function renderDestinations() {
  const filtered = allDestinations().filter(place => {
    const matchesFilter =
      currentFilter === "All" || place.continent === currentFilter;

    const searchable = (
      place.name + " " +
      place.country + " " +
      place.description + " " +
      place.continent
    ).toLowerCase();

    const matchesSearch = searchable.includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  grid.innerHTML = "";

  count.textContent = `${String(filtered.length).padStart(2, "0")} DESTINATIONS`;

  emptyState.style.display = filtered.length === 0 ? "block" : "none";

  filtered.forEach((place, index) => {
    const isFavorite = favorites.includes(place.name);

    const card = document.createElement("article");
    card.className = "destination-card";
    card.style.animationDelay = `${index * 80}ms`;

    card.innerHTML = `
      <div class="card-image">
        <img
          src="${escapeHTML(place.image)}"
          alt="${escapeHTML(place.name)}"
          loading="lazy"
          onerror="this.src='https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85'"
        />

        <span class="card-region">
          ${escapeHTML(place.continent.toUpperCase())}
        </span>

        <button
          class="favorite-btn ${isFavorite ? "favorited" : ""}"
          data-name="${escapeHTML(place.name)}"
          aria-label="Add ${escapeHTML(place.name)} to favorites"
          title="Toggle favorite"
        >
          ${isFavorite ? "♥" : "♡"}
        </button>
      </div>

      <div class="card-content">
        <span class="card-country">${escapeHTML(place.country)}</span>
        <h3>${escapeHTML(place.name)}</h3>
        <p>${escapeHTML(place.description)}</p>

        <div class="card-footer">
          <span>${isFavorite ? "♥ SAVED TO FAVORITES" : "ON OUR WISH LIST"}</span>
          <span class="card-number">${String(index + 1).padStart(2, "0")} / ${String(filtered.length).padStart(2, "0")}</span>
        </div>
      </div>
    `;

    grid.appendChild(card);
  });
}

// Filter buttons
filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");

    currentFilter = button.dataset.filter;
    renderDestinations();
  });
});

// Search
searchInput.addEventListener("input", e => {
  searchTerm = e.target.value.trim();
  renderDestinations();
});

// Favorites
grid.addEventListener("click", e => {
  const favoriteBtn = e.target.closest(".favorite-btn");
  if (!favoriteBtn) return;

  const name = favoriteBtn.dataset.name;

  if (favorites.includes(name)) {
    favorites = favorites.filter(item => item !== name);
  } else {
    favorites.push(name);
  }

  saveData();
  renderDestinations();
});

// Modal
function openModal() {
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
  setTimeout(() => document.getElementById("placeName").focus(), 200);
}

function closeModal() {
  modal.classList.remove("open");
  document.body.style.overflow = "";
}

openModalBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);

modal.addEventListener("click", e => {
  if (e.target === modal) closeModal();
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeModal();
});

// Add a new destination
form.addEventListener("submit", e => {
  e.preventDefault();

  const name = document.getElementById("placeName").value.trim();
  const country = document.getElementById("placeCountry").value.trim();
  const image = document.getElementById("placeImage").value.trim();
  const description = document.getElementById("placeDescription").value.trim();
  const continent = document.getElementById("placeContinent").value;

  if (!name || !country || !image || !description || !continent) return;

  try {
    const parsedUrl = new URL(image);
    if (!["https:", "http:"].includes(parsedUrl.protocol)) {
      alert("Please enter a valid image URL.");
      return;
    }
  } catch {
    alert("Please enter a valid image URL.");
    return;
  }

  const exists = allDestinations().some(
    place => place.name.toLowerCase() === name.toLowerCase()
  );

  if (exists) {
    alert("This destination is already on the list!");
    return;
  }

  customDestinations.unshift({
    name,
    country,
    image,
    description,
    continent
  });

  saveData();
  form.reset();
  currentFilter = "All";
  searchTerm = "";
  searchInput.value = "";

  filterButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.filter === "All");
  });

  renderDestinations();
  closeModal();

  document.getElementById("destinations").scrollIntoView({
    behavior: "smooth"
  });
});

// Reveal animations on scroll
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, {
  threshold: 0.12
});

document.querySelectorAll(".reveal").forEach(element => {
  observer.observe(element);
});

// Initial render
renderDestinations();
