const toggleSwitch = document.getElementById("toggleSwitch");
const statusText = document.getElementById("statusText");

function updateUI(isEnabled) {
  toggleSwitch.checked = isEnabled;
  if (isEnabled) {
    statusText.textContent = "Active";
    statusText.classList.remove("off");
  } else {
    statusText.textContent = "Paused";
    statusText.classList.add("off");
  }
}

// Load saved state when popup opens (defaults to true)
chrome.storage.local.get({ enabled: true }, (data) => {
  updateUI(data.enabled);
});

// Save new state whenever user flips the switch
toggleSwitch.addEventListener("change", () => {
  const isEnabled = toggleSwitch.checked;
  chrome.storage.local.set({ enabled: isEnabled }, () => {
    updateUI(isEnabled);
  });
});
