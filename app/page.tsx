import BatchDemo from "@/components/BatchDemo";
import BidDemo from "@/components/BidDemo";
import Btn from "@/components/Btn";
import ChatDemo from "@/components/ChatDemo";
import City from "@/components/City";
import CopyEmail from "@/components/CopyEmail";
import Crew from "@/components/Crew";
import Fly from "@/components/Fly";
import Motion from "@/components/Motion";
import Nav from "@/components/Nav";
import OrdersDemo from "@/components/OrdersDemo";
import { roles, site } from "@/lib/content";
import { SILHOUETTE } from "@/lib/silhouette-path";

const Lines = ({ lines }: { lines: string[] }) => (
  <>
    {lines.map((l, i) => (
      <span className="line" key={l}><span>{l}{i < lines.length - 1 ? " " : ""}</span></span>
    ))}
  </>
);

const Words = ({ children }: { children: string }) => (
  <p className="words">
    {children.split(" ").map((w, i) => <span key={i}>{w} </span>)}
  </p>
);

const personLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name: site.name,
    alternateName: "Alankrit Bajoria",
    url: site.url,
    description: site.description,
    email: `mailto:${site.email}`,
    sameAs: [site.linkedin, site.github],
    affiliation: { "@type": "CollegeOrUniversity", name: "Manipal Institute of Technology" },
    homeLocation: { "@type": "Place", name: "Bengaluru, India" },
    knowsAbout: ["Software engineering", "B2B sales", "Business operations", "Go-to-market", "AI customer support"],
  },
};

export default function Home() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <City />
      <Motion />
      <Nav />

      <div className="hud" id="hud" data-mode="off" aria-hidden="true">
        <span className="horizon" />
        <span className="read left"><b id="hud-alt">0</b> m</span>
        <span className="read right"><b id="hud-speed">0</b> km/h</span>
        <span className="read power">Battery <b id="hud-battery">100</b>%</span>
        <span className="boot"><i>Signal locked</i><i>Camera live</i><i>Recording</i></span>
        <span className="boot weak"><i>Signal weak</i><i>Losing height</i></span>
        <span className="lost">Signal lost</span>
      </div>

      <Fly />

      <main id="main">
        <section id="top" className="hero">
          <div className="hero-frame">
            <svg className="bust" viewBox="0 0 100 100" aria-hidden="true"><path d={SILHOUETTE} /></svg>
            <Crew />
            <div className="hero-text">
              <h1>
                <span className="name">Alankrit S Bajoria</span>
                <span className="line"><span>A crew of one</span></span>
              </h1>
              <p>I build it, sell it and run it. I take on the startup problems that don’t belong to anyone yet.</p>
              <div className="actions">
                <a className="btn primary" href="#contact"><Btn>Let’s talk</Btn></a>
                <a className="btn glass" href="#work"><Btn icon="down">See the work</Btn></a>
              </div>
            </div>
          </div>
        </section>

        <section id="work" className="work" aria-labelledby="work-h">
          <h2 id="work-h" data-lines><Lines lines={["Selected work"]} /></h2>

          <article className="case">
            <div className="case-text">
              <h3>VEYP</h3>
              <p className="lead">A marketplace where YouTube creators find video editors. I founded it and built all of it.</p>
              <p>Creators post a job, editors bid, and accepting one bid closes the others. Creators choose from four levels of channel access, so an editor only ever sees what they need.</p>
              <p>I also built the dashboard that tracks signups, jobs and hires, which showed me where people were dropping off.</p>
              <p className="tools">React, TypeScript, Node.js, MongoDB, Socket.io</p>
              <p className="links"><a href="https://veyp.vercel.app">Visit VEYP</a><a href="https://github.com/alankrit100/Youtube-mediator">View the code</a></p>
            </div>
            <BidDemo />
          </article>

          <article className="case">
            <div className="case-text">
              <h3>WhatsApp AI support</h3>
              <p className="lead">An AI support platform for Campus Express that handles 300+ customer conversations a day.</p>
              <p>Customers ask on WhatsApp and get an answer drawn from the company’s own information. The system remembers the conversation and checks its replies for made-up claims before sending them.</p>
              <p className="tools">Fastify, PostgreSQL with pgvector, Redis, Gemini, Docker</p>
            </div>
            <ChatDemo />
          </article>

          <article className="case">
            <div className="case-text">
              <h3>Two campuses, 700+ orders</h3>
              <p className="lead">A 20 to 25 day sales campaign for Campus Express that brought in an estimated ₹40L from MIT Manipal.</p>
              <p>I planned and led it across MIT Manipal and BITS Hyderabad. I tracked orders and revenue by campus as they came in, and moved effort to whatever was selling.</p>
              <p>Then I joined the engineering team and worked on the system that handles those orders.</p>
            </div>
            <OrdersDemo />
          </article>

          <article className="case">
            <div className="case-text">
              <h3>Telegram Quant Engine</h3>
              <p className="lead">Do trading tips on Telegram actually work? I built a system to test them.</p>
              <p>It reads signals from 80+ channels and replays them against six months of minute-by-minute market data. Filtering and batching 140,000+ messages before they reached the model cut its cost by 95%, with no loss in accuracy.</p>
              <p className="tools">Python, FastAPI, Supabase, Gemini, SvelteKit</p>
              <p className="links"><a href="https://github.com/alankrit100/kattalan_telegram">View the code</a></p>
            </div>
            <BatchDemo />
          </article>
        </section>

        <section id="kattalan" className="fall" aria-labelledby="fall-h">
          <div className="fall-inner">
            <h2 id="fall-h" data-lines><Lines lines={["The one", "I shut down"]} /></h2>
            <Words>In December 2025 I launched Kattalan, a workstation brand. I found the manufacturers, set the prices and ran the Amazon and Flipkart stores.</Words>
            <Words>Then I worked through the margins and the cost of winning each customer. The model wasn’t sustainable, so in February I closed it.</Words>
          </div>
        </section>

        <section id="experience" className="experience" aria-labelledby="exp-h">
          <h2 id="exp-h" data-lines><Lines lines={["Experience"]} /></h2>
          <ol className="roles">
            <li className="track" aria-hidden="true"><span className="track-fill" /></li>
            {roles.map((r) => (
              <li key={r.org} className={r.next ? "role next" : "role"}>
                <p className="when">{r.when}</p>
                <div>
                  <h3>{r.org}</h3>
                  <p className="role-name">{r.role}</p>
                  <p>{r.what}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="contact" className="contact" aria-labelledby="contact-h">
          <h2 id="contact-h" data-lines><Lines lines={["Got a problem", "nobody owns?"]} /></h2>
          <p>Tell me about it. I’m happy to hear from founders, recruiters and other students.</p>
          <div className="actions">
            <a className="btn primary" href={`mailto:${site.email}`}><Btn>Let’s talk</Btn></a>
            <CopyEmail email={site.email} />
          </div>
          <p className="links"><a href={site.linkedin}>LinkedIn</a><a href={site.github}>GitHub</a></p>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
    </>
  );
}
