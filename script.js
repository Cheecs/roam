
const destinations = [
    {
        name: "Esempio",
        country: "Immaginazione",
        continent: "Europe",
        description: "Esempio di destinazione",
        image: "default.png"
    }
];

const grid = document.getElementById("destinationGrid");
const count = document.getElementById("destinationCount");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const emptyState = document.getElementById("emptyState");
let showFavoritesOnly = false;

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

        const matchesFavorites = !showFavoritesOnly || favorites.includes(place.name);

        return matchesFilter && matchesSearch && matchesFavorites;
    });

    grid.innerHTML = "";

    count.textContent = `${String(filtered.length).padStart(2, "0")} DESTINATIONS`;

    emptyState.style.display = filtered.length === 0 ? "block" : "none";

    filtered.forEach((place, index) => {
        const isFavorite = favorites.includes(place.name);

        const canDelete = customDestinations.some(
            item => item.name === place.name
        );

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
        aria-label="Toggle favorite"
        title="Toggle favorite"
        >
        ${isFavorite ? "♥" : "♡"}
        </button>

        ${canDelete ? `
            <button
                class="delete-btn"
                data-delete="${escapeHTML(place.name)}"
                aria-label="Delete ${escapeHTML(place.name)}"
                title="Delete destination"
            >
                ×
            </button>
            ` : ""
        }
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

// Delete destinations
grid.addEventListener("click", e => {
  const deleteBtn = e.target.closest(".delete-btn");
  if (!deleteBtn) return;

  const name = deleteBtn.dataset.delete;

  if (!confirm(`Are you sure you want to delete ${name}?`)) {
    return;
  }

  customDestinations = customDestinations.filter(
    place => place.name !== name
  );

  favorites = favorites.filter(
    item => item !== name
  );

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

    let imageUrl = document.getElementById("placeImage").value.trim();

    const name = document.getElementById("placeName").value.trim();
    const country = document.getElementById("placeCountry").value.trim();
    const image = imageUrl != "" ? imageUrl : "default.png";
    const description = document.getElementById("placeDescription").value.trim();
    const continent = document.getElementById("placeContinent").value;

    if (!name || !country || !image || !description || !continent) return;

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

// All places / Favorites toggle
const listToggleButtons = document.querySelectorAll(".list-toggle-btn");

listToggleButtons.forEach(button => {
  button.addEventListener("click", () => {
    listToggleButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");

    showFavoritesOnly = button.dataset.list === "favorites";

    renderDestinations();
  });
});

// Initial render
renderDestinations();
