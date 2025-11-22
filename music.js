// music.js

(function () {
  if (!window.bgAudio) {
    const savedTrack = localStorage.getItem("bgMusic") || "music/calm1.mp3";
    const isMuted = localStorage.getItem("bgMuted") === "true";
    const savedTime = localStorage.getItem("bgMusicTime");

    const audio = new Audio(savedTrack);
    audio.loop = true;
    audio.volume = 0.4;

    // Continue from saved time
    if (savedTime) {
      audio.currentTime = parseFloat(savedTime);
    }

    // Autoplay if not muted
    if (!isMuted) {
      audio.play().catch(() => {
        console.log("Autoplay blocked until user interaction");
      });
    }

    // Save current time continuously
    audio.ontimeupdate = () => {
      localStorage.setItem("bgMusicTime", audio.currentTime);
    };

    window.bgAudio = audio;
  }
})();

function toggleMusic() {
  const isMuted = localStorage.getItem("bgMuted") === "true";

  if (isMuted) {
    window.bgAudio.play();
    localStorage.setItem("bgMuted", "false");
  } else {
    window.bgAudio.pause();
    localStorage.setItem("bgMuted", "true");
  }
}

function changeMusic(track) {
  if (window.bgAudio) {
    window.bgAudio.src = track;
    window.bgAudio.load();

    // Reset time to 0 when changing tracks
    localStorage.setItem("bgMusicTime", "0");

    window.bgAudio.play();
    localStorage.setItem("bgMusic", track);
  }
}
