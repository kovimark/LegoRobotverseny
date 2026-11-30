import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { postQuestionnaire, getQuestionnaireByEmail } from '../services/questionnaireApi'
import { signInWithPopup } from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import '../components/SurveyModal.css'

const COMPETITION_OPTIONS = [
  { id: 'Szumó', label: 'Szumó', icon: 'bi-shield-shaded', color: 'var(--orange)' },
  { id: 'Vonalkövetés', label: 'Vonalkövetés', icon: 'bi-bezier2', color: 'var(--red)' },
  { id: 'Hegymászás', label: 'Hegymászás', icon: 'bi-triangle-half', color: 'var(--yellow)' },
  { id: 'Kosárra dobás', label: 'Kosárra dobás', icon: 'bi-dribbble', color: '#d97706' }
]

const HEAR_ABOUT_OPTIONS = [
  { id: 'Facebook', label: 'Facebook', icon: 'bi-facebook', color: '#1877F2' },
  { id: 'Instagram', label: 'Instagram', icon: 'bi-instagram', color: '#E4405F' },
  { id: 'TikTok', label: 'TikTok', icon: 'bi-tiktok', color: '#000000' },
  { id: 'YouTube', label: 'YouTube', icon: 'bi-youtube', color: '#FF0000' },
  { id: 'Kandós nyíltnap', label: 'Kandós nyíltnap', icon: 'bi-mortarboard-fill', color: '#0d6efd' },
  { id: 'Egyéb', label: 'Egyéb', icon: 'bi-chat-dots-fill', color: '#6c757d' }
]

export default function PostCompetitionSurveyPage({ user }) {
  const [userEmail, setUserEmail] = useState(user?.email || '')

  // 1-5 Ratings
  const [ratings, setRatings] = useState({
    rulesClarity: 0,
    organization: 0,
    competitionsSatisfaction: 0,
    competitionsDifficulty: 0,
    eventConduct: 0,
    recommendation: 0
  })

  // Radio button questions
  const [favoriteCompetition, setFavoriteCompetition] = useState('')
  const [hardestCompetition, setHardestCompetition] = useState('')
  const [hearAbout, setHearAbout] = useState('')
  const [customHearAbout, setCustomHearAbout] = useState('')

  const [loadingCheck, setLoadingCheck] = useState(false)
  const [alreadySubmitted, setAlreadySubmitted] = useState(false)
  const [submittedAnswers, setSubmittedAnswers] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [error, setError] = useState('')

  // Check if current user has already submitted & load previous answers if available
  useEffect(() => {
    if (user?.email) {
      const cleanEmail = user.email.trim().toLowerCase()
      setUserEmail(cleanEmail)

      const checkExisting = async () => {
        try {
          setLoadingCheck(true)
          const existing = await getQuestionnaireByEmail(cleanEmail)
          if (existing) {
            setAlreadySubmitted(true)
            if (existing.answers) {
              setSubmittedAnswers(existing.answers)
            }
          }
        } catch (err) {
          console.warn('Nem sikerült ellenőrizni a korábbi kitöltést:', err)
        } finally {
          setLoadingCheck(false)
        }
      }

      checkExisting()
    }
  }, [user])

  // Parse previously submitted answers from comma-separated string or JSON
  const parsedSubmitted = useMemo(() => {
    if (!submittedAnswers) return null
    if (typeof submittedAnswers === 'object') return submittedAnswers
    const str = String(submittedAnswers).trim()
    if (str.startsWith('{')) {
      try {
        return JSON.parse(str)
      } catch {
        // fallback
      }
    }
    const parts = str.split(',').map((p) => p.trim())
    return {
      rulesClarity: parts[0] || '–',
      organization: parts[1] || '–',
      competitionsSatisfaction: parts[2] || '–',
      competitionsDifficulty: parts[3] || '–',
      favoriteCompetition: parts[4] || '–',
      hardestCompetition: parts[5] || '–',
      eventConduct: parts[6] || '–',
      recommendation: parts[7] || '–',
      hearAbout: parts[8] || '–'
    }
  }, [submittedAnswers])

  const handleGoogleLogin = async () => {
    try {
      setError('')
      await signInWithPopup(auth, googleProvider)
    } catch (err) {
      setError(`Sikertelen bejelentkezés: ${err.message}`)
    }
  }

  const handleRatingChange = (field, score) => {
    setRatings((prev) => ({ ...prev, [field]: score }))
  }

  // All 9 questions are mandatory, with comma-validation on custom 'Egyéb'
  const hasCommaInCustom = hearAbout === 'Egyéb' && customHearAbout.includes(',')
  const isCustomValid = hearAbout !== 'Egyéb' || (customHearAbout.trim().length > 0 && !hasCommaInCustom)

  const isFormComplete =
    userEmail.trim().length > 0 &&
    ratings.rulesClarity > 0 &&
    ratings.organization > 0 &&
    ratings.competitionsSatisfaction > 0 &&
    ratings.competitionsDifficulty > 0 &&
    favoriteCompetition !== '' &&
    hardestCompetition !== '' &&
    ratings.eventConduct > 0 &&
    ratings.recommendation > 0 &&
    hearAbout !== '' &&
    isCustomValid

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isFormComplete || submitting) return

    if (hearAbout === 'Egyéb' && customHearAbout.includes(',')) {
      setError('Az "Egyéb" mező nem tartalmazhat vesszőt!')
      return
    }

    try {
      setSubmitting(true)
      setError('')

      // Közvetlenül beküldés előtt ellenőrizzük, hogy nem rögzítették-e már
      const existing = await getQuestionnaireByEmail(userEmail)
      if (existing) {
        setAlreadySubmitted(true)
        if (existing.answers) {
          setSubmittedAnswers(existing.answers)
        }
        setError('Ezzel az e-mail-címmel korábban már beküldték a kérdőívet!')
        return
      }

      const finalHearAbout =
        hearAbout === 'Egyéb'
          ? `Egyéb: ${customHearAbout.trim().replace(/,/g, '')}`
          : hearAbout

      // A válaszokat vesszővel elválasztva küldjük el a kérésnek megfelelően
      const answersString = [
        ratings.rulesClarity,
        ratings.organization,
        ratings.competitionsSatisfaction,
        ratings.competitionsDifficulty,
        favoriteCompetition,
        hardestCompetition,
        ratings.eventConduct,
        ratings.recommendation,
        finalHearAbout
      ].join(',')

      await postQuestionnaire({
        email: userEmail.trim().toLowerCase(),
        answers: answersString
      })

      setSubmitSuccess(true)
    } catch (err) {
      setError(err.message || 'Hiba történt a kérdőív beküldésekor. Kérjük, próbáld újra!')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container py-4 my-2" style={{ maxWidth: '820px' }}>
      <div className="modal-content shadow-lg border-0 rounded-4 overflow-hidden bg-white text-dark">
        {/* Fejléc */}
        <div className="modal-header bg-light border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-primary p-2 fs-6">
              <i className="bi bi-ui-checks me-1" />
              Visszajelző Kérdőív
            </span>
            <span className="small text-muted fw-bold">Brickathlon Robotverseny</span>
          </div>
        </div>

        <div className="modal-body p-4">
          <div className="mb-4">
            <h1 className="h4 fw-bold text-dark mb-1">Verseny utáni értékelő kérdőív</h1>
            <p className="text-muted small mb-0">
              Köszönjük a részvételt a Brickathlon robotversenyen! Kérjük, oszd meg velünk a véleményedet az alábbi kérdések megválaszolásával, hogy a jövő évi versenyt még színvonalasabbá és élvezetesebbé tehessük számotokra.
            </p>
          </div>

          {!user ? (
            <div className="text-center py-4">
              <div className="mb-3 text-warning">
                <i className="bi bi-shield-lock display-4" />
              </div>
              <h2 className="h5 fw-bold mb-2">Bejelentkezés szükséges a kitöltéshez</h2>
              <p className="text-muted small mb-4 mx-auto" style={{ maxWidth: '500px' }}>
                A kérdőív beküldéséhez kérjük, jelentkezz be a Google-fiókoddal.
              </p>
              {error && <div className="alert alert-danger py-2 small mb-3">{error}</div>}
              <button
                type="button"
                className="btn btn-primary px-4 py-2 fw-bold"
                onClick={handleGoogleLogin}
              >
                <i className="bi bi-google me-2" />
                Google bejelentkezés
              </button>
            </div>
          ) : loadingCheck ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-3" role="status" />
              <div className="text-muted">Korábbi kitöltés ellenőrzése...</div>
            </div>
          ) : submitSuccess ? (
            <div className="text-center py-5">
              <div className="mb-3">
                <i className="bi bi-check-circle-fill text-success display-3" />
              </div>
              <h2 className="h4 fw-bold mb-2">Köszönjük az értékes visszajelzésedet!</h2>
              <p className="text-muted small mb-4 mx-auto" style={{ maxWidth: '520px' }}>
                A válaszaidat sikeresen rögzítettük a rendszerben. Köszönjük, hogy időt szántál a kérdőív kitöltésére!
              </p>
              <div className="d-flex justify-content-center gap-2">
                <Link to="/" className="btn btn-primary px-4 py-2 fw-bold">
                  Vissza a főoldalra
                </Link>
                <Link to="/allasok" className="btn btn-outline-secondary px-4 py-2">
                  Eredmények megtekintése
                </Link>
              </div>
            </div>
          ) : alreadySubmitted ? (
            <div className="py-3">
              <div className="alert alert-info border-0 shadow-sm d-flex align-items-center gap-3 p-3 rounded-3 text-start mb-4">
                <i className="bi bi-check2-all fs-2 text-primary flex-shrink-0" />
                <div>
                  <strong className="d-block mb-1">Már beküldted a kérdőívet!</strong>
                  <div className="small">
                    Ezzel az e-mail-címmel (<strong>{userEmail}</strong>) korábban már rögzítettük a válaszaidat. Köszönjük a segítségedet!
                  </div>
                </div>
              </div>

              {parsedSubmitted && (
                <div className="card border rounded-3 p-3 mb-4 bg-light text-start shadow-sm">
                  <div className="fw-bold mb-2 text-dark d-flex align-items-center gap-2">
                    <i className="bi bi-list-check text-primary" />
                    Korábban leadott értékeléseid:
                  </div>
                  <div className="table-responsive">
                    <table className="table table-sm table-bordered bg-white mb-0 small">
                      <tbody>
                        <tr><td>1. Szabálykönyv egyértelműsége</td><td className="text-center font-monospace fw-bold">{parsedSubmitted.rulesClarity} / 5</td></tr>
                        <tr><td>2. Szervezéssel való elégedettség</td><td className="text-center font-monospace fw-bold">{parsedSubmitted.organization} / 5</td></tr>
                        <tr><td>3. Négy versenyszámmal való elégedettség</td><td className="text-center font-monospace fw-bold">{parsedSubmitted.competitionsSatisfaction} / 5</td></tr>
                        <tr><td>4. Versenyszámok nehézsége</td><td className="text-center font-monospace fw-bold">{parsedSubmitted.competitionsDifficulty} / 5</td></tr>
                        <tr><td>5. Kedvenc versenyszám</td><td className="text-center fw-bold text-primary">{parsedSubmitted.favoriteCompetition}</td></tr>
                        <tr><td>6. Legnehezebb versenyszám</td><td className="text-center fw-bold text-danger">{parsedSubmitted.hardestCompetition}</td></tr>
                        <tr><td>7. Lebonyolítás minősége</td><td className="text-center font-monospace fw-bold">{parsedSubmitted.eventConduct} / 5</td></tr>
                        <tr><td>8. Ajánlaná másnak a versenyt</td><td className="text-center font-monospace fw-bold">{parsedSubmitted.recommendation} / 5</td></tr>
                        <tr><td>9. Hol hallottál a Brickathlonról?</td><td className="text-center fw-bold text-primary">{parsedSubmitted.hearAbout}</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="text-center">
                <Link to="/" className="btn btn-primary px-4 py-2 fw-bold">
                  Vissza a főoldalra
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="alert alert-light border d-flex align-items-center gap-2 mb-3 p-3 rounded-3 text-muted small">
                <i className="bi bi-info-circle-fill text-primary fs-5 flex-shrink-0" />
                <span>
                  A kérdőív minden kérdésére <strong>kötelező válaszolni</strong>.
                </span>
              </div>

              {error && <div className="alert alert-danger py-2 small mb-3">{error}</div>}

              {/* Kitöltő e-mail-címe */}
              <div className="p-3 bg-light rounded-3 border mb-3 d-flex align-items-center justify-content-between">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-person-check-fill fs-5 text-primary" />
                  <div>
                    <span className="small text-muted d-block">Bejelentkezett fiók:</span>
                    <strong className="text-dark">{userEmail}</strong>
                  </div>
                </div>
              </div>

              {/* Kérdések listája */}
              <div className="d-flex flex-column gap-3 mb-4">
                {/* Q1: Szabálykönyv */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-1 text-dark">
                    1. Mennyire volt egyértelmű a szabálykönyv? <span className="text-danger">*</span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top mt-2">
                    <span className="small text-muted">1 = Egyáltalán nem</span>
                    <div className="d-flex gap-2">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          type="button"
                          key={score}
                          className={`btn btn-sm ${ratings.rulesClarity === score ? 'btn-primary' : 'btn-outline-secondary'} rating-score-btn`}
                          onClick={() => handleRatingChange('rulesClarity', score)}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                    <span className="small text-muted">5 = Teljes mértékben</span>
                  </div>
                </div>

                {/* Q2: Szervezés */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-1 text-dark">
                    2. Mennyire vagy elégedett a szervezéssel? <span className="text-danger">*</span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top mt-2">
                    <span className="small text-muted">1 = Egyáltalán nem</span>
                    <div className="d-flex gap-2">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          type="button"
                          key={score}
                          className={`btn btn-sm ${ratings.organization === score ? 'btn-primary' : 'btn-outline-secondary'} rating-score-btn`}
                          onClick={() => handleRatingChange('organization', score)}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                    <span className="small text-muted">5 = Teljes mértékben</span>
                  </div>
                </div>

                {/* Q3: Versenyszámok elégedettség */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-1 text-dark">
                    3. Mennyire vagy elégedett a négy versenyszámmal? <span className="text-danger">*</span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top mt-2">
                    <span className="small text-muted">1 = Egyáltalán nem</span>
                    <div className="d-flex gap-2">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          type="button"
                          key={score}
                          className={`btn btn-sm ${ratings.competitionsSatisfaction === score ? 'btn-primary' : 'btn-outline-secondary'} rating-score-btn`}
                          onClick={() => handleRatingChange('competitionsSatisfaction', score)}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                    <span className="small text-muted">5 = Teljes mértékben</span>
                  </div>
                </div>

                {/* Q4: Mennyire voltak nehezek a versenyszámok */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-1 text-dark">
                    4. Mennyire voltak nehezek a versenyszámok? <span className="text-danger">*</span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top mt-2">
                    <span className="small text-muted">1 = Nagyon könnyűek</span>
                    <div className="d-flex gap-2">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          type="button"
                          key={score}
                          className={`btn btn-sm ${ratings.competitionsDifficulty === score ? 'btn-primary' : 'btn-outline-secondary'} rating-score-btn`}
                          onClick={() => handleRatingChange('competitionsDifficulty', score)}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                    <span className="small text-muted">5 = Nagyon nehezek</span>
                  </div>
                </div>

                {/* Q5: Melyik versenyszám tetszett a legjobban (Radio buttons) */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-2 text-dark">
                    5. Melyik versenyszám tetszett a legjobban? <span className="text-danger">*</span>
                  </div>
                  <div className="row g-2">
                    {COMPETITION_OPTIONS.map((opt) => (
                      <div className="col-12 col-sm-6" key={`fav-${opt.id}`}>
                        <label
                          className={`p-2 px-3 rounded-3 border d-flex align-items-center gap-2 cursor-pointer w-100 ${
                            favoriteCompetition === opt.id ? 'bg-white border-primary shadow-sm text-primary fw-bold' : 'bg-white text-dark'
                          }`}
                          style={{ cursor: 'pointer' }}
                        >
                          <input
                            type="radio"
                            name="favoriteCompetition"
                            value={opt.id}
                            checked={favoriteCompetition === opt.id}
                            onChange={(e) => setFavoriteCompetition(e.target.value)}
                            className="form-check-input mt-0"
                            required
                          />
                          <i className={`bi ${opt.icon}`} style={{ color: opt.color }} />
                          <span>{opt.label}</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Q6: Melyik versenyszám volt a legnehezebb (Radio buttons) */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-2 text-dark">
                    6. Melyik versenyszám volt a legnehezebb? <span className="text-danger">*</span>
                  </div>
                  <div className="row g-2">
                    {COMPETITION_OPTIONS.map((opt) => (
                      <div className="col-12 col-sm-6" key={`hard-${opt.id}`}>
                        <label
                          className={`p-2 px-3 rounded-3 border d-flex align-items-center gap-2 cursor-pointer w-100 ${
                            hardestCompetition === opt.id ? 'bg-white border-danger shadow-sm text-danger fw-bold' : 'bg-white text-dark'
                          }`}
                          style={{ cursor: 'pointer' }}
                        >
                          <input
                            type="radio"
                            name="hardestCompetition"
                            value={opt.id}
                            checked={hardestCompetition === opt.id}
                            onChange={(e) => setHardestCompetition(e.target.value)}
                            className="form-check-input mt-0"
                            required
                          />
                          <i className={`bi ${opt.icon}`} style={{ color: opt.color }} />
                          <span>{opt.label}</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Q7: Lebonyolítás */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-1 text-dark">
                    7. Mennyire tetszett a lebonyolítás? <span className="text-danger">*</span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top mt-2">
                    <span className="small text-muted">1 = Egyáltalán nem</span>
                    <div className="d-flex gap-2">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          type="button"
                          key={score}
                          className={`btn btn-sm ${ratings.eventConduct === score ? 'btn-primary' : 'btn-outline-secondary'} rating-score-btn`}
                          onClick={() => handleRatingChange('eventConduct', score)}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                    <span className="small text-muted">5 = Teljes mértékben</span>
                  </div>
                </div>

                {/* Q8: Ajánlás */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-1 text-dark">
                    8. Mennyire ajánlanád másnak a Brickathlont? <span className="text-danger">*</span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top mt-2">
                    <span className="small text-muted">1 = Egyáltalán nem</span>
                    <div className="d-flex gap-2">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          type="button"
                          key={score}
                          className={`btn btn-sm ${ratings.recommendation === score ? 'btn-primary' : 'btn-outline-secondary'} rating-score-btn`}
                          onClick={() => handleRatingChange('recommendation', score)}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                    <span className="small text-muted">5 = Biztosan ajánlanám</span>
                  </div>
                </div>

                {/* Q9: Hol hallottál a Brickathlonról? (Radio buttons) */}
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold mb-2 text-dark">
                    9. Hol hallottál a Brickathlonról? <span className="text-danger">*</span>
                  </div>
                  <div className="row g-2">
                    {HEAR_ABOUT_OPTIONS.map((opt) => (
                      <div className="col-12 col-sm-6" key={`hear-${opt.id}`}>
                        <label
                          className={`p-2 px-3 rounded-3 border d-flex align-items-center gap-2 cursor-pointer w-100 ${
                            hearAbout === opt.id ? 'bg-white border-primary shadow-sm text-primary fw-bold' : 'bg-white text-dark'
                          }`}
                          style={{ cursor: 'pointer' }}
                        >
                          <input
                            type="radio"
                            name="hearAbout"
                            value={opt.id}
                            checked={hearAbout === opt.id}
                            onChange={(e) => {
                              setHearAbout(e.target.value)
                              setError('')
                            }}
                            className="form-check-input mt-0"
                            required
                          />
                          <i className={`bi ${opt.icon}`} style={{ color: opt.color }} />
                          <span>{opt.label}</span>
                        </label>
                      </div>
                    ))}
                  </div>

                  {hearAbout === 'Egyéb' && (
                    <div className="mt-3 pt-2 border-top">
                      <label htmlFor="customHearAbout" className="form-label small fw-bold mb-1 text-dark">
                        Pár szavas válasz: <span className="text-danger">*</span>
                      </label>
                      <input
                        id="customHearAbout"
                        type="text"
                        className={`form-control form-control-sm ${customHearAbout.includes(',') ? 'is-invalid' : ''}`}
                        placeholder="pl. iskolai hirdetőtábla, barátomtól..."
                        maxLength={50}
                        value={customHearAbout}
                        onChange={(e) => {
                          setCustomHearAbout(e.target.value)
                          if (e.target.value.includes(',')) {
                            setError('A válasz nem tartalmazhat vesszőt!')
                          } else {
                            setError('')
                          }
                        }}
                        required
                      />
                      {customHearAbout.includes(',') ? (
                        <div className="text-danger small mt-1">
                          <i className="bi bi-exclamation-triangle-fill me-1" />
                          A válasz nem tartalmazhat vesszőt ( , )! Kérjük, töröld ki belőle a vesszőt.
                        </div>
                      ) : (
                        <div className="form-text small text-muted">
                          Kérjük, ne használj vesszőt a szövegben.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Beküldés sáv */}
              <div className="d-flex flex-wrap justify-content-between align-items-center border-top pt-3 gap-2">
                <div className="small text-muted">
                  {!isFormComplete ? (
                    'Kérjük, válaszolj minden kérdésre a beküldéshez.'
                  ) : (
                    <span className="text-success fw-semibold">
                      <i className="bi bi-check-circle-fill me-1" />
                      Minden kérdés megválaszolva, beküldésre kész!
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  className="btn btn-success px-4 py-2 fw-bold"
                  disabled={!isFormComplete || submitting}
                >
                  {submitting ? 'Beküldés...' : 'Kérdőív beküldése'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
