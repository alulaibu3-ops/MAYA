const opening = document.querySelector("#opening");
const openingVideo = document.querySelector("#opening-video");
const openSurprise = document.querySelector("#open-surprise");
const videoFallback = document.querySelector("#video-fallback");
const videoStatus = document.querySelector("#video-status");
const videoRetry = document.querySelector("#video-retry");
const letterCard = document.querySelector("#letter-card");
const letterOpen = document.querySelector("#letter-open");
const letterCopy = document.querySelector("#letter-copy");
const menuToggle = document.querySelector("#menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const musicToggle = document.querySelector("#music-toggle");
const imageViewer = document.querySelector("#image-viewer");
const viewerImage = document.querySelector("#viewer-image");

function showVideoFallback(message, canRetry) {
  videoStatus.textContent = message;
  videoRetry.hidden = !canRetry;
  videoFallback.hidden = false;
}

let openingPlayAttempt;

function startOpeningVideo() {
  if (opening.classList.contains("is-dismissed") || !openingVideo.paused || openingVideo.error || openingPlayAttempt) return;
  openingVideo.muted = true;
  openingVideo.defaultMuted = true;
  openingVideo.volume = 0;
  openingPlayAttempt = Promise.resolve(openingVideo.play()).then(() => {
    videoFallback.hidden = true;
  }).catch(() => {
    if (!openingVideo.error) {
      showVideoFallback("Tap below if you'd like to start the background video.", true);
    }
  }).finally(() => {
    openingPlayAttempt = undefined;
  });
}

openingVideo.addEventListener("error", () => {
  showVideoFallback("The video could not load, but your surprise is still ready.", false);
});

openingVideo.addEventListener("loadeddata", startOpeningVideo);
openingVideo.addEventListener("canplay", startOpeningVideo);
window.addEventListener("pageshow", startOpeningVideo);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) startOpeningVideo();
});
videoRetry.addEventListener("click", startOpeningVideo);
startOpeningVideo();

openSurprise.addEventListener("click", () => {
  opening.classList.add("is-dismissed");
  document.querySelector("#home").focus({ preventScroll: true });
});

opening.addEventListener("transitionend", (event) => {
  if (event.propertyName === "opacity" && opening.classList.contains("is-dismissed")) {
    openingVideo.pause();
  }
});

letterOpen.addEventListener("click", () => {
  letterCard.classList.add("is-opening");
  letterOpen.setAttribute("aria-expanded", "true");
  window.setTimeout(() => {
    letterCard.classList.remove("is-opening");
    letterCard.classList.add("is-open");
    letterCopy.hidden = false;
  }, 550);
});

document.querySelectorAll(".reason-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".reason-card");
    const isOpen = card.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(isOpen));
    button.firstChild.textContent = isOpen ? "A little reminder " : "Read this one ";
  });
});

document.querySelector("#one-more").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const message = document.querySelector("#hidden-message");
  const isOpen = message.hidden;
  message.hidden = !isOpen;
  button.setAttribute("aria-expanded", String(isOpen));
  button.innerHTML = isOpen
    ? 'One more surprise <span aria-hidden="true">♥</span>'
    : 'Keep this close <span aria-hidden="true">♥</span>';
});

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  primaryNav.classList.toggle("is-open", isOpen);
  document.body.classList.toggle("menu-open", isOpen);
});

primaryNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    primaryNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("menu-open");
  });
});

const sections = [...document.querySelectorAll("#letter, #reasons, #memories")];
const navLinks = [...primaryNav.querySelectorAll("a")];
if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
          link.classList.toggle("active", active);
        });
      }
    });
  }, { rootMargin: "-30% 0px -55% 0px" });
  sections.forEach((section) => sectionObserver.observe(section));
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));
} else {
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
}

let audioContext;
let musicTimer;
let chordIndex = 0;
const chords = [
  [261.63, 329.63, 392, 493.88],
  [220, 261.63, 329.63, 392],
  [174.61, 220, 261.63, 349.23],
  [196, 246.94, 293.66, 392]
];

function playChord() {
  if (!audioContext || audioContext.state !== "running") return;
  const now = audioContext.currentTime;
  chords[chordIndex % chords.length].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = index === 0 ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(index === 0 ? 0.025 : 0.012, now + 1.2);
    volume.gain.setValueAtTime(index === 0 ? 0.025 : 0.012, now + 3.2);
    volume.gain.linearRampToValueAtTime(0, now + 4.8);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 4.85);
  });
  chordIndex += 1;
}

musicToggle.addEventListener("click", async () => {
  const isPlaying = musicToggle.getAttribute("aria-pressed") === "true";
  if (isPlaying) {
    window.clearInterval(musicTimer);
    musicTimer = undefined;
    await audioContext.suspend();
    musicToggle.setAttribute("aria-pressed", "false");
    musicToggle.querySelector(".music-label").textContent = "Play gentle music";
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) {
    musicToggle.querySelector(".music-label").textContent = "Music isn't supported";
    musicToggle.disabled = true;
    return;
  }
  audioContext = audioContext || new AudioContext();
  await audioContext.resume();
  playChord();
  musicTimer = window.setInterval(playChord, 4800);
  musicToggle.setAttribute("aria-pressed", "true");
  musicToggle.querySelector(".music-label").textContent = "Pause gentle music";
});

document.querySelectorAll(".photo-add input").forEach((input) => {
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      input.value = "";
      return;
    }
    const image = input.closest(".memory-card").querySelector(".memory-image img");
    if (image.dataset.objectUrl) URL.revokeObjectURL(image.dataset.objectUrl);
    const imageUrl = URL.createObjectURL(file);
    image.dataset.objectUrl = imageUrl;
    image.src = imageUrl;
    image.alt = file.name.replace(/\.[^.]+$/, "") || "A memory";
    image.hidden = false;
    input.closest(".memory-card").querySelector(".memory-symbol").hidden = true;
  });
});

document.querySelectorAll(".memory-image img").forEach((image) => {
  image.addEventListener("click", () => {
    if (image.hidden) return;
    viewerImage.src = image.src;
    viewerImage.alt = image.alt;
    imageViewer.showModal();
  });
});

document.querySelector("#viewer-close").addEventListener("click", () => imageViewer.close());
imageViewer.addEventListener("click", (event) => {
  if (event.target === imageViewer) imageViewer.close();
});
