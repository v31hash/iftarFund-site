/* --------------------------------------------------
   SETTINGS
-------------------------------------------------- */
// All amounts are in cents.
const PRICE_PER_MEAL = 1000;
const MEALS_NEEDED = 100;
const GOAL = PRICE_PER_MEAL * MEALS_NEEDED;
const SMALLEST_GIFT = 50;
const LARGEST_GIFT = 1000000;

/* --------------------------------------------------
   RAMADAN-DATES
-------------------------------------------------- */
// Change these if the moon sighting moves the dates.
const RAMADAN_YEAR = 1448;
const RAMADAN_START = "2027-02-08";
const RAMADAN_DAYS = 29;

// The first day of Ramadan that is still open, and how many nights the list shows.
const FIRST_OPEN_DAY = 5;
const NIGHTS_IN_LIST = 3;

// Sample data: amount raised in cents for each day of Ramadan. Other nights start at 0.
const SAMPLE_RAISED = {
  5: 6200,
  6: 1800,
  8: 24000,
  12: 100000,
  13: 64000,
  19: 42000,
  20: 9000,
  26: 31000,
  27: 100000
};

/* --------------------------------------------------
   MESSAGE
-------------------------------------------------- */
const message = document.querySelector("#message");
let messageTimer;

function showMessage(text) {
  message.textContent = text;
  message.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    message.hidden = true;
  }, 3500);
}

/* --------------------------------------------------
   CUSTOM-AMOUNT
-------------------------------------------------- */
// Returns the amount in cents, or null if it is not a valid gift.
function readAmount(text) {
  const amount = text.replace(/[$,\s]/g, "");
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(amount)) {
    return null;
  }
  const cents = Math.round(Number(amount) * 100);
  return cents >= SMALLEST_GIFT && cents <= LARGEST_GIFT ? cents : null;
}

/* --------------------------------------------------
   DATES
-------------------------------------------------- */
// Returns the calendar date for a day of Ramadan.
function getDate(day) {
  const date = new Date(`${RAMADAN_START}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + day - 1);
  return date;
}

function formatDate(date, options) {
  return date.toLocaleDateString("en-US", { timeZone: "UTC", ...options });
}

/* --------------------------------------------------
   VIEWS
-------------------------------------------------- */
const calendar = document.querySelector("#calendar");
const calendarGrid = document.querySelector("#calendar-grid");
const nightList = document.querySelector("#nights");
const viewButtons = document.querySelectorAll("[data-view]");
const nights = [];
let view = "calendar";
let selectedDay = FIRST_OPEN_DAY;

// The list shows the next few nights. The calendar shows the selected night.
function updateViews() {
  calendar.hidden = view !== "calendar";
  viewButtons.forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.view === view);
  });
  nights.forEach((night) => {
    const selected = night.day === selectedDay;
    const inList = night.day < FIRST_OPEN_DAY + NIGHTS_IN_LIST;
    night.card.hidden = view === "calendar" ? !selected : !inList;
    night.button.setAttribute("aria-pressed", selected);
  });
}

viewButtons.forEach((button) => {
  button.addEventListener("click", () => {
    view = button.dataset.view;
    updateViews();
  });
});

/* --------------------------------------------------
   CALENDAR
-------------------------------------------------- */
function addCalendarDay(day) {
  const date = getDate(day);
  const open = day >= FIRST_OPEN_DAY;
  const template = document.querySelector("#day-template").content.cloneNode(true);
  let cell = template.querySelector(".day");

  // Past nights are plain text, not buttons.
  if (!open) {
    cell = document.createElement("span");
    cell.className = "day day-past";
    cell.append(template.querySelector(".day-date"), template.querySelector(".day-hijri"));
  }

  const firstOfMonth = date.getUTCDate() === 1;
  cell.querySelector(".day-date").textContent = formatDate(date, firstOfMonth ? { month: "short", day: "numeric" } : { day: "numeric" });
  cell.querySelector(".day-hijri").textContent = day;
  calendarGrid.append(cell);
  return cell;
}

/* --------------------------------------------------
   NIGHTS
-------------------------------------------------- */
function addNight(day, button) {
  const label = formatDate(getDate(day), { weekday: "short", month: "short", day: "numeric" });
  const hijri = `${day} Ramadan ${RAMADAN_YEAR}`;
  const card = document.querySelector("#night-template").content.cloneNode(true).querySelector(".night");
  const form = card.querySelector(".give");
  const input = card.querySelector(".custom-input");
  let raised = SAMPLE_RAISED[day] || 0;

  card.setAttribute("aria-label", label);
  card.querySelector(".night-title").textContent = label;
  card.querySelector(".night-hijri").textContent = hijri;
  card.querySelector(".night-bar").setAttribute("aria-label", `Funding for ${label}`);
  input.setAttribute("aria-label", `Custom amount in dollars for ${label}`);
  card.querySelector(".button-outline").setAttribute("aria-label", `Give custom amount for ${label}`);

  function update() {
    const full = raised >= GOAL;
    const meals = Math.min(MEALS_NEEDED, Math.floor(raised / PRICE_PER_MEAL));
    card.querySelector(".night-bar").value = Math.min(raised, GOAL);
    card.querySelector(".night-meals").textContent = meals;
    card.querySelector(".pill").hidden = !full;
    form.hidden = full;
    button.querySelector(".day-bar").value = Math.min(raised, GOAL);
    button.classList.toggle("day-full", full);
    button.setAttribute("aria-label", `${label}, ${hijri}, ${full ? "fully funded" : `${meals} of ${MEALS_NEEDED} meals funded`}`);
  }

  // Demo only: gifts are kept in memory and reset when the page reloads.
  function give(cents, description) {
    raised += cents;
    update();
    showMessage(`Thank you. ${description} added to ${label}. Demo only, nothing charged.`);
  }

  card.querySelectorAll("[data-meals]").forEach((mealButton) => {
    mealButton.addEventListener("click", () => {
      const meals = Number(mealButton.dataset.meals);
      give(meals * PRICE_PER_MEAL, meals === 1 ? "1 meal" : `${meals} meals`);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const cents = readAmount(input.value);
    if (cents === null) {
      showMessage("Enter an amount between $0.50 and $10,000.");
      return;
    }
    input.value = "";
    give(cents, `$${(cents / 100).toLocaleString("en-CA", { minimumFractionDigits: 2 })}`);
  });

  // On a phone the card can be below the screen, so bring it into view.
  button.addEventListener("click", () => {
    selectedDay = day;
    updateViews();
    card.scrollIntoView({ block: "nearest" });
  });

  nightList.append(card);
  nights.push({ day, card, button });
  update();
}

/* --------------------------------------------------
   START
-------------------------------------------------- */
const firstDate = getDate(1);
const lastDate = getDate(RAMADAN_DAYS);
document.querySelector("#calendar-title").textContent = `Ramadan ${RAMADAN_YEAR}`;
document.querySelector("#calendar-dates").textContent = `${formatDate(firstDate, { month: "short", day: "numeric" })} to ${formatDate(lastDate, { month: "short", day: "numeric", year: "numeric" })}`;

// Empty cells before the first day, so it lands under the right weekday.
for (let blank = 0; blank < firstDate.getUTCDay(); blank += 1) {
  calendarGrid.append(document.createElement("span"));
}

for (let day = 1; day <= RAMADAN_DAYS; day += 1) {
  const cell = addCalendarDay(day);
  if (day >= FIRST_OPEN_DAY) {
    addNight(day, cell);
  }
}

updateViews();
