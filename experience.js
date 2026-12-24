"use strict";
const audio = document.getElementById("audio");
const playButton = document.getElementById("playButton");
const playIcon = document.getElementById("playIcon");
const pauseIcon = document.getElementById("pauseIcon");
const form = document.getElementById("securityCheck");
const error = document.getElementById("error");
const soundToggle = document.getElementById("soundToggle");
const views = {
  home: document.getElementById("homeView"),
  wellDone: document.getElementById("wellDoneView"),
  pack: document.getElementById("packView"),
  festival: document.getElementById("festivalView")
};
const paths = { home: "/", wellDone: "/packyourbags/", pack: "/packyourbags/", festival: "/sandinmyboots/" };
let currentView = "home";
let redirectTimer = null;
let secondsPlayed = 0;
let lastTime = null;
let lastMessage = "";
let sandHintShown = false;
let incorrectAfterSand = 0;
let homeTransitionStarted = false;
const retryMessages = [
  "Not quite. Take another guess.",
  "Nope! Try again.",
  "Don't give up! You know the answer."
];

function viewFromPath() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/packyourbags") return "pack";
  if (path === "/sandinmyboots") return "festival";
  return "home";
}

function showView(view) {
  clearTimeout(redirectTimer);
  currentView = view;
  for (const [name, element] of Object.entries(views)) element.hidden = name !== view;
  document.body.dataset.view = view;
  soundToggle.hidden = view === "home";
  window.scrollTo(0, 0);
  if (view === "wellDone") {
    // 5-second fade in, 3 seconds visible, then 5-second fade out.
    views.wellDone.style.animation = "none";
    void views.wellDone.offsetWidth;
    views.wellDone.style.animation = "";
    redirectTimer = setTimeout(() => showView("pack"), 13000);
  }
  if (view === "pack") {
    // Restart the suspense animation when this screen appears.
    views.pack.style.animation = "none";
    void views.pack.offsetWidth;
    views.pack.style.animation = "";
    redirectTimer = setTimeout(() => navigate("festival", true), 10000);
  }
}

function navigate(view, replace = false) {
  history[replace ? "replaceState" : "pushState"]({ view }, "", paths[view]);
  showView(view);
}

window.addEventListener("popstate", () => showView(viewFromPath()));

function updateSoundControls() {
  const playing = !audio.paused && !audio.ended;
  playIcon.toggleAttribute("hidden", playing);
  pauseIcon.toggleAttribute("hidden", !playing);
  playButton.setAttribute("aria-label", playing ? "Pause audio" : "Play audio");
  soundToggle.textContent = playing ? "Pause music" : "Play music";
}

async function toggleAudio() {
  if (audio.paused) {
    try { await audio.play(); }
    catch { alert("Unable to play audio. Please try again."); }
  } else {
    audio.pause();
  }
}
playButton.addEventListener("click", toggleAudio);
soundToggle.addEventListener("click", toggleAudio);
audio.addEventListener("playing", () => {
  lastTime = audio.currentTime;
  updateSoundControls();
});
audio.addEventListener("pause", () => { lastTime = null; updateSoundControls(); });
audio.addEventListener("ended", () => { lastTime = null; updateSoundControls(); });
audio.addEventListener("seeking", () => { lastTime = null; });
audio.addEventListener("seeked", () => { lastTime = audio.paused ? null : audio.currentTime; });
audio.addEventListener("timeupdate", () => {
  const now = audio.currentTime;
  if (!audio.paused && !audio.seeking && lastTime !== null) {
    secondsPlayed += Math.max(0, now - lastTime);
  }
  lastTime = audio.paused || audio.seeking ? null : now;
  if (secondsPlayed >= 40) form.hidden = false;
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const answer = document.getElementById("answer").value
    .trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  if (answer === "sand in my boots") {
    if (homeTransitionStarted) return;
    homeTransitionStarted = true;
    error.hidden = true;
    document.getElementById("answer").disabled = true;
    document.getElementById("continueButton").disabled = true;
    views.home.classList.add("leaving");
    redirectTimer = setTimeout(() => navigate("wellDone"), 3000);
  } else if (/\bsand\b/.test(answer) && /\bboots\b/.test(answer)) {
    sandHintShown = true;
    incorrectAfterSand = 0;
    error.textContent = "Sand in whose boots?";
    error.hidden = false;
  } else if (answer === "sand") {
    sandHintShown = true;
    incorrectAfterSand = 0;
    error.textContent = "Yes, but where?";
    error.hidden = false;
  } else if (sandHintShown) {
    incorrectAfterSand += 1;
    if (incorrectAfterSand >= 2) {
      error.textContent = "You're close. Listen to the song...";
    } else {
      const options = retryMessages.filter(message => message !== lastMessage);
      lastMessage = options[Math.floor(Math.random() * options.length)];
      error.textContent = lastMessage;
    }
    error.hidden = false;
  } else {
    const options = retryMessages.filter(message => message !== lastMessage);
    lastMessage = options[Math.floor(Math.random() * options.length)];
    error.textContent = lastMessage;
    error.hidden = false;
  }
});

showView(viewFromPath());
updateSoundControls();
