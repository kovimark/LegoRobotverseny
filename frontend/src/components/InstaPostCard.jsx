import React, { useEffect, useRef, useState } from 'react'
import { INSTAGRAM_PROFILE_URL } from '../data/galleryPosts'
import './InstaPostCard.css'

export default function InstaPostCard({ post, onOpenLightbox }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [loadedSrc, setLoadedSrc] = useState('')
  const [copied, setCopied] = useState(false)
  const touchStartX = useRef(null)

  const total = post.images.length
  const currentSrc = post.images[activeIndex] || ''
  const isLoaded = loadedSrc === currentSrc

  // Csak a következő képet előtöltjük halkan lapozás után a gyorsabb váltásért
  useEffect(() => {
    if (activeIndex + 1 < total) {
      const nextImg = new Image()
      nextImg.src = post.images[activeIndex + 1]
    }
  }, [activeIndex, post.images, total])

  const goPrev = () => {
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : prev))
  }

  const goNext = () => {
    setActiveIndex((prev) => (prev < total - 1 ? prev + 1 : prev))
  }

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX
    }
  }

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || !e.changedTouches || e.changedTouches.length === 0) {
      return
    }
    const deltaX = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(deltaX) < 40) return
    if (deltaX < 0) {
      goNext()
    } else {
      goPrev()
    }
  }

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/kepek#${post.id}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <article id={post.id} className="insta-post-card">
      {/* Instagram-szerű fejléc */}
      <header className="insta-post-header">
        <a
          href={INSTAGRAM_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="insta-post-author text-decoration-none"
        >
          <div className="insta-avatar-ring" aria-hidden="true">
            <div className="insta-avatar-inner">
              <img src="/Images/Logokicsi.png" alt="" />
            </div>
          </div>
          <div className="insta-author-meta">
            <div className="insta-author-handle">
              <span>{post.handle}</span>
              <i className="bi bi-patch-check-fill insta-verified-icon" aria-hidden="true" />
            </div>
            <div className="insta-author-sub">{post.location}</div>
          </div>
        </a>
      </header>

      {/* Lapozható képnézegető */}
      <div
        className="insta-media-stage"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {!isLoaded && (
          <div className="insta-media-loader" aria-hidden="true">
            <div className="spinner-border spinner-border-sm text-light" role="status" />
          </div>
        )}

        <img
          key={currentSrc}
          src={currentSrc}
          alt={`${post.title} – ${activeIndex + 1}. kép`}
          loading="lazy"
          decoding="async"
          className={`insta-media-img ${isLoaded ? 'is-loaded' : ''}`}
          onLoad={() => setLoadedSrc(currentSrc)}
          onClick={() => onOpenLightbox?.(post, activeIndex)}
        />

        <button
          type="button"
          className="insta-zoom-btn"
          onClick={() => onOpenLightbox?.(post, activeIndex)}
          aria-label="Teljes képernyős megtekintés"
          title="Teljes képernyő"
        >
          <i className="bi bi-arrows-fullscreen" />
        </button>

        <span className="insta-slide-counter" aria-live="polite">
          {activeIndex + 1} / {total}
        </span>

        {activeIndex > 0 && (
          <button
            type="button"
            className="insta-nav-btn insta-nav-btn--prev"
            onClick={goPrev}
            aria-label="Előző kép"
          >
            <i className="bi bi-chevron-left" />
          </button>
        )}

        {activeIndex < total - 1 && (
          <button
            type="button"
            className="insta-nav-btn insta-nav-btn--next"
            onClick={goNext}
            aria-label="Következő kép"
          >
            <i className="bi bi-chevron-right" />
          </button>
        )}
      </div>

      {/* Lapozó pontok */}
      <div className="insta-dots-row" role="tablist" aria-label={`${post.title} képek`}>
        {post.images.map((imgPath, idx) => (
          <button
            key={imgPath}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            aria-label={`${idx + 1}. kép`}
            className={`insta-dot ${idx === activeIndex ? 'is-active' : ''}`}
            onClick={() => setActiveIndex(idx)}
          />
        ))}
      </div>

      {/* Instagram akció sáv */}
      <div className="insta-actions-bar">
        <div className="insta-actions-left">
          <button
            type="button"
            className="insta-icon-btn"
            onClick={handleCopyLink}
            aria-label="Poszt linkjének másolása"
            title="Link másolása"
          >
            <i className={`bi ${copied ? 'bi-check2 text-success' : 'bi-send'}`} />
            {copied && <span className="insta-icon-btn-label text-success">Másolva</span>}
          </button>

          <button
            type="button"
            className="insta-icon-btn"
            onClick={() => onOpenLightbox?.(post, activeIndex)}
            aria-label="Kép nagyítása"
            title="Nagyítás"
          >
            <i className="bi bi-zoom-in" />
          </button>
        </div>

        <div className="insta-actions-right">
          <a
            href={currentSrc}
            download
            className="insta-icon-btn"
            aria-label="Aktuális kép letöltése"
            title="Aktuális kép letöltése"
          >
            <i className="bi bi-download" />
          </a>
          <a
            href={INSTAGRAM_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="insta-icon-btn"
            aria-label="Brickathlon Instagram"
            title="Brickathlon Instagram"
          >
            <i className="bi bi-instagram" />
          </a>
        </div>
      </div>

      {/* Lábléc adatok (leírás nélkül) */}
      <div className="insta-caption-body">
        <div className="insta-caption-meta">
          <span>
            <i className="bi bi-images me-1" />
            {total} kép a sorozatban
          </span>
          <span>{post.date}</span>
        </div>
      </div>
    </article>
  )
}
