document.addEventListener("DOMContentLoaded", () => {
  const statusRow = document.getElementById("statusRow");
  const toggleSwitch = document.getElementById("toggleSwitch");
  const statusText = document.getElementById("statusText");

  function updateUI(isEnabled) {
    toggleSwitch.checked = isEnabled;
    statusText.textContent = isEnabled ? "Active" : "Paused";
    statusText.classList.toggle("off", !isEnabled);
  }

  chrome.storage.local.get({ enabled: true }, (data) => {
    updateUI(Boolean(data.enabled));
  });

  statusRow.addEventListener("click", () => {
    const nextState = !toggleSwitch.checked;
    chrome.storage.local.set({ enabled: nextState }, () => {
      updateUI(nextState);
    });
  });
});
