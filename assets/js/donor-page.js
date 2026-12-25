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
   NIGHTS
-------------------------------------------------- */
document.querySelectorAll(".night").forEach((night) => {
  const label = night.dataset.night;
  const form = night.querySelector(".give");
  const input = night.querySelector(".custom-input");
  let raised = Number(night.dataset.raised);

  function update() {
    const full = raised >= GOAL;
    night.querySelector(".bar").value = Math.min(raised, GOAL);
    night.querySelector(".night-meals").textContent = Math.min(MEALS_NEEDED, Math.floor(raised / PRICE_PER_MEAL));
    night.querySelector(".pill").hidden = !full;
    form.hidden = full;
  }

  // Demo only: gifts are kept in memory and reset when the page reloads.
  function give(cents, description) {
    raised += cents;
    update();
    showMessage(`Thank you. ${description} added to ${label}. Demo only, nothing charged.`);
  }

  night.querySelectorAll("[data-meals]").forEach((button) => {
    button.addEventListener("click", () => {
      const meals = Number(button.dataset.meals);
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

  update();
});
