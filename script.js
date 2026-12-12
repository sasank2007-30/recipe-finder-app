// TheMealDB Public API (Free, No API Key Required)
const SEARCH_API_URL = "https://www.themealdb.com/api/json/v1/1/search.php?s=";
const RANDOM_API_URL = "https://www.themealdb.com/api/json/v1/1/random.php";

// DOM Elements
const searchForm = document.getElementById("search-form");
const recipeInput = document.getElementById("recipe-input");
const randomBtn = document.getElementById("random-btn");
const recipesGrid = document.getElementById("recipes-grid");
const statusMessage = document.getElementById("status-message");
const loader = document.getElementById("loader");
const recipeModal = document.getElementById("recipe-modal");
const modalBody = document.getElementById("modal-body");
const closeModalBtn = document.getElementById("close-modal");

// Store currently fetched meals for quick modal lookup
let currentMeals = [];

const toggleLoader = (show) => {
  loader.classList.toggle("hidden", !show);
};

const showError = (message) => {
  statusMessage.textContent = message;
  statusMessage.className = "status-message error";
};

const clearStatus = () => {
  statusMessage.textContent = "";
  statusMessage.className = "status-message hidden";
};

/**
 * FETCH -> PROCESS -> RENDER
 * Fetch meals from the provided URL
 */
const fetchRecipes = async (url, emptyMessage) => {
  clearStatus();
  recipesGrid.innerHTML = "";
  toggleLoader(true);

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`API Error (Status ${response.status}). Please try again.`);
    }

    const data = await response.json();

    if (!data.meals) {
      currentMeals = [];
      showError(emptyMessage);
      return;
    }

    currentMeals = data.meals;
    renderRecipeCards(currentMeals);
  } catch (error) {
    if (error.name === "TypeError") {
      showError("Network error: Unable to reach the Recipe API.");
    } else {
      showError(error.message);
    }
  } finally {
    toggleLoader(false);
  }
};

/**
 * Render recipe cards into the grid
 */
const renderRecipeCards = (meals) => {
  recipesGrid.innerHTML = meals
    .map(
      (meal) => `
      <article class="recipe-card">
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}" loading="lazy" />
        <div class="recipe-card-body">
          <div class="recipe-tags">
            ${meal.strCategory ? `<span class="tag">${meal.strCategory}</span>` : ""}
            ${meal.strArea ? `<span class="tag">${meal.strArea}</span>` : ""}
          </div>
          <h2>${meal.strMeal}</h2>
          <button type="button" class="view-btn" data-id="${meal.idMeal}">
            View Recipe
          </button>
        </div>
      </article>
    `
    )
    .join("");
};

/**
 * Extract ingredients and measurements from API object
 */
const extractIngredients = (meal) => {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ingredient = meal[`strIngredient${i}`]?.trim();
    const measure = meal[`strMeasure${i}`]?.trim();
    if (ingredient) {
      ingredients.push(measure ? `${measure} ${ingredient}` : ingredient);
    }
  }
  return ingredients;
};

/**
 * Open modal with full recipe details
 */
const openRecipeModal = (mealId) => {
  const meal = currentMeals.find((item) => item.idMeal === mealId);
  if (!meal) return;

  const ingredientsHTML = extractIngredients(meal)
    .map((item) => `<li>${item}</li>`)
    .join("");

  const youtubeButton = meal.strYoutube
    ? `<a class="youtube-link" href="${meal.strYoutube}" target="_blank" rel="noopener noreferrer">Watch Video Tutorial</a>`
    : "";

  modalBody.innerHTML = `
    <h2 id="modal-title">${meal.strMeal}</h2>
    <p>${meal.strCategory || ""} • ${meal.strArea || ""}</p>
    <img class="modal-header-img" src="${meal.strMealThumb}" alt="${meal.strMeal}" />

    <div class="modal-section">
      <h3>Ingredients</h3>
      <ul class="ingredients-list">${ingredientsHTML}</ul>
    </div>

    <div class="modal-section">
      <h3>Instructions</h3>
      <p class="instructions-text">${meal.strInstructions}</p>
    </div>

    ${youtubeButton}
  `;

  recipeModal.classList.remove("hidden");
};

const closeRecipeModal = () => {
  recipeModal.classList.add("hidden");
};

// Event Listeners
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = recipeInput.value.trim();

  if (!query) {
    recipesGrid.innerHTML = "";
    showError("Please enter a dish or ingredient name to search.");
    return;
  }

  fetchRecipes(
    `${SEARCH_API_URL}${encodeURIComponent(query)}`,
    `No recipes found for "${query}". Try searching for "Chicken", "Pasta", or "Cake".`
  );
});

randomBtn.addEventListener("click", () => {
  recipeInput.value = "";
  fetchRecipes(RANDOM_API_URL, "Could not load a random recipe. Please try again.");
});

// Event delegation for dynamically rendered "View Recipe" buttons
recipesGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".view-btn");
  if (button) {
    openRecipeModal(button.dataset.id);
  }
});

closeModalBtn.addEventListener("click", closeRecipeModal);

recipeModal.addEventListener("click", (event) => {
  if (event.target === recipeModal) {
    closeRecipeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !recipeModal.classList.contains("hidden")) {
    closeRecipeModal();
  }
});

// Load a default set of recipes on initial page load
fetchRecipes(`${SEARCH_API_URL}chicken`, "No default recipes found.");
