const bgMusic = document.getElementById('bgMusic');
const bgMusicSelect = document.getElementById('bgMusicSelect');
const profileImage = document.getElementById('profileImage');
const profileOptions = document.getElementById('profileOptions');

function previewProfilePicture() {
  const fileInput = document.getElementById('profilepic');
  const file = fileInput.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      profileImage.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

function toggleProfileOptions() {
  profileOptions.style.display = profileOptions.style.display === 'block' ? 'none' : 'block';
}

function removeProfilePicture() {
  profileImage.src = 'default-avatar.png';
  document.getElementById('profilepic').value = '';
  profileOptions.style.display = 'none';
}

function toggleMusic() {
  if (bgMusic.paused) {
    bgMusic.play();
  } else {
    bgMusic.pause();
  }
}

function saveChanges() {
  const username = document.getElementById('username').value;
  const displayname = document.getElementById('displayname').value;

  console.log("Saved Data:", {
    username,
    displayname,
    profileImage: profileImage.src
  });

  const saveMsg = document.getElementById('saveMsg');
  saveMsg.style.display = 'block';
  setTimeout(() => {
    saveMsg.style.display = 'none';
  }, 2500);
}

function readAloud() {
  const msg = new SpeechSynthesisUtterance(
    "You are on the settings page. You can update your username, display name, profile picture, choose calming music, or mute the music if you like."
  );

  const voices = window.speechSynthesis.getVoices();
  const femaleVoice = voices.find(v =>
    /female|woman/i.test(v.name) || v.name.includes("Google UK English Female")
  );

  if (femaleVoice) msg.voice = femaleVoice;
  window.speechSynthesis.speak(msg);
}

// Ensure voices are loaded for readAloud
window.speechSynthesis.onvoiceschanged = () => {};

bgMusicSelect.addEventListener('change', () => {
  const selectedTrack = bgMusicSelect.value;
  bgMusic.src = selectedTrack;
  bgMusic.play();
});

// Handle volume changes
document.getElementById("volumeSlider").addEventListener("input", function () {
  const newVolume = parseFloat(this.value);
  localStorage.setItem("volumeLevel", newVolume);
  if (window.bgAudio) {
    bgAudio.volume = newVolume;
  }
});