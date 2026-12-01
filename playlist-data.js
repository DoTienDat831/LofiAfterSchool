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
  {
    title: "Jay Lounge - sleeping city",
    src: "rainy-days/Jay Lounge - sleeping city.mp3",
    cover: "rainy-days-cover/city.jpg"
  },
  {
    title: "Broey. - Paradise",
    src: "rainy-days/Broey. - Paradise.mp3",
    cover: "rainy-days-cover/broey.jpg"
  },
  {
    title: "bloom - heytheremylove.",
    src: "rainy-days/heytheremylove. - bloom.mp3",
    cover: "rainy-days-cover/heythere.jpg"
  },
  {
    title: "Tra$h - Journey",
    src: "rainy-days/Tra$h - Journey.mp3",
    cover: "rainy-days-cover/Journey.jpg"
  },
  {
    title: "BIDØ - last sunshine",
    src: "rainy-days/BIDØ - last sunshine.mp3",
    cover: "rainy-days-cover/LastS.jpg"
  },
  {
    title: "WYS (ft. ease.) - lone",
    src: "rainy-days/WYS - lone (ft. ease.).mp3",
    cover: "rainy-days-cover/Lone.jpg"
  },
  {
    title: "Jordy Chandra Feat. Jay-Lounge - Puddles",
    src: "rainy-days/Jordy Chandra Feat. Jay-Lounge - Puddles.mp3",
    cover: "rainy-days-cover/loung.jpg"
  },
  {
    title: "tzelun - see u soon",
    src: "rainy-days/tzelun - see u soon.mp3",
    cover: "rainy-days-cover/seeyousoon.jpg"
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
