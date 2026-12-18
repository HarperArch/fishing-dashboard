import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { House, User, MapPin, MessageCircle, Camera, Backpack, Scale, ExternalLink, WifiOff } from 'lucide-react';
import { PageHeader } from '../components/ui';

function Section({
  id,
  icon,
  title,
  children,
}: {
  id?: string;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3 rounded-card bg-surface p-4">
      <h2 className="flex items-center gap-3 text-lg font-semibold text-ink">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2">{icon}</span>
        {title}
      </h2>
      <div className="space-y-3 text-sm leading-relaxed text-ink">{children}</div>
    </section>
  );
}

export function Help() {
  const { hash } = useLocation();

  // Plain BrowserRouter doesn't auto-scroll to hash targets on SPA
  // navigation (only real browser navigation does that) — do it by hand.
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <div className="space-y-4">
      <PageHeader lead="How to use" title="Your App Guide" backTo="/" />

      <Section id="scoring" icon={<House size={18} />} title="Home">
        <p>
          The score card shows the best fishing window still ahead today, or tomorrow's once today's have passed — a 0-100% score and a label (Strong/Good/Slow),
          based on solunar timing (moon overhead/underfoot, moonrise/moonset), whether the tide is actively
          moving during that window, and current pressure/wind/rain/water temp. <strong>Tap the score card</strong> for
          an hour-by-hour breakdown of the next 24 hours instead of just the one recommended window.
        </p>
        <p>
          Below that: tide, wind and water temp at a glance, the reasons behind the score, the 7-Day Outlook
          (tap it for the full week view), tide and current charts, full conditions, and a target species
          picker.
        </p>
        <p>
          <strong>How the score is calculated:</strong> it combines real data — actual moon position from an
          astronomical calculation (not a lookup table), live NOAA tide predictions, and live weather — with a
          set of point weights based on traditional angling wisdom: solunar periods (moon overhead/underfoot,
          moonrise/moonset), moving tide, falling pressure, and calm wind all add to the score; rough wind, rising
          pressure, heavy rain, and extreme water temps subtract from it. The underlying moon/tide/weather data is
          accurate. The weights themselves are a transparent, hand-tuned way to combine well-known fishing
          folklore (solunar theory dates to the 1920s) — not a statistically validated model checked against real
          catch outcomes. Treat it as a solid rule of thumb, not a guarantee.
        </p>
        <p>
          <strong>About the 7-Day Outlook:</strong> same scoring, same data sources, just projected further out.
          Tide and moon timing are exact for any date — those never lose accuracy. Wind and pressure, though, come
          from weather forecast models, and forecast skill drops off sharply past a few days out (that's true of
          every weather app, not something specific to this one). Days 1-2 are marked high confidence, 3-5 medium,
          and 6-7 a rough guide — treat the back half of the week as a rough guide for planning, not a precise call.
        </p>
      </Section>

      <Section icon={<MapPin size={18} />} title="Spots">
        <p>
          Your saved fishing spots on a map. Whichever spot is <strong>active</strong> (tap one to select it, or use
          the dropdown on Home) is what the Home screen's conditions and score are calculated for.
        </p>
        <p>
          Tap the <strong>+</strong> button to add a new spot on its own screen — tap the map to drop a pin (or enter
          coordinates by hand), give it a name/type/notes. Edit or delete existing spots with the pencil/trash
          icons on each one in the list.
        </p>
      </Section>

      <Section icon={<MessageCircle size={18} />} title="Chat">
        <p>
          A live AI fishing assistant. Technique, species, gear, and general questions get answered directly.
          Regulation questions (bag limits, size limits, seasons) are looked up live from official Florida (FWC)
          sources every time and cited below the reply, since those rules change — always verify before keeping
          a fish.
        </p>
        <p>You can ask up to 30 questions a day. It remembers the last few messages, not the whole conversation.</p>
      </Section>

      <Section icon={<Camera size={18} />} title="Log">
        <p>Record your catches two ways:</p>
        <p>
          <strong>Take a Photo</strong> — the app tries to identify the species from the picture, and tries live
          GPS to auto-pick whichever saved spot you're closest to (falls back to your currently active spot if
          GPS isn't available or you're not near a saved spot).
        </p>
        <p>
          Location data is removed from photos before they're uploaded, and deleting a catch deletes its photo. You
          can identify up to 30 photos a day.
        </p>
        <p><strong>Enter Manually</strong> — skips the photo, same GPS auto-pick still applies to the Spot field.</p>
        <p>Personal bests per species show at the top once you've logged a few catches.</p>
      </Section>

      <Section icon={<Backpack size={18} />} title="Gear">
        <p>
          Checklist-style packing lists. You start with 5 presets (Inshore/Flats, Surf, Intercoastal/Dock,
          Offshore/Inlet, Tarpon/Big Game) — check items off as you pack, or add your own custom lists and items.
        </p>
      </Section>

      <Section icon={<Scale size={18} />} title="Regs (Regulations Database)">
        <p>
          A full, searchable Florida saltwater regulations reference — bag limits, size limits, and seasons for
          far more species than the app tracks in detail elsewhere, extracted from the official FWC pamphlet.
          Search by species name.
        </p>
      </Section>

      <Section icon={<WifiOff size={18} />} title="Offline Reference">
        <p>
          Linked from the Chat and Home species cards. A small, cached snapshot of regulations for the 10
          species this app tracks in detail, bundled into the app so it works with no signal at all — unlike the
          live Chat or the full Regs database, both of which need a connection.
        </p>
      </Section>

      <Section icon={<ExternalLink size={18} />} title="Reports">
        <p>
          A weekly AI-written summary of what's being caught near your active spot, put together every Thursday
          morning from recent public reports. Each catch links to where it came from. It can make mistakes, so check
          the source before you plan a trip around it. Links to other report sites are at the bottom.
        </p>
      </Section>

      <Section icon={<User size={18} />} title="Your account & data">
        <p>
          Spots, catch log, and gear lists are private to your account — nobody else using this app sees them.
          Sign out from the avatar icon in the top-right corner of the header.
        </p>
      </Section>
    </div>
  );
}
