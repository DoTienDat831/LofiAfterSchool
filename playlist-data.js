window.musicPlaylist = [
  {
    title: "NOGYMX - bikes at the pier",
    src: "playlist/bikes-at-the-pier.mp3",
    cover: "playlist-cover/bikesatpier.jpg",
  },
  {
    title: "KURT STEWART - wait for you",
    src: "playlist/wait-for-you.mp3",
    cover: "playlist-cover/wait4you.jpg",
  },
  {
    title: "COSMONKEY - Rainy",
    src: "playlist/rainy.mp3",
    cover: "playlist-cover/rain.jpg",
  },
  {
    title: "ERNA & dr.niar - sillhouette",
    src: "playlist/sillhouete.mp3",
    cover: "playlist-cover/erna.jpg",
  },
  {
    title: "OUSKA - Hommies",
    src: "playlist/hommies.mp3",
    cover: "playlist-cover/hommies.jpg",
  },
];

window.getMusicPlaylist = function getMusicPlaylist() {
  const tracks = [...window.musicPlaylist];
  let savedOrder = null;

  try {
    savedOrder = JSON.parse(localStorage.getItem("now-playing-order") || "null");
  } catch {
    localStorage.removeItem("now-playing-order");
  }

  if (!Array.isArray(savedOrder)) {
    for (let i = tracks.length - 1; i > 0; i--) {
      const randomIndex = Math.floor(Math.random() * (i + 1));
      [tracks[i], tracks[randomIndex]] = [tracks[randomIndex], tracks[i]];
    }
  } else {
    const orderedTracks = savedOrder
      .map((src) => tracks.find((track) => track.src === src))
      .filter(Boolean);
    tracks.forEach((track) => {
      if (!orderedTracks.some((item) => item.src === track.src)) orderedTracks.push(track);
    });
    tracks.splice(0, tracks.length, ...orderedTracks);
  }

  localStorage.setItem("now-playing-order", JSON.stringify(tracks.map((track) => track.src)));
  return tracks;
};
