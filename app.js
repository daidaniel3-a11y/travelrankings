const STORAGE_KEY = "travelrankings-state-v1";

const FACTORS = [
  {
    id: "food",
    label: "Food",
    description: "How memorable was the eating and drinking scene?",
    profileWeight: 1,
  },
  {
    id: "nightlife",
    label: "Nightlife",
    description: "Which place owned the late-night energy?",
    profileWeight: 1,
  },
  {
    id: "culture",
    label: "Culture",
    description: "Museums, neighborhoods, local character, and depth.",
    profileWeight: 1,
  },
  {
    id: "scenery",
    label: "Scenery",
    description: "Natural beauty, views, and sense of place.",
    profileWeight: 1,
  },
  {
    id: "value",
    label: "Value",
    description: "How much experience did you get for the spend?",
    profileWeight: 0.9,
  },
  {
    id: "relaxation",
    label: "Relaxation",
    description: "Ease, pace, comfort, and reset potential.",
    profileWeight: 0.95,
  },
];

const ARCHETYPES = [
  {
    name: "City Pulse Traveler",
    focus: ["nightlife", "food", "culture"],
    description: "You chase energy, flavor, and neighborhoods that stay interesting after dark.",
  },
  {
    name: "Culture Cartographer",
    focus: ["culture", "food", "value"],
    description: "You reward texture, history, and destinations with a strong local identity.",
  },
  {
    name: "Scenery Seeker",
    focus: ["scenery", "relaxation", "food"],
    description: "You are at your best when the setting itself feels transportive.",
  },
  {
    name: "Balanced Optimizer",
    focus: ["value", "food", "relaxation"],
    description: "You want memorable trips without waste, friction, or empty hype.",
  },
];

const DEMO_DESTINATIONS = [
  {
    id: crypto.randomUUID(),
    name: "Tokyo",
    region: "Japan",
    year: "2024",
    notes: "Tiny bars, sushi counters, neighborhood depth, and relentless momentum.",
  },
  {
    id: crypto.randomUUID(),
    name: "Barcelona",
    region: "Spain",
    year: "2023",
    notes: "Beach mornings, vermouth afternoons, and long social nights.",
  },
  {
    id: crypto.randomUUID(),
    name: "Mexico City",
    region: "Mexico",
    year: "2025",
    notes: "Street food, design hotels, museums, and strong overall value.",
  },
  {
    id: crypto.randomUUID(),
    name: "Vancouver",
    region: "Canada",
    year: "2022",
    notes: "Sea-to-sky scenery, calm pace, and easy day access to nature.",
  },
];

const state = loadState();

const elements = {
  identityForm: document.querySelector("#identity-form"),
  destinationForm: document.querySelector("#destination-form"),
  destinationList: document.querySelector("#destination-list"),
  destinationCount: document.querySelector("#destination-count"),
  factorSelect: document.querySelector("#factor-select"),
  comparisonStage: document.querySelector("#comparison-stage"),
  comparisonTemplate: document.querySelector("#comparison-template"),
  comparisonProgress: document.querySelector("#comparison-progress"),
  weightSliders: document.querySelector("#weight-sliders"),
  profileSummary: document.querySelector("#profile-summary"),
  leaderboard: document.querySelector("#leaderboard"),
  loadDemo: document.querySelector("#load-demo"),
  resetData: document.querySelector("#reset-data"),
  profileName: document.querySelector("#profile-name"),
  homeBase: document.querySelector("#home-base"),
  travelStyle: document.querySelector("#travel-style"),
};

init();

function init() {
  renderFactorOptions();
  hydrateIdentityForm();
  bindEvents();
  render();
}

function bindEvents() {
  elements.identityForm.addEventListener("submit", (event) => {
    event.preventDefault();
    state.profile.name = elements.profileName.value.trim();
    state.profile.homeBase = elements.homeBase.value.trim();
    state.profile.travelStyle = elements.travelStyle.value.trim();
    saveState();
    renderProfile();
  });

  elements.destinationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(elements.destinationForm);
    const name = String(formData.get("name") || "").trim();

    if (!name) {
      return;
    }

    state.destinations.push(createDestination({
      name,
      region: String(formData.get("region") || "").trim(),
      year: String(formData.get("year") || "").trim(),
      notes: String(formData.get("notes") || "").trim(),
    }));

    elements.destinationForm.reset();
    saveState();
    render();
  });

  elements.factorSelect.addEventListener("change", (event) => {
    state.selectedFactor = event.target.value;
    saveState();
    renderComparison();
  });

  elements.loadDemo.addEventListener("click", () => {
    state.profile = {
      name: "Daniel",
      homeBase: "New York",
      travelStyle: "Food-first city trips with some scenery-heavy resets",
    };
    state.destinations = DEMO_DESTINATIONS.map((destination) => createDestination(destination));
    state.comparisons = [];
    state.weights = defaultWeights();
    state.selectedFactor = "food";
    saveState();
    hydrateIdentityForm();
    render();
  });

  elements.resetData.addEventListener("click", () => {
    const confirmed = window.confirm("Reset all saved destinations, comparisons, and profile data?");
    if (!confirmed) {
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
    Object.assign(state, freshState());
    hydrateIdentityForm();
    render();
  });
}

function render() {
  elements.factorSelect.value = state.selectedFactor;
  renderDestinations();
  renderComparison();
  renderWeights();
  renderProfile();
  renderLeaderboard();
}

function renderFactorOptions() {
  elements.factorSelect.innerHTML = FACTORS.map((factor) => {
    const selected = state.selectedFactor === factor.id ? "selected" : "";
    return `<option value="${factor.id}" ${selected}>${factor.label}</option>`;
  }).join("");
}

function hydrateIdentityForm() {
  elements.profileName.value = state.profile.name;
  elements.homeBase.value = state.profile.homeBase;
  elements.travelStyle.value = state.profile.travelStyle;
}

function renderDestinations() {
  const count = state.destinations.length;
  elements.destinationCount.textContent = `${count} destination${count === 1 ? "" : "s"}`;

  if (count === 0) {
    elements.destinationList.className = "destination-list empty-state";
    elements.destinationList.textContent = "Add at least two destinations to start ranking.";
    return;
  }

  elements.destinationList.className = "destination-list";
  elements.destinationList.innerHTML = state.destinations
    .map((destination) => {
      const stats = FACTORS.map((factor) => {
        const score = getFactorRating(destination.id, factor.id);
        return `<span class="stat-pill">${factor.label}: ${Math.round(score)}</span>`;
      }).join("");

      return `
        <article class="destination-card">
          <div class="destination-card-header">
            <div>
              <p class="matchup-region">${escapeHtml(destination.region || "Destination")}</p>
              <h3>${escapeHtml(destination.name)}</h3>
            </div>
            <span class="badge">${destination.year ? `Visited ${escapeHtml(destination.year)}` : "Trip logged"}</span>
          </div>
          <p>${escapeHtml(destination.notes || "No notes added yet.")}</p>
          <div class="profile-stats">${stats}</div>
          <div class="destination-actions">
            <button class="small-button" data-remove-destination="${destination.id}" type="button">Remove</button>
          </div>
        </article>
      `;
    })
    .join("");

  elements.destinationList.querySelectorAll("[data-remove-destination]").forEach((button) => {
    button.addEventListener("click", () => {
      const { removeDestination } = button.dataset;
      removeDestinationById(removeDestination);
    });
  });
}

function renderComparison() {
  const factor = FACTORS.find((entry) => entry.id === state.selectedFactor) || FACTORS[0];
  const pair = getNextComparisonPair(factor.id);
  const totalPairs = getTotalPairs();
  const completedPairs = getCompletedPairCount(factor.id);

  elements.comparisonProgress.textContent =
    totalPairs > 0 ? `${factor.label} matchups: ${completedPairs}/${totalPairs}` : "Waiting for destinations";

  if (!pair) {
    elements.comparisonStage.className = "comparison-stage empty-state";
    elements.comparisonStage.textContent =
      state.destinations.length < 2
        ? "You need at least two destinations before comparisons can start."
        : `You have ranked every current ${factor.label.toLowerCase()} matchup. Add more destinations or switch factors.`;
    return;
  }

  const [left, right] = pair;
  const fragment = elements.comparisonTemplate.content.cloneNode(true);
  const options = fragment.querySelectorAll(".matchup-option");

  populateComparisonOption(options[0], left);
  populateComparisonOption(options[1], right);

  fragment.querySelectorAll("[data-result]").forEach((button) => {
    button.addEventListener("click", () => {
      submitComparison({
        factorId: factor.id,
        leftId: left.id,
        rightId: right.id,
        result: button.dataset.result,
      });
    });
  });

  elements.comparisonStage.className = "comparison-stage";
  elements.comparisonStage.innerHTML = "";
  elements.comparisonStage.appendChild(fragment);
}

function populateComparisonOption(button, destination) {
  button.querySelector(".matchup-region").textContent = destination.region || "Destination";
  button.querySelector("h3").textContent = destination.name;
  button.querySelector(".matchup-notes").textContent = destination.notes || "No notes added yet.";
}

function renderWeights() {
  elements.weightSliders.innerHTML = FACTORS.map((factor) => {
    const value = state.weights[factor.id];
    return `
      <div class="slider-card">
        <div>
          <p class="kicker">${factor.label}</p>
          <p class="profile-copy">${factor.description}</p>
        </div>
        <label class="slider-row">
          <input type="range" min="1" max="5" step="1" value="${value}" data-weight-factor="${factor.id}" />
          <span class="weight-value">${value}x</span>
        </label>
      </div>
    `;
  }).join("");

  elements.weightSliders.querySelectorAll("[data-weight-factor]").forEach((input) => {
    input.addEventListener("input", () => {
      state.weights[input.dataset.weightFactor] = Number(input.value);
      saveState();
      renderProfile();
      renderLeaderboard();
      input.parentElement.querySelector(".weight-value").textContent = `${input.value}x`;
    });
  });
}

function renderProfile() {
  const profile = buildProfile();

  elements.profileSummary.innerHTML = `
    <article class="profile-card">
      <p class="badge">Generated from your rankings</p>
      <h3 class="profile-title">${escapeHtml(profile.title)}</h3>
      <p class="profile-copy">${escapeHtml(profile.description)}</p>
      <div class="profile-stats">
        <span class="stat-pill">Top factor: ${escapeHtml(profile.topFactor)}</span>
        <span class="stat-pill">Lead destination: ${escapeHtml(profile.leadDestination)}</span>
        <span class="stat-pill">Compared rounds: ${profile.comparisonCount}</span>
      </div>
      <p class="profile-copy">${escapeHtml(profile.supportingCopy)}</p>
    </article>
  `;
}

function renderLeaderboard() {
  if (state.destinations.length === 0) {
    elements.leaderboard.className = "leaderboard empty-state";
    elements.leaderboard.textContent = "Rank a few matchups to generate the leaderboard.";
    return;
  }

  const ranked = [...state.destinations]
    .map((destination) => ({
      destination,
      overall: getOverallScore(destination.id),
      highlights: FACTORS
        .map((factor) => ({
          label: factor.label,
          score: getWeightedFactorScore(destination.id, factor.id),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 2),
    }))
    .sort((a, b) => b.overall - a.overall);

  elements.leaderboard.className = "leaderboard";
  elements.leaderboard.innerHTML = ranked
    .map((entry, index) => `
      <article class="leaderboard-row">
        <div class="rank-number">${index + 1}</div>
        <div class="leaderboard-main">
          <p class="rank-meta">${escapeHtml(entry.destination.region || "Destination")}</p>
          <h3>${escapeHtml(entry.destination.name)}</h3>
          <p class="leaderboard-copy">${escapeHtml(entry.destination.notes || "No notes added yet.")}</p>
          <div class="profile-stats">
            ${entry.highlights.map((highlight) => `<span class="stat-pill">${escapeHtml(highlight.label)}</span>`).join("")}
          </div>
        </div>
        <div class="leaderboard-score">${entry.overall.toFixed(1)}</div>
      </article>
    `)
    .join("");
}

function buildProfile() {
  const comparisonCount = state.comparisons.length;
  const leadDestination = getTopDestination();
  const topFactor = getTopWeightedFactor();
  const archetype = getArchetype();
  const namePrefix = state.profile.name ? `${state.profile.name}'s` : "Your";
  const homeBase = state.profile.homeBase ? ` Based in ${state.profile.homeBase},` : "";
  const style = state.profile.travelStyle ? ` Your self-described style is "${state.profile.travelStyle}."` : "";

  return {
    title: comparisonCount < 3 ? `${namePrefix} traveler profile is warming up` : archetype.name,
    description:
      comparisonCount < 3
        ? "Make a few more comparisons to move from rough preferences to a sharper travel identity."
        : archetype.description,
    topFactor: topFactor.label,
    leadDestination: leadDestination ? leadDestination.name : "No ranking yet",
    comparisonCount,
    supportingCopy:
      comparisonCount < 3
        ? `${homeBase || ""}${homeBase ? " " : ""}This profile will become more reliable once each factor has a few head-to-head decisions.${style}`.trim()
        : `${homeBase || ""}${homeBase ? " " : ""}Your current rankings say ${leadDestination ? `${leadDestination.name} sets the standard` : "your favorites are still emerging"} and ${topFactor.label.toLowerCase()} is the factor you reward most heavily.${style}`.trim(),
  };
}

function getTopDestination() {
  return [...state.destinations]
    .sort((a, b) => getOverallScore(b.id) - getOverallScore(a.id))[0];
}

function getTopWeightedFactor() {
  return [...FACTORS]
    .map((factor) => ({
      ...factor,
      combinedWeight: state.weights[factor.id] * factor.profileWeight,
    }))
    .sort((a, b) => b.combinedWeight - a.combinedWeight)[0];
}

function getArchetype() {
  const topFactors = [...FACTORS]
    .map((factor) => ({
      id: factor.id,
      value: state.weights[factor.id] * factor.profileWeight,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
    .map((factor) => factor.id);

  return (
    ARCHETYPES
      .map((archetype) => ({
        ...archetype,
        score: archetype.focus.reduce((total, factorId) => total + (topFactors.includes(factorId) ? 1 : 0), 0),
      }))
      .sort((a, b) => b.score - a.score)[0] || ARCHETYPES[0]
  );
}

function submitComparison({ factorId, leftId, rightId, result }) {
  const leftRating = getFactorRating(leftId, factorId);
  const rightRating = getFactorRating(rightId, factorId);
  const expectedLeft = 1 / (1 + 10 ** ((rightRating - leftRating) / 400));
  const expectedRight = 1 / (1 + 10 ** ((leftRating - rightRating) / 400));
  const actualLeft = result === "left" ? 1 : result === "tie" ? 0.5 : 0;
  const actualRight = result === "right" ? 1 : result === "tie" ? 0.5 : 0;
  const kFactor = 24;

  setFactorRating(leftId, factorId, leftRating + kFactor * (actualLeft - expectedLeft));
  setFactorRating(rightId, factorId, rightRating + kFactor * (actualRight - expectedRight));

  state.comparisons.push({
    id: crypto.randomUUID(),
    factorId,
    leftId,
    rightId,
    result,
    createdAt: new Date().toISOString(),
  });

  saveState();
  render();
}

function getNextComparisonPair(factorId) {
  const allPairs = [];

  for (let i = 0; i < state.destinations.length; i += 1) {
    for (let j = i + 1; j < state.destinations.length; j += 1) {
      const left = state.destinations[i];
      const right = state.destinations[j];
      const alreadyCompared = state.comparisons.some((comparison) => {
        return (
          comparison.factorId === factorId &&
          ((comparison.leftId === left.id && comparison.rightId === right.id) ||
            (comparison.leftId === right.id && comparison.rightId === left.id))
        );
      });

      if (!alreadyCompared) {
        allPairs.push([left, right]);
      }
    }
  }

  return (
    allPairs.sort((a, b) => {
      const aGap = Math.abs(getFactorRating(a[0].id, factorId) - getFactorRating(a[1].id, factorId));
      const bGap = Math.abs(getFactorRating(b[0].id, factorId) - getFactorRating(b[1].id, factorId));
      return aGap - bGap;
    })[0] || null
  );
}

function getTotalPairs() {
  const count = state.destinations.length;
  return (count * (count - 1)) / 2;
}

function getCompletedPairCount(factorId) {
  return state.comparisons.filter((comparison) => comparison.factorId === factorId).length;
}

function getOverallScore(destinationId) {
  const total = FACTORS.reduce((sum, factor) => sum + getWeightedFactorScore(destinationId, factor.id), 0);
  return total / FACTORS.length;
}

function getWeightedFactorScore(destinationId, factorId) {
  return getFactorRating(destinationId, factorId) * state.weights[factorId];
}

function getFactorRating(destinationId, factorId) {
  const destination = state.destinations.find((entry) => entry.id === destinationId);
  return destination?.ratings?.[factorId] ?? 1200;
}

function setFactorRating(destinationId, factorId, nextValue) {
  const destination = state.destinations.find((entry) => entry.id === destinationId);
  if (!destination) {
    return;
  }

  destination.ratings[factorId] = nextValue;
}

function createDestination(destination) {
  return {
    id: destination.id || crypto.randomUUID(),
    name: destination.name || "",
    region: destination.region || "",
    year: destination.year || "",
    notes: destination.notes || "",
    ratings: {
      ...Object.fromEntries(FACTORS.map((factor) => [factor.id, 1200])),
      ...(destination.ratings || {}),
    },
  };
}

function removeDestinationById(destinationId) {
  state.destinations = state.destinations.filter((destination) => destination.id !== destinationId);
  state.comparisons = state.comparisons.filter(
    (comparison) => comparison.leftId !== destinationId && comparison.rightId !== destinationId,
  );
  saveState();
  render();
}

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (!stored) {
    return freshState();
  }

  try {
    const parsed = JSON.parse(stored);
    return {
      profile: {
        name: parsed.profile?.name || "",
        homeBase: parsed.profile?.homeBase || "",
        travelStyle: parsed.profile?.travelStyle || "",
      },
      destinations: Array.isArray(parsed.destinations) ? parsed.destinations.map(createDestination) : [],
      comparisons: Array.isArray(parsed.comparisons) ? parsed.comparisons : [],
      weights: {
        ...defaultWeights(),
        ...(parsed.weights || {}),
      },
      selectedFactor: FACTORS.some((factor) => factor.id === parsed.selectedFactor) ? parsed.selectedFactor : FACTORS[0].id,
    };
  } catch (error) {
    console.error("Failed to parse saved state", error);
    return freshState();
  }
}

function freshState() {
  return {
    profile: {
      name: "",
      homeBase: "",
      travelStyle: "",
    },
    destinations: [],
    comparisons: [],
    weights: defaultWeights(),
    selectedFactor: FACTORS[0].id,
  };
}

function defaultWeights() {
  return Object.fromEntries(FACTORS.map((factor) => [factor.id, 3]));
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
