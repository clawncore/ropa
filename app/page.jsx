import { cookies } from "next/headers";
import Memories from "./Memories";

export default async function Page({ searchParams }) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const unlocked = cookieStore.get("three_years_open")?.value === "1";
  if (unlocked) return <Memories />;

  const feedback = params?.error === "wrong"
    ? "That is not the word."
    : params?.error === "config"
      ? "PAGE_WORD is not configured."
      : "";

  return (
    <main className="front" id="app">
      <section className="opening" aria-label="Three years anniversary">
        <div className="starfield" aria-hidden="true" />
        <img className="gold-mark" src="/opening-gold.png" alt="3 Years Anniversary" />
      </section>
      <section className="hero gate-card">
        <h1>Three years,<br />Ropa</h1>
        <p className="lede">25 December is the friendship anniversary. Got a guess? Cool — the page opens with the phrase you always say when you want me to guess.</p>
        <form className="gate" action="/api/enter" method="post" autoComplete="off">
          <label htmlFor="word">Take your guess</label>
          <input id="word" name="word" maxLength={24} placeholder="Say the secret phrase" required />
          <button className="primary" type="submit">Let&apos;s see</button>
        </form>
        <p className="feedback" role="status">{feedback}</p>
      </section>
      <section className="days-wrap" aria-label="1096 days of friendship">
        <div className="envelope" aria-hidden="true" />
        <article className="days-card">
          <p className="days-number">1096</p><p className="days-word">DAYS</p>
          <p className="days-talk">THREE YEARS OF<br />TALKING &amp; LAUGHING,<br />GROWING THROUGH EVERYTHING,<br />AND ALWAYS<br />FINDING OUR WAY BACK.</p>
          <p className="days-happy">HAPPY 3rd <span>ANNIVERSARY</span> <i aria-hidden="true">♥</i></p>
        </article>
      </section>
    </main>
  );
}
