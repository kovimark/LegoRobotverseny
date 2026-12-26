import React, { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { GALLERY_POSTS, INSTAGRAM_PROFILE_URL } from '../data/galleryPosts'
import InstaPostCard from '../components/InstaPostCard'
import '../components/InstaPostCard.css'

export default function PhotosPage() {
  const location = useLocation()
  const [lightbox, setLightbox] = useState(null) // { post, index }
  const touchStartX = useRef(null)

  useEffect(() => {
    if (!location.hash) return
    const targetId = location.hash.replace(/^#/, '')
    const el = document.getElementById(targetId)
    if (el) {
      window.setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 60)
    }
  }, [location.hash])

  useEffect(() => {
    if (!lightbox) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setLightbox(null)
      } else if (event.key === 'ArrowRight') {
        setLightbox((prev) => {
          if (!prev) return null
          const nextIndex = prev.index < prev.post.images.length - 1 ? prev.index + 1 : prev.index
          return { ...prev, index: nextIndex }
        })
      } else if (event.key === 'ArrowLeft') {
        setLightbox((prev) => {
          if (!prev) return null
          const prevIndex = prev.index > 0 ? prev.index - 1 : prev.index
          return { ...prev, index: prevIndex }
        })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightbox])

  const openLightbox = (post, index) => {
    setLightbox({ post, index })
  }

  const handleLightboxTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX
    }
  }

  const handleLightboxTouchEnd = (e) => {
    if (touchStartX.current === null || !e.changedTouches || e.changedTouches.length === 0) {
      return
    }
    const deltaX = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(deltaX) < 40) return
    setLightbox((prev) => {
      if (!prev) return null
      if (deltaX < 0 && prev.index < prev.post.images.length - 1) {
        return { ...prev, index: prev.index + 1 }
      }
      if (deltaX > 0 && prev.index > 0) {
        return { ...prev, index: prev.index - 1 }
      }
      return prev
    })
  }

  const totalPhotos = GALLERY_POSTS.reduce((sum, post) => sum + post.images.length, 0)

  return (
    <main className="container py-4 my-2">
      <div className="text-center mb-4">
        <span className="home-kicker mb-2">
          <i className="bi bi-images me-1" />
          Galéria
        </span>
        <div>
          <h2 className="display-6 fw-bold mb-2">Képek – I. Brickathlon</h2>
        </div>
        <p className="text-muted mb-3">
          Lapozd végig a versenynap legjobb pillanatait {GALLERY_POSTS.length} posztban, összesen {totalPhotos} fotóval!
        </p>
        <div className="d-flex justify-content-center align-items-center flex-wrap gap-2 gap-md-3">
          <a
            href={INSTAGRAM_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-social-btn footer-social-instagram"
            title="Kövess minket Instagramon!"
          >
            <i className="bi bi-instagram" />
            <span>Instagram</span>
          </a>
          <a
            href="https://www.tiktok.com/@brickathlon"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-social-btn footer-social-tiktok"
            title="Kövess minket TikTokon!"
          >
            <i className="bi bi-tiktok" />
            <span>TikTok</span>
          </a>
          <a
            href="https://www.facebook.com/people/Brickathlon/61594226854813/"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-social-btn footer-social-facebook"
            title="Kövess minket Facebookon!"
          >
            <i className="bi bi-facebook" />
            <span>Facebook</span>
          </a>
          <a
            href="https://www.youtube.com/@Brickathlon"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-social-btn footer-social-youtube"
            title="Kövess minket YouTube-on!"
          >
            <i className="bi bi-youtube" />
            <span>YouTube</span>
          </a>
        </div>
      </div>

      {/* 6 Instagram-poszt szerű képnézegető */}
      <div className="row g-4 mb-5">
        {GALLERY_POSTS.map((post) => (
          <div className="col-12 col-lg-6" key={post.id}>
            <InstaPostCard post={post} onOpenLightbox={openLightbox} />
          </div>
        ))}
      </div>

      {/* Teljes képernyős lightbox */}
      {lightbox && (
        <div
          className="gallery-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${lightbox.post.title} teljes képernyős nézet`}
          onClick={() => setLightbox(null)}
        >
          <div className="gallery-lightbox-top" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex align-items-center gap-2">
              <span className="small fw-semibold">
                {lightbox.index + 1} / {lightbox.post.images.length}
              </span>
            </div>
            <div className="d-flex align-items-center gap-2">
              <a
                href={lightbox.post.images[lightbox.index]}
                download
                className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-1"
              >
                <i className="bi bi-download" />
                <span className="d-none d-sm-inline">Letöltés</span>
              </a>
              <button
                type="button"
                className="btn btn-sm btn-light rounded-circle d-inline-flex align-items-center justify-content-center"
                style={{ width: '36px', height: '36px' }}
                onClick={() => setLightbox(null)}
                aria-label="Bezárás"
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>
          </div>

          <div
            className="gallery-lightbox-stage"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleLightboxTouchStart}
            onTouchEnd={handleLightboxTouchEnd}
          >
            {lightbox.index > 0 && (
              <button
                type="button"
                className="insta-nav-btn insta-nav-btn--prev"
                onClick={() => setLightbox((prev) => ({ ...prev, index: prev.index - 1 }))}
                aria-label="Előző kép"
              >
                <i className="bi bi-chevron-left" />
              </button>
            )}

            <img
              key={lightbox.post.images[lightbox.index]}
              src={lightbox.post.images[lightbox.index]}
              alt={`${lightbox.post.title} – ${lightbox.index + 1}. kép`}
              className="gallery-lightbox-img"
            />

            {lightbox.index < lightbox.post.images.length - 1 && (
              <button
                type="button"
                className="insta-nav-btn insta-nav-btn--next"
                onClick={() => setLightbox((prev) => ({ ...prev, index: prev.index + 1 }))}
                aria-label="Következő kép"
              >
                <i className="bi bi-chevron-right" />
              </button>
            )}
          </div>

          <div className="gallery-lightbox-bottom" onClick={(e) => e.stopPropagation()}>
            <div className="insta-dots-row">
              {lightbox.post.images.map((imgPath, idx) => (
                <button
                  key={imgPath}
                  type="button"
                  aria-label={`${idx + 1}. kép`}
                  className={`insta-dot ${idx === lightbox.index ? 'is-active' : ''}`}
                  onClick={() => setLightbox((prev) => ({ ...prev, index: idx }))}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
