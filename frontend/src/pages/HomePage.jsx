import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getActiveMessages, MESSAGE_BOARD_CHANGED_EVENT } from '../services/messageBoardApi'
import { getVideos, VIDEOS_CHANGED_EVENT } from '../services/videoApi'
import { getYouTubeEmbedUrl, getYouTubeVideoId } from '../utils/youtube'
import { stripMessageLinkMarkers } from '../utils/messageContent'
import { getCategoryBadgeStyle } from '../utils/categoryColor'
import { GALLERY_POSTS, INSTAGRAM_PROFILE_URL } from '../data/galleryPosts'
import FaqSection from '../components/FaqSection'
import '../components/InstaPostCard.css'

const DEFAULT_AFTERMOVIE = {
  title: 'BRICKATHLON AfterMovie',
  url: 'https://www.youtube.com/watch?v=z6PZ4bKT1Zk',
  description: 'És végül… fogadjátok szeretettel az aftermovie-t. Ezzel az I. Brickathlon lezárult. Köszönjük a részvételt!\nJövőre rengeteg újdonsággal érkezünk – reméljük, akkor is találkozunk.'
}

const AFTERMOVIE_VIDEO_ID = getYouTubeVideoId(DEFAULT_AFTERMOVIE.url)

const getAftermovieIntro = (description) => {
  if (!description) return ''
  return String(description).trim().split(/\r?\n\s*\r?\n/)[0].trim()
}

export default function HomePage() {
  const [messages, setMessages] = useState([])
  const [posterOpen, setPosterOpen] = useState(false)
  const [aftermovie, setAftermovie] = useState(DEFAULT_AFTERMOVIE)

  useEffect(() => {
    const loadMessages = () => getActiveMessages().then((items) => {
      const newestFirst = [...items].sort((a, b) => {
        const dateDifference = (b.start ? new Date(b.start).getTime() : 0) - (a.start ? new Date(a.start).getTime() : 0)
        return dateDifference || Number(b.id || 0) - Number(a.id || 0)
      })
      setMessages(newestFirst.slice(0, 5))
    }).catch(() => setMessages([]))
    loadMessages()
    window.addEventListener(MESSAGE_BOARD_CHANGED_EVENT, loadMessages)
    return () => window.removeEventListener(MESSAGE_BOARD_CHANGED_EVENT, loadMessages)
  }, [])

  useEffect(() => {
    const loadAftermovie = () => getVideos().then((items) => {
      if (!Array.isArray(items) || items.length === 0) return
      const matched = items.find((video) => getYouTubeVideoId(video.url) === AFTERMOVIE_VIDEO_ID)
      if (matched) {
        setAftermovie({
          title: matched.title || DEFAULT_AFTERMOVIE.title,
          url: matched.url || DEFAULT_AFTERMOVIE.url,
          description: matched.description || DEFAULT_AFTERMOVIE.description
        })
      }
    }).catch(() => {})
    loadAftermovie()
    window.addEventListener(VIDEOS_CHANGED_EVENT, loadAftermovie)
    return () => window.removeEventListener(VIDEOS_CHANGED_EVENT, loadAftermovie)
  }, [])

  useEffect(() => {
    if (!posterOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setPosterOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [posterOpen])

  const excerpt = (text, length = 150) => {
    const normalized = stripMessageLinkMarkers(text).replace(/\s+/g, ' ').trim()
    return normalized.length > length ? `${normalized.slice(0, length).trimEnd()}…` : normalized
  }

  const aftermovieEmbedUrl = getYouTubeEmbedUrl(aftermovie.url)
  const aftermovieIntro = getAftermovieIntro(aftermovie.description)

  return (
    <main className="home-page">
      <section className="home-aftermovie-section" aria-labelledby="home-aftermovie-heading">
        <div className="home-aftermovie-card">
          <div className="home-aftermovie-header">
            <span className="home-kicker">
              <i className="bi bi-film me-1" />
              Hivatalos Aftermovie
            </span>
            <div>
              <h2 id="home-aftermovie-heading">{aftermovie.title}</h2>
            </div>
            {aftermovieIntro && (
              <p className="home-aftermovie-lead">{aftermovieIntro}</p>
            )}
          </div>

          {aftermovieEmbedUrl && (
            <div className="home-aftermovie-frame ratio ratio-16x9">
              <iframe
                src={aftermovieEmbedUrl}
                title={aftermovie.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          )}

          <div className="home-aftermovie-footer">
            <a
              href={aftermovie.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1 fw-bold"
            >
              <i className="bi bi-youtube" />
              <span>Megnyitás YouTube-on</span>
            </a>
            <Link className="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-1 fw-bold" to="/videok">
              <span>Összes videó</span>
              <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-gallery-preview-section" aria-labelledby="home-gallery-preview-heading">
        <div className="home-gallery-preview-card">
          <div className="home-gallery-preview-header">
            <div>
              <span className="home-kicker">
                <i className="bi bi-images me-1" />
                Képek
              </span>
              <div>
                <h2 id="home-gallery-preview-heading">Versenynapi posztok</h2>
              </div>
              <p className="home-gallery-preview-lead">
                Nézd vissza az I. Brickathlon legjobb pillanatait 6 lapozható, Instagram-szerű galériában! Kattints bármelyik posztra a képek megtekintéséhez.
              </p>
            </div>
          </div>

          <div className="home-gallery-grid">
            {GALLERY_POSTS.map((post) => (
              <Link
                key={post.id}
                to={`/kepek#${post.id}`}
                className="home-gallery-tile"
                aria-label={`${post.title} (${post.images.length} kép)`}
              >
                <img
                  src={post.images[0]}
                  alt={`${post.title} előnézet`}
                  loading="lazy"
                  decoding="async"
                />
                <span className="home-gallery-tile-badge">
                  <i className="bi bi-layers-fill" aria-hidden="true" />
                  <span>{post.images.length}</span>
                </span>
              </Link>
            ))}
          </div>

          <div className="home-gallery-preview-footer">
            <a
              href={INSTAGRAM_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-1 fw-bold"
            >
              <i className="bi bi-instagram" />
              <span>@_brickathlon_</span>
            </a>
            <Link className="btn btn-primary btn-sm px-3 py-2 d-inline-flex align-items-center gap-1" to="/kepek">
              <span>Összes kép megtekintése</span>
              <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-hero">
        <div className="home-panel">
          <h1 className="home-title home-brand-title">
            <img className="home-brand-name" src="/Images/Nev.png" alt="Brickathlon" />
          </h1>

          <p className="home-copy">
            Készen álltok az ősz legnagyobb robotikai kihívására? Jelentkezzetek 2 fős csapatokkal, és méressétek meg magatokat a BRICKATHLON négy teljesen különböző versenyszámában!</p>

          <p className="home-description">
            Küzdjetek meg közvetlen párharcokban a Szumóban, versenyezzetek az idővel a Vonalkövetésben, hódítsátok meg a csúcsokat a Hegymászásban, és bizonyítsátok be a pontosságotokat a Kosárra dobásnál. </p>
          <p className="home-description">
            Egykori versenyzőkként egy olyan pörgős és modern esemény megteremtése volt a célunk, ahol a saját telefonotok is a verseny szerves részévé válik. Építsetek, programozzatok, mutassátok meg a kreativitásotokat, és szerezzétek meg a különleges trófeákat!
          </p>
          <div className="home-actions">
            <Link className="btn btn-theme-secondary px-4 py-2" to="/szabalyzat">
              Szabályzat
            </Link>
          </div>
        </div>
      </section>

      {posterOpen && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.88)', zIndex: 1060 }}
          onClick={() => setPosterOpen(false)}
        >
          {/* Lebegő bezárás gomb a képernyő jobb felső sarkában (nem a képen) */}
          <button
            type="button"
            className="btn btn-dark rounded-circle d-flex align-items-center justify-content-center shadow"
            style={{
              position: 'fixed',
              top: '1.25rem',
              right: '1.25rem',
              width: '44px',
              height: '44px',
              zIndex: 1070,
              opacity: 0.95,
              cursor: 'pointer',
              border: '2px solid rgba(255, 255, 255, 0.6)',
              transition: 'transform 0.2s ease, background-color 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.1)'
              e.currentTarget.style.backgroundColor = '#dc3545'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
              e.currentTarget.style.backgroundColor = '#212529'
            }}
            aria-label="Bezárás"
            title="Bezárás"
            onClick={() => setPosterOpen(false)}
          >
            <i className="bi bi-x-lg text-white fs-5" style={{ pointerEvents: 'none' }} />
          </button>

          <div
            className="modal-dialog modal-dialog-centered d-flex justify-content-center align-items-center"
            style={{ maxWidth: '95vw', margin: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src="/Images/plakat.png"
              alt="Brickathlon plakát"
              className="rounded-3 shadow-lg d-block"
              style={{
                maxHeight: '90vh',
                maxWidth: '92vw',
                objectFit: 'contain',
                cursor: 'default'
              }}
            />
          </div>
        </div>
      )}

      <section className="home-about-section">
        <div className="home-about-card">
          <div className="home-about-copy">
            <span className="home-kicker">Bemutatkozás</span>
            <h2>Építs, programozz, versenyezz!</h2>
            <p>A Brickathlon olyan általános és középiskolás diákokat hoz össze, akik szeretnék próbára tenni ötleteiket, robotjukat és csapatmunkájukat. Négy eltérő kihívásban minden csapat megmutathatja a saját erősségeit.</p>
            <Link className="btn btn-outline-dark" to="/rolunk">Ismerj meg minket <i className="bi bi-arrow-right ms-1" /></Link>
          </div>
          <div className="home-about-highlights" aria-label="A verseny fő jellemzői">
            <div><i className="bi bi-controller" /><strong>4</strong><span>versenyszám</span></div>
            <div><i className="bi bi-people" /><strong>2</strong><span>versenyző egy csapatban</span></div>
            <div><i className="bi bi-mortarboard" /><strong>1–13.</strong><span>évfolyam</span></div>
          </div>
        </div>
      </section>

      {/* Plakát szekció a hírek felett */}
      <section className="home-poster-section container my-5">
        <div className="home-section-heading mb-3">
          <h2>Hivatalos plakát</h2>
        </div>
        <div className="text-center">
          <img
            src="/Images/plakat.png"
            alt="Brickathlon hivatalos plakát"
            className="img-fluid rounded-4 shadow-lg d-block mx-auto"
            style={{
              maxWidth: 'min(820px, 100%)',
              height: 'auto',
              cursor: 'pointer'
            }}
            onClick={() => setPosterOpen(true)}
            title="Kattints a nagyításhoz!"
          />
        </div>
      </section>

      <section className="home-carousel-section">
        <div className="home-section-heading">
          <h2>Hírek és információk</h2>
        </div>

        {messages.length > 0 ? (
          <div id="homeInfoCarousel" className="carousel slide home-carousel" data-bs-ride="carousel">
            {messages.length > 1 && <div className="carousel-indicators">{messages.map((message, index) => <button key={message.id} type="button" data-bs-target="#homeInfoCarousel" data-bs-slide-to={index} className={index === 0 ? 'active' : ''} aria-current={index === 0 ? 'true' : undefined} aria-label={`${index + 1}. hír`} />)}</div>}
            <div className="carousel-inner">
              {messages.map((message, index) => (
                <div className={`carousel-item ${index === 0 ? 'active' : ''}`} key={message.id}>
                  <Link className="home-carousel-link" to={`/hirek/${message.id}`}>
                    <article className="home-carousel-card">
                      <span className="home-card-tag" style={getCategoryBadgeStyle(message.typeHex)}>{message.type || 'Hír'}</span>
                      <h3>{message.title}</h3>
                      <p>{excerpt(message.text)}</p>
                      <span className="home-message-time"><i className="bi bi-calendar3" /><span><strong>Közzétéve:</strong> {message.start ? new Date(message.start).toLocaleString('hu-HU') : 'most'}<br /><strong>Lejárat:</strong> {message.end ? new Date(message.end).toLocaleString('hu-HU') : 'nincs lejárat'}</span></span>
                      <span className="home-read-more">Tovább olvasom <i className="bi bi-arrow-right" /></span>
                    </article>
                  </Link>
                </div>
              ))}
            </div>
            {messages.length > 1 && <><button className="carousel-control-prev" type="button" data-bs-target="#homeInfoCarousel" data-bs-slide="prev"><span className="carousel-control-prev-icon" aria-hidden="true" /><span className="visually-hidden">Előző</span></button><button className="carousel-control-next" type="button" data-bs-target="#homeInfoCarousel" data-bs-slide="next"><span className="carousel-control-next-icon" aria-hidden="true" /><span className="visually-hidden">Következő</span></button></>}
          </div>
        ) : <div className="home-news-empty">Jelenleg nincs közzétett hír.</div>}
        <div className="text-end mt-3"><Link className="btn btn-outline-dark" to="/hirek">Összes hír</Link></div>
      </section>

      {/* Gyakran Ismételt Kérdések a főoldal alján */}
      <FaqSection />
    </main>
  )
}