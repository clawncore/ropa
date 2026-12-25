"use client";

import { useEffect, useRef, useState } from "react";

const timeline = [
  { month: "June 2026", photos: [
    ["IMG-20260615-WA0017.jpg", "A bright beginning worth remembering."],
    ["IMG-20260615-WA0018.jpg", "One more moment I am glad we kept."],
  ]},
  { month: "July 2026", photos: [
    ["IMG-20260705-WA0014-1.jpg", "July felt warmer with moments like this."],
    ["IMG-20260706-WA0001.jpg", "A little memory that still makes me smile."],
    ["IMG-20260713-WA0024.jpg", "So many ordinary moments became special with you."],
    ["IMG-20260713-WA0028.jpg", "Proof that a simple day can mean a lot."],
    ["IMG-20260713-WA0030.jpg", "I hope this moment stayed with you too."],
    ["IMG-20260713-WA0031-2.jpg", "Another page in the story we kept."],
  ]},
  { month: "August 2026", photos: [["IMG-20260809-WA0053-2.jpg", "August gave us one more memory to treasure."]] },
  { month: "September 2026", videos: [["/media/videos/september-call.mp4", "A September call"]], photos: [
    ["IMG-20260910-WA0000.jpg", "September started with a reason to remember."],
    ["IMG-20260911-WA0000.jpg", "Even quiet moments look better in memory."],
    ["IMG-20260921-WA0016.jpg", "A smile worth keeping from this month."],
    ["IMG-20260927-WA0046.jpg", "One of those little moments that stayed."],
    ["IMG-20260927-WA0048.jpg", "Glad we had this part of the year together."],
    ["IMG-20260927-WA0050.jpg", "Three years of memories in the making."],
  ]},
  { month: "October 2026", videos: [
    ["/media/videos/angry-ropa-october.mp4", "An October call"],
    ["/media/videos/angry-ropa-part2.mp4", "The next part of that call"],
  ], photos: [
    ["IMG-20261019-WA0045.jpg", "October may be loud, but this memory is gentle."],
    ["Screenshot_20261020_162651_One-UI-Home.jpg", "A small piece of our conversation, kept forever."],
    ["Screenshot-20261021-122449-WhatsApp.jpg", "Every message was another thread in our friendship."],
  ]},
  { month: "December 2026", videos: [
    ["/media/videos/moments-with-ropa.mp4", "Moments kept from the year"],
  ], photos: [
    ["Screenshot_20261202_181210_WhatsAppBusiness.jpg", "A December moment that still speaks."],
    ["IMG-20261218-WA0013.jpg", "Still grateful for you and the memories we make."],
    ["IMG-20261218-WA0015.jpg", "Three years, and there is still more to remember."],
    ["IMG-20261218-WA0016.jpg", "This one reminds me how far our friendship has come."],
    ["IMG-20261218-WA0017.jpg", "A beautiful moment, kept simply and honestly."],
    ["IMG-20261218-WA0018.jpg", "I hope this picture brings back a good feeling."],
    ["IMG-20261218-WA0019.jpg", "Thankful for the smile and the story behind it."],
    ["IMG-20261220-WA0016.jpg", "Closer to the anniversary, but always close in memory."],
    ["IMG-20261220-WA0018.jpg", "One last December moment before the celebration."],
  ]},
  { month: "Kept from the phone", photos: [
    ["call-still-moments.jpg", "A call kept close, even as a still picture."],
    ["call-still-september.jpg", "Some moments are worth saving twice."],
    ["new-apology-chat.jpg", "Thankful for the care it takes to make things right."],
  ]},
];

export default function Memories() {
  const [lightbox, setLightbox] = useState("");
  const [showCelebration, setShowCelebration] = useState(true);
  const songRef = useRef(null);

  const updateSongVolume = () => {
    const song = songRef.current;
    if (!song) return;
    const aVideoIsPlaying = Array.from(document.querySelectorAll(".timeline video")).some(
      (video) => !video.paused && !video.ended
    );
    song.volume = aVideoIsPlaying ? 0.07 : 0.22;
  };

  useEffect(() => {
    document.body.classList.remove("gate-page");
    const nodes = document.querySelectorAll(".hero, .panel, .days-wrap, .month-mark");
    nodes.forEach((node) => node.classList.add("is-in"));
    const celebrationTimer = window.setTimeout(() => setShowCelebration(false), 4200);
    const song = songRef.current;
    const songPositionKey = "ropa_song_position";
    let restorePosition = 0;
    try {
      restorePosition = Number(window.localStorage.getItem(songPositionKey) || 0);
    } catch {}

    if (song && Number.isFinite(restorePosition) && restorePosition > 0) {
      const restoreTime = () => {
        if (Number.isFinite(song.duration) && restorePosition < song.duration) {
          song.currentTime = restorePosition;
        }
      };
      if (song.readyState >= 1) restoreTime();
      else song.addEventListener("loadedmetadata", restoreTime, { once: true });
    }

    const saveSongPosition = () => {
      if (!song) return;
      try {
        window.localStorage.setItem(songPositionKey, String(song.currentTime || 0));
      } catch {}
    };
    const savePositionTimer = window.setInterval(saveSongPosition, 1000);
    window.addEventListener("pagehide", saveSongPosition);
    document.addEventListener("visibilitychange", saveSongPosition);

    const playSong = (allowSound = false) => {
      if (!song) return;
      if (allowSound) song.muted = false;
      else song.muted = true;
      song.volume = 0.22;
      song.play().then(() => {
        if (allowSound) song.muted = false;
      }).catch(() => {});
    };

    // Muted playback lets browsers resume the track on reload. If policy allows,
    // this immediately retries with sound; the first interaction guarantees unmute.
    playSong(false);
    playSong(true);

    const updateScrollObjects = () => {
      const viewportCenter = window.innerHeight * 0.5;
      document.querySelectorAll(".timeline .flow-item").forEach((item) => {
        const rect = item.getBoundingClientRect();
        const itemCenter = rect.top + rect.height * 0.5;
        const distance = Math.abs(itemCenter - viewportCenter);
        const range = window.innerHeight * 0.72 + rect.height * 0.35;
        const progress = Math.max(0, 1 - distance / range);
        const scale = 0.78 + progress * 0.22;
        item.style.setProperty("--scroll-scale", scale.toFixed(3));
        item.style.setProperty("--scroll-opacity", (0.38 + progress * 0.62).toFixed(3));
      });

    };
    updateScrollObjects();
    window.addEventListener("scroll", updateScrollObjects, { passive: true });
    window.addEventListener("resize", updateScrollObjects);

    const startSong = () => {
      if (!song) return;
      playSong(true);
      document.removeEventListener("pointerdown", startSong);
      document.removeEventListener("keydown", startSong);
    };
    document.addEventListener("pointerdown", startSong);
    document.addEventListener("keydown", startSong);

    return () => {
      document.body.classList.add("gate-page");
      document.removeEventListener("pointerdown", startSong);
      document.removeEventListener("keydown", startSong);
      window.clearTimeout(celebrationTimer);
      window.clearInterval(savePositionTimer);
      window.removeEventListener("pagehide", saveSongPosition);
      document.removeEventListener("visibilitychange", saveSongPosition);
      saveSongPosition();
      window.removeEventListener("scroll", updateScrollObjects);
      window.removeEventListener("resize", updateScrollObjects);
    };
  }, []);

  return (
    <>
      {showCelebration && (
        <section className="anniversary-celebration" aria-label="Three year friendship anniversary">
          <div className="falling-celebration" aria-hidden="true">
            {Array.from({ length: 28 }, (_, index) => (
              <span
                className={`celebration-piece ${index % 3 === 0 ? "balloon-piece" : "confetti-piece"}`}
                key={index}
                style={{
                  "--piece-x": `${(index * 37) % 100}%`,
                  "--piece-delay": `${(index % 9) * -0.55}s`,
                  "--piece-duration": `${6 + (index % 5)}s`,
                }}
              />
            ))}
          </div>
          <img className="anniversary-art" src="/anniversary-confetti.png" alt="3 anniversary" />
          <p className="celebration-kicker">THREE YEARS. ONE BEAUTIFUL FRIENDSHIP.</p>
          <p className="celebration-subtitle">HAPPY FRIENDSHIP ANNIVERSARY, ROPA</p>
          <button type="button" onClick={() => setShowCelebration(false)}>Enter</button>
        </section>
      )}
      <main id="app" className={showCelebration ? "celebration-active" : ""}>
      <section className="days-wrap memories-card" aria-label="1096 days of friendship">
        <div className="envelope" aria-hidden="true" />
        <article className="days-card">
          <p className="days-number">1096</p><p className="days-word">DAYS</p>
          <p className="days-talk">THREE YEARS OF<br />TALKING &amp; LAUGHING,<br />GROWING THROUGH EVERYTHING,<br />AND ALWAYS<br />FINDING OUR WAY BACK.</p>
          <p className="days-happy">HAPPY 3rd <span>ANNIVERSARY</span> <i aria-hidden="true">♥</i></p>
        </article>
      </section>
      <section className="hero floating-anniversary">
        <div className="floating-threes" aria-hidden="true">
          <img src="/balloon-3.png" alt="" />
          <img src="/balloon-3.png" alt="" />
        </div>
        <p className="eyebrow">A friendship anniversary</p>
        <h1>Three years,<br />Ropa</h1>
        <p className="lede">25 December is the friendship anniversary. Scroll through our memories.</p>
      </section>
      <section className="timeline" aria-label="Memories in order">
        <div className="memory-background-words" aria-hidden="true">
          <span className="memory-word memory-word-one">HAPPY 3rd ANNIVERSARY</span>
          <span className="memory-word memory-word-two">MAY THIS FRIENDSHIP STAY KIND &amp; STEADY</span>
          <span className="memory-word memory-word-three">SO THANKFUL FOR EVERY MEMORY</span>
          <span className="memory-word memory-word-four">THE LORD BLESS &amp; KEEP US</span>
        </div>
        {timeline.map((group, groupIndex) => (
          <section className="month" key={group.month}>
            {(group.photos || []).map(([name, caption], index) => (
              <button type="button" className={`flow-item ${(groupIndex + index) % 2 === 0 ? "side-left" : "side-right"}`} onClick={() => setLightbox(`/media/photos/${encodeURIComponent(name)}`)} key={name}>
                <span className="photo-wrap">
                  <img src={`/media/photos/${encodeURIComponent(name)}`} alt="Photograph" loading="lazy" />
                  {caption && <span className="photo-saying">{caption}</span>}
                </span>
              </button>
            ))}
            {(group.videos || []).map(([src, label]) => (
              <div className="video-card flow-item" key={src}>
                <p className="video-label">{label}</p>
                <video
                  controls
                  autoPlay
                  muted
                  playsInline
                  preload="metadata"
                  src={src}
                  onPlay={updateSongVolume}
                  onPause={updateSongVolume}
                  onEnded={updateSongVolume}
                  onVolumeChange={updateSongVolume}
                />
              </div>
            ))}
          </section>
        ))}
      </section>
      <section className="panel prayer-panel">
        <p className="kicker">A prayer</p>
        <h2>For this friendship</h2>
        <p className="prayer-copy">Lord, thank You for these three years of friendship. We argue sometimes. Give us strength to continue, patience when we are sharp, and a soft heart when we need to say sorry. Keep this friendship clean, kind, and steady. In the name of the Lord Jesus Christ. Amen.</p>
        <blockquote className="prayer-verse">
          <p>“Be ye kind one to another, tenderhearted, forgiving one another.”</p>
          <cite>Ephesians 4:32</cite>
        </blockquote>
      </section>
      <section className="panel close">
        <p className="kicker">With gratitude</p><h2>25 December</h2>
        <p>Three years of friendship, remembered on 25 December.</p>
        <blockquote><p>“In every thing give thanks.”</p><cite>1 Thessalonians 5:18</cite></blockquote>
        <p className="blessing">May the Lord keep this friendship steady, kind, and thankful.</p>
      </section>
      {lightbox && (
        <div className="lightbox is-open" role="dialog" aria-modal="true" onClick={() => setLightbox("")}>
          <button className="close-x" type="button" aria-label="Close photograph" onClick={() => setLightbox("")}>×</button>
          <img src={lightbox} alt="" />
        </div>
      )}
      <audio ref={songRef} src="/media/song/in-death-there-is-victory.mp3" loop preload="auto" />
      </main>
    </>
  );
}
