(() => {
  "use strict";

  const API_URL = "https://www.themealdb.com/api/json/v1/1/random.php";
  const STORAGE_KEY = "random-meal-planner-data";
  const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  // DOM elements
  const generateBtn = document.getElementById("generate-btn");
  const clearBtn = document.getElementById("clear-btn");
  const mealGrid = document.getElementById("meal-grid");
  const loading = document.getElementById("loading");
  const emptyState = document.getElementById("empty-state");
  const modalOverlay = document.getElementById("modal-overlay");
  const modalContent = document.getElementById("modal-content");
  const modalClose = document.getElementById("modal-close");

  let mealPlan = [];

  // Fetch a single random meal from TheMealDB
  async function fetchRandomMeal() {
    const res = await fetch(API_URL);
    const data = await res.json();
    return data.meals[0];
  }

  // Fetch 7 random meals in parallel
  async function fetchWeeklyPlan() {
    const promises = DAYS.map(() => fetchRandomMeal());
    const meals = await Promise.all(promises);
    return meals.map((meal, i) => ({
      day: DAYS[i],
      meal,
    }));
  }

  // Save plan to localStorage
  function savePlan() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mealPlan));
    } catch {
      // Storage full or unavailable — silently ignore
    }
  }

  // Load plan from localStorage
  function loadPlan() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        mealPlan = JSON.parse(stored);
        return true;
      }
    } catch {
      // Corrupted data — ignore
    }
    return false;
  }

  // Clear saved plan
  function clearPlan() {
    mealPlan = [];
    localStorage.removeItem(STORAGE_KEY);
    renderPlan();
  }

  // Extract ingredients and measures from meal object
  function getIngredients(meal) {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
      const ingredient = meal[`strIngredient${i}`];
      const measure = meal[`strMeasure${i}`];
      if (ingredient && ingredient.trim()) {
        ingredients.push({
          ingredient: ingredient.trim(),
          measure: measure ? measure.trim() : "",
        });
      }
    }
    return ingredients;
  }

  // Render the meal plan grid
  function renderPlan() {
    mealGrid.innerHTML = "";

    if (mealPlan.length === 0) {
      emptyState.classList.remove("hidden");
      return;
    }

    emptyState.classList.add("hidden");

    mealPlan.forEach((entry, index) => {
      const card = document.createElement("div");
      card.className = "meal-card";

      card.innerHTML = `
        <div class="day-label">
          <span>${entry.day}</span>
          <button class="swap-btn" data-index="${index}" title="Swap this meal">&#x21bb; Swap</button>
        </div>
        <img
          src="${entry.meal.strMealThumb}"
          alt="${entry.meal.strMeal}"
          loading="lazy"
        />
        <div class="meal-info">
          <div class="meal-name">${entry.meal.strMeal}</div>
          <div class="meal-category">${entry.meal.strCategory || ""} ${entry.meal.strArea ? "— " + entry.meal.strArea : ""}</div>
        </div>
      `;

      // Click on card body (not swap button) to open recipe
      card.addEventListener("click", (e) => {
        if (e.target.closest(".swap-btn")) return;
        openRecipeModal(entry.meal);
      });

      // Swap button
      const swapBtn = card.querySelector(".swap-btn");
      swapBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        swapMeal(index);
      });

      mealGrid.appendChild(card);
    });
  }

  // Generate a full weekly plan
  async function generatePlan() {
    loading.classList.remove("hidden");
    emptyState.classList.add("hidden");
    mealGrid.innerHTML = "";

    try {
      mealPlan = await fetchWeeklyPlan();
      savePlan();
      renderPlan();
    } catch (err) {
      mealGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p>Something went wrong fetching meals. Please try again.</p>
        </div>
      `;
    } finally {
      loading.classList.add("hidden");
    }
  }

  // Swap a single meal at the given index
  async function swapMeal(index) {
    const card = mealGrid.children[index];
    if (card) card.style.opacity = "0.5";

    try {
      const newMeal = await fetchRandomMeal();
      mealPlan[index].meal = newMeal;
      savePlan();
      renderPlan();
    } catch {
      if (card) card.style.opacity = "1";
    }
  }

  // Open recipe detail modal
  function openRecipeModal(meal) {
    const ingredients = getIngredients(meal);

    const ingredientsHTML = ingredients
      .map(
        (item) =>
          `<li><strong>${item.measure}</strong> ${item.ingredient}</li>`
      )
      .join("");

    const videoHTML = meal.strYoutube
      ? `<a class="video-link" href="${meal.strYoutube}" target="_blank" rel="noopener">&#9654; Watch Video</a>`
      : "";

    modalContent.innerHTML = `
      <img src="${meal.strMealThumb}" alt="${meal.strMeal}" />
      <div class="recipe-header">
        <h2>${meal.strMeal}</h2>
        <div class="recipe-meta">
          <span>${meal.strCategory || ""}</span>
          <span>${meal.strArea || ""}</span>
          ${meal.strTags ? `<span>${meal.strTags}</span>` : ""}
        </div>
      </div>
      <div class="recipe-section">
        <h3>Ingredients</h3>
        <ul class="ingredients-list">
          ${ingredientsHTML}
        </ul>
      </div>
      <div class="recipe-section">
        <h3>Instructions</h3>
        <div class="instructions">${meal.strInstructions || "No instructions available."}</div>
        ${videoHTML}
      </div>
    `;

    modalOverlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  // Close modal
  function closeModal() {
    modalOverlay.classList.add("hidden");
    document.body.style.overflow = "";
  }

  // Event listeners
  generateBtn.addEventListener("click", generatePlan);
  clearBtn.addEventListener("click", clearPlan);
  modalClose.addEventListener("click", closeModal);
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  // On load — restore saved plan or show empty state
  if (loadPlan()) {
    renderPlan();
  }
})();
