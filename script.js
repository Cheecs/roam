import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    deleteDoc,
    doc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
    apiKey: "AIzaSyAxv2wilaSy284GNXzX9f3WAJ37BZs59DA",
    authDomain: "roam-ab66a.firebaseapp.com",
    projectId: "roam-ab66a",
    storageBucket: "roam-ab66a.firebasestorage.app",
    messagingSenderId: "859282629434",
    appId: "1:859282629434:web:f293719849f2c55494a603"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const destinationsRef = collection(db, "destinations");

// DOM ELEMENTS
const grid = document.getElementById("destinationGrid");
const count = document.getElementById("destinationCount");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const emptyState = document.getElementById("emptyState");

let showFavoritesOnly = false;

const modal = document.getElementById("modalBackdrop");
const openModalBtn = document.getElementById("openModal");
const closeModalBtn = document.getElementById("closeModal");
const form = document.getElementById("destinationForm");

// IMAGE INPUTS
const imageUrlInput = document.getElementById("placeImage");
const imageFileInput = document.getElementById("placeImageFile");
const imagePreview = document.getElementById("imagePreview");
const imagePreviewImg = document.getElementById("imagePreviewImg");
const imagePreviewRemove = document.getElementById("imagePreviewRemove");
const imageHelp = document.getElementById("imageHelp");

let selectedImageFile = null;
let previewObjectUrl = null;

let currentFilter = "All";
let searchTerm = "";

// FIRESTORE DESTINATIONS
let customDestinations = [];

// FAVORITES (LOCAL STORAGE)
let favorites = JSON.parse(
    localStorage.getItem("roam-favorites") || "[]"
);

function saveData() {
    localStorage.setItem("roam-favorites", JSON.stringify(favorites));
}

// HTML SECURITY
function escapeHTML(str) {
    return String(str ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// IMAGE HELPERS
const MAX_IMAGE_DIMENSION = 1200;
const MAX_IMAGE_DATA_LENGTH = 650 * 1024; // Leaves room for the other Firestore fields.
const MAX_SOURCE_FILE_SIZE = 10 * 1024 * 1024; // 10 MB before compression.

function clearImagePreview() {
    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }

    imagePreviewImg.removeAttribute("src");
    imagePreview.hidden = true;
}

function setImagePreview(src) {
    imagePreviewImg.src = src;
    imagePreview.hidden = false;
}

function clearSelectedFile() {
    selectedImageFile = null;
    imageFileInput.value = "";
    clearImagePreview();
    imageHelp.textContent = "JPG, PNG o WEBP. L'immagine verrà ridimensionata automaticamente.";
}

function resetImageFields() {
    imageUrlInput.value = "";
    clearSelectedFile();
}

function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => resolve({ image, objectUrl });
        image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Impossibile leggere questa immagine."));
        };

        image.src = objectUrl;
    });
}

async function convertImageToBase64(file) {
    if (!file || !file.type.startsWith("image/")) {
        throw new Error("Seleziona un file immagine valido.");
    }

    if (file.size > MAX_SOURCE_FILE_SIZE) {
        throw new Error("L'immagine originale supera i 10 MB. Scegline una più leggera.");
    }

    const { image, objectUrl } = await loadImageFromFile(file);

    try {
        let scale = Math.min(
            1,
            MAX_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight)
        );

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
            throw new Error("Il browser non riesce a elaborare questa immagine.");
        }

        // Repeatedly reduce quality, then dimensions, until the Base64 fits our limit.
        let dataUrl = "";

        for (let attempt = 0; attempt < 8; attempt++) {
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

            // JPEG has no transparency: use a dark neutral background for transparent images.
            context.fillStyle = "#101927";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);

            const quality = Math.max(0.48, 0.78 - (attempt % 4) * 0.1);
            dataUrl = canvas.toDataURL("image/jpeg", quality);

            if (dataUrl.length <= MAX_IMAGE_DATA_LENGTH) {
                return dataUrl;
            }

            if (attempt === 3) {
                scale *= 0.8;
            } else if (attempt > 3) {
                scale *= 0.75;
            }
        }

        throw new Error(
            "Questa immagine è ancora troppo grande dopo la compressione. Prova con un'altra foto."
        );
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

// FILE PICKER: show preview and give file priority over URL.
imageFileInput.addEventListener("change", () => {
    const file = imageFileInput.files?.[0];

    if (!file) {
        clearSelectedFile();
        return;
    }

    if (!file.type.startsWith("image/")) {
        alert("Seleziona un file immagine valido.");
        clearSelectedFile();
        return;
    }

    if (file.size > MAX_SOURCE_FILE_SIZE) {
        alert("Il file supera i 10 MB. Scegli un'immagine più leggera.");
        clearSelectedFile();
        return;
    }

    selectedImageFile = file;
    imageUrlInput.value = "";

    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = URL.createObjectURL(file);
    setImagePreview(previewObjectUrl);

    imageHelp.textContent = `${file.name} — verrà compressa prima del salvataggio.`;
});

// Typing a URL clears the selected local file.
imageUrlInput.addEventListener("input", () => {
    if (imageUrlInput.value.trim() !== "" && selectedImageFile) {
        clearSelectedFile();
    }
});

imagePreviewRemove.addEventListener("click", () => {
    resetImageFields();
});

// ALL DESTINATIONS
function allDestinations() {
    return [...customDestinations];
}

// REAL-TIME FIRESTORE LISTENER
onSnapshot(destinationsRef, snapshot => {
    customDestinations = snapshot.docs.map(document => ({
        id: document.id,
        ...document.data()
    }));

    customDestinations.sort(
        (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );

    renderDestinations();
}, error => {
    console.error("Firestore error:", error);
    alert("Unable to load destinations. Please try again later.");
});

// RENDER DESTINATIONS
function renderDestinations() {
    const filtered = allDestinations().filter(place => {
        const matchesFilter =
            currentFilter === "All" ||
            place.continent === currentFilter;

        const searchable = (
            (place.name || "") + " " +
            (place.country || "") + " " +
            (place.description || "") + " " +
            (place.continent || "")
        ).toLowerCase();

        const matchesSearch = searchable.includes(searchTerm.toLowerCase());

        const matchesFavorites =
            !showFavoritesOnly ||
            favorites.includes(place.name);

        return matchesFilter && matchesSearch && matchesFavorites;
    });

    grid.innerHTML = "";

    count.textContent =
        `${String(filtered.length).padStart(2, "0")} DESTINATIONS`;

    emptyState.style.display =
        filtered.length === 0 ? "block" : "none";

    filtered.forEach((place, index) => {
        const isFavorite = favorites.includes(place.name);
        const card = document.createElement("article");
        card.className = "destination-card";
        card.style.animationDelay = `${index * 80}ms`;

        card.innerHTML = `
            <div class="card-image">
                <img
                    src="${escapeHTML(place.image || "default.png")}"
                    alt="${escapeHTML(place.name)}"
                    loading="lazy"
                    onerror="this.src='https://images.unsplash.com/photo-150053085085?auto=format&fit=crop&w=900&q=85'"
                />

                <span class="card-region">
                    ${escapeHTML((place.continent || "").toUpperCase())}
                </span>

                <button
                    class="favorite-btn ${isFavorite ? "favorited" : ""}"
                    data-name="${escapeHTML(place.name)}"
                    aria-label="Toggle favorite"
                    title="Toggle favorite"
                >
                    ${isFavorite ? "♥" : "♡"}
                </button>

                <button
                    class="delete-btn"
                    data-delete="${escapeHTML(place.id)}"
                    aria-label="Delete ${escapeHTML(place.name)}"
                    title="Delete destination"
                >
                    ×
                </button>
            </div>

            <div class="card-content">
                <span class="card-country">
                    ${escapeHTML(place.country)}
                </span>

                <h3>${escapeHTML(place.name)}</h3>

                <p>${escapeHTML(place.description)}</p>

                <div class="card-footer">
                    <span>
                        ${isFavorite ? "♥ SAVED TO FAVORITES" : "ON OUR WISH LIST"}
                    </span>

                    <span class="card-number">
                        ${String(index + 1).padStart(2, "0")} /
                        ${String(filtered.length).padStart(2, "0")}
                    </span>
                </div>
            </div>
        `;

        grid.appendChild(card);
    });
}

// FILTER BUTTONS
filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        filterButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");
        currentFilter = button.dataset.filter;
        renderDestinations();
    });
});

// SEARCH
searchInput.addEventListener("input", e => {
    searchTerm = e.target.value.trim();
    renderDestinations();
});

// FAVORITES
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

// DELETE DESTINATIONS
grid.addEventListener("click", async e => {
    const deleteBtn = e.target.closest(".delete-btn");
    if (!deleteBtn) return;

    const id = deleteBtn.dataset.delete;
    const place = customDestinations.find(item => item.id === id);
    if (!place) return;

    if (!confirm(`Are you sure you want to delete ${place.name}?`)) return;

    try {
        await deleteDoc(doc(db, "destinations", id));

        favorites = favorites.filter(item => item !== place.name);
        saveData();
    } catch (error) {
        console.error("Delete error:", error);
        alert("Unable to delete destination. Please try again.");
    }
});

// MODAL
function openModal() {
    modal.classList.add("open");
    document.body.style.overflow = "hidden";

    setTimeout(() => {
        document.getElementById("placeName").focus();
    }, 200);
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

// ADD NEW DESTINATION
form.addEventListener("submit", async e => {
    e.preventDefault();

    const name = document.getElementById("placeName").value.trim();
    const country = document.getElementById("placeCountry").value.trim();
    const description = document.getElementById("placeDescription").value.trim();
    const continent = document.getElementById("placeContinent").value;
    const imageUrl = imageUrlInput.value.trim();

    if (!name || !country || !description || !continent) return;

    const exists = allDestinations().some(
        place => (place.name || "").toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        alert("This destination is already on the list!");
        return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonHTML = submitButton.innerHTML;

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Preparing image...";

        let image = "default.png";

        if (selectedImageFile) {
            image = await convertImageToBase64(selectedImageFile);
        } else if (imageUrl !== "") {
            image = imageUrl;
        }

        submitButton.textContent = "Saving destination...";

        await addDoc(destinationsRef, {
            name,
            country,
            image,
            description,
            continent,
            createdAt: Date.now()
        });

        form.reset();
        resetImageFields();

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
    } catch (error) {
        console.error("Add error:", error);
        alert(error.message || "Unable to add destination. Please try again.");
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonHTML;
    }
});

// REVEAL ANIMATIONS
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

// ALL PLACES / FAVORITES TOGGLE
const listToggleButtons = document.querySelectorAll(".list-toggle-btn");

listToggleButtons.forEach(button => {
    button.addEventListener("click", () => {
        listToggleButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        showFavoritesOnly = button.dataset.list === "favorites";
        renderDestinations();
    });
});
