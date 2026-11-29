import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './CompetitionCountdown.css';

// Verseny időpontja: 2026. november 21. 09:30:00
const TARGET_TIME = new Date('2026-11-21T09:30:00').getTime();

export default function CompetitionCountdown() {
  const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft());

  function calculateTimeLeft() {
    const diff = TARGET_TIME - Date.now();
    if (diff <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / 1000 / 60) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    return { days, hours, minutes, seconds, isPast: false };
  }

  useEffect(() => {
    if (timeLeft.isPast) return;
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft.isPast]);

  if (timeLeft.isPast) {
    return (
      <section className="competition-countdown-hero" aria-label="A verseny lezajlott">
        <div className="countdown-hero-container">
          <div className="countdown-hero-header mb-3">
            <span className="countdown-hero-badge">
              <i className="bi bi-award-fill me-1 text-danger" />
              Brickathlon 2026
            </span>
            <h2 className="countdown-hero-title">
              A verseny sikeresen lezajlott!
            </h2>
            <p className="countdown-hero-subtitle">
              A 2026. november 21-i versenynap véget ért. Köszönjük minden csapatnak, felkészítőnek és érdeklődőnek a részvételt!
            </p>
          </div>

          <div className="d-flex flex-wrap justify-content-center gap-2 pt-2">
            <Link to="/allasok" className="btn btn-primary px-4 py-2 fw-bold">
              <i className="bi bi-trophy-fill me-2" />
              Eredmények és Állások
            </Link>
            <Link to="/kerdoiv" className="btn btn-outline-dark px-4 py-2 fw-bold bg-white">
              <i className="bi bi-ui-checks me-2 text-primary" />
              Visszajelző Kérdőív
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="competition-countdown-hero" aria-label="Verseny visszaszámláló">
      <div className="countdown-hero-container">
        <div className="countdown-hero-header">
          <span className="countdown-hero-badge">
            <i className="bi bi-clock-history me-1" />
            Hivatalos Visszaszámlálás
          </span>
          <h2 className="countdown-hero-title">
            A verseny kezdetéig hátralévő idő
          </h2>
          <p className="countdown-hero-subtitle">
            2026. november 21. • 9:30
          </p>
        </div>

        <div className="countdown-hero-timer">
          <div className="countdown-card">
            <span className="countdown-val">{String(timeLeft.days).padStart(2, '0')}</span>
            <span className="countdown-unit">Nap</span>
          </div>
          <span className="countdown-colon">:</span>
          <div className="countdown-card">
            <span className="countdown-val">{String(timeLeft.hours).padStart(2, '0')}</span>
            <span className="countdown-unit">Óra</span>
          </div>
          <span className="countdown-colon">:</span>
          <div className="countdown-card">
            <span className="countdown-val">{String(timeLeft.minutes).padStart(2, '0')}</span>
            <span className="countdown-unit">Perc</span>
          </div>
          <span className="countdown-colon">:</span>
          <div className="countdown-card highlight-sec">
            <span className="countdown-val">{String(timeLeft.seconds).padStart(2, '0')}</span>
            <span className="countdown-unit">Másodperc</span>
          </div>
        </div>
      </div>
    </section>
  );
}
