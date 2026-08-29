const locationSelect = document.getElementById("location");
const form = document.getElementById("valuationForm");
const predictBtn = document.getElementById("predictBtn");
const btnLabel = document.getElementById("btnLabel");
const resultDiv = document.getElementById("result");
const stampAmount = document.getElementById("stampAmount");
const resultMeta = document.getElementById("resultMeta");
const errorMsg = document.getElementById("errorMsg");
const ticketNo = document.getElementById("ticketNo");

function randomTicketNo() {
  return "EST-" + Math.floor(100000 + Math.random() * 900000);
}
ticketNo.textContent = "No. " + randomTicketNo();

async function loadLocations() {
  try {
    const res = await fetch("/locations");
    const data = await res.json();
    locationSelect.innerHTML = data.locations
      .map(loc => `<option value="${loc}">${loc}</option>`)
      .join("");
  } catch (err) {
    locationSelect.innerHTML = `<option value="">Failed to load locations</option>`;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorMsg.hidden = true;
  resultDiv.hidden = true;

  const location = locationSelect.value;
  const bhk = parseFloat(document.getElementById("bhk").value);
  const bath = parseFloat(document.getElementById("bath").value);
  const sqft = parseFloat(document.getElementById("sqft").value);

  if (!location || !bhk || !bath || !sqft) {
    errorMsg.textContent = "Fill in every field to get an estimate.";
    errorMsg.hidden = false;
    return;
  }

  predictBtn.disabled = true;
  btnLabel.textContent = "Calculating…";

  try {
    const res = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location, bhk, bath, total_sqft: sqft }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Prediction failed");

    stampAmount.textContent = data.price_lakhs;
    resultMeta.textContent = `${location} · ${bhk} BHK · ${bath} Bath · ${sqft} sqft`;
    ticketNo.textContent = "No. " + randomTicketNo();
    resultDiv.hidden = false;
  } catch (err) {
    errorMsg.textContent = "Couldn't calculate a value. Try again.";
    errorMsg.hidden = false;
  } finally {
    predictBtn.disabled = false;
    btnLabel.textContent = "Get Valuation";
  }
});

loadLocations();