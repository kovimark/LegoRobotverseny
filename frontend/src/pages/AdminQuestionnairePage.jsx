import React, { useEffect, useState, useMemo } from 'react'
import { getAllQuestionnaires, deleteQuestionnaire } from '../services/questionnaireApi'
import ConfirmModal from '../components/ConfirmModal'
import FloatingFeedback from '../components/FloatingFeedback'

const COMPETITION_NAMES = ['Szumó', 'Vonalkövetés', 'Hegymászás', 'Kosárra dobás']
const HEAR_ABOUT_SOURCES = ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'Kandós nyíltnap', 'Egyéb']

export default function AdminQuestionnairePage() {
  const [questionnaires, setQuestionnaires] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedResponse, setSelectedResponse] = useState(null)
  const [deleteCandidate, setDeleteCandidate] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getAllQuestionnaires()
      setQuestionnaires(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Nem sikerült betölteni a kérdőíveket.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Parse answers safely from JSON string or comma-separated string
  const parsedItems = useMemo(() => {
    return questionnaires.map((item) => {
      let parsed = {}
      if (item.answers) {
        if (typeof item.answers === 'object') {
          parsed = item.answers
        } else {
          const str = String(item.answers).trim()
          if (str.startsWith('{')) {
            try {
              parsed = JSON.parse(str)
            } catch (e) {
              console.warn('Nem sikerült JSON-ként feldolgozni a választ:', item.answers, e)
            }
          } else {
            // Vesszővel elválasztott formátum:
            // 0: rulesClarity
            // 1: organization
            // 2: competitionsSatisfaction
            // 3: competitionsDifficulty
            // 4: favoriteCompetition
            // 5: hardestCompetition
            // 6: eventConduct
            // 7: recommendation
            // 8: hearAbout
            // 9: feedback (ha van)
            const parts = str.split(',').map((p) => p.trim())
            parsed = {
              rulesClarity: parts[0] || '',
              organization: parts[1] || '',
              competitionsSatisfaction: parts[2] || '',
              competitionsDifficulty: parts[3] || '',
              favoriteCompetition: parts[4] || '',
              hardestCompetition: parts[5] || '',
              eventConduct: parts[6] || '',
              recommendation: parts[7] || '',
              hearAbout: parts[8] || '',
              feedback: parts[9] || ''
            }
          }
        }
      }
      return {
        id: item.id,
        email: item.email || '',
        name: parsed.name || '',
        teamName: parsed.teamName || '',
        submittedAt: parsed.submittedAt || null,
        rulesClarity: Number(parsed.rulesClarity) || 0,
        organization: Number(parsed.organization) || 0,
        competitionsSatisfaction: Number(parsed.competitionsSatisfaction) || 0,
        competitionsDifficulty: Number(parsed.competitionsDifficulty) || 0,
        favoriteCompetition: parsed.favoriteCompetition || '–',
        hardestCompetition: parsed.hardestCompetition || '–',
        eventConduct: Number(parsed.eventConduct) || 0,
        recommendation: Number(parsed.recommendation) || 0,
        hearAbout: parsed.hearAbout || '–',
        feedback: parsed.feedback || '',
        rawAnswers: typeof item.answers === 'string' ? item.answers : JSON.stringify(item.answers)
      }
    })
  }, [questionnaires])

  // Filtered by search
  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return parsedItems
    const term = searchTerm.trim().toLowerCase()
    return parsedItems.filter(
      (item) =>
        item.email.toLowerCase().includes(term) ||
        item.name.toLowerCase().includes(term) ||
        item.teamName.toLowerCase().includes(term) ||
        item.feedback.toLowerCase().includes(term) ||
        item.favoriteCompetition.toLowerCase().includes(term) ||
        item.hardestCompetition.toLowerCase().includes(term) ||
        item.hearAbout.toLowerCase().includes(term)
    )
  }, [parsedItems, searchTerm])

  // Computed statistics
  const stats = useMemo(() => {
    const total = parsedItems.length
    if (total === 0) {
      return {
        total: 0,
        avgRules: 0,
        avgOrg: 0,
        avgCompSat: 0,
        avgCompDiff: 0,
        avgConduct: 0,
        avgRec: 0,
        favoriteCounts: {},
        hardestCounts: {},
        hearAboutCounts: {}
      }
    }

    const sum = parsedItems.reduce(
      (acc, item) => ({
        rules: acc.rules + item.rulesClarity,
        org: acc.org + item.organization,
        compSat: acc.compSat + item.competitionsSatisfaction,
        compDiff: acc.compDiff + item.competitionsDifficulty,
        conduct: acc.conduct + item.eventConduct,
        rec: acc.rec + item.recommendation
      }),
      { rules: 0, org: 0, compSat: 0, compDiff: 0, conduct: 0, rec: 0 }
    )

    const favoriteCounts = {}
    const hardestCounts = {}
    COMPETITION_NAMES.forEach((name) => {
      favoriteCounts[name] = 0
      hardestCounts[name] = 0
    })

    const hearAboutCounts = {}
    HEAR_ABOUT_SOURCES.forEach((source) => {
      hearAboutCounts[source] = 0
    })

    parsedItems.forEach((item) => {
      if (item.favoriteCompetition && favoriteCounts[item.favoriteCompetition] !== undefined) {
        favoriteCounts[item.favoriteCompetition]++
      }
      if (item.hardestCompetition && hardestCounts[item.hardestCompetition] !== undefined) {
        hardestCounts[item.hardestCompetition]++
      }
      if (item.hearAbout && item.hearAbout !== '–') {
        if (item.hearAbout.startsWith('Egyéb')) {
          hearAboutCounts['Egyéb']++
        } else if (hearAboutCounts[item.hearAbout] !== undefined) {
          hearAboutCounts[item.hearAbout]++
        } else {
          hearAboutCounts['Egyéb']++
        }
      }
    })

    return {
      total,
      avgRules: (sum.rules / total).toFixed(2),
      avgOrg: (sum.org / total).toFixed(2),
      avgCompSat: (sum.compSat / total).toFixed(2),
      avgCompDiff: (sum.compDiff / total).toFixed(2),
      avgConduct: (sum.conduct / total).toFixed(2),
      avgRec: (sum.rec / total).toFixed(2),
      favoriteCounts,
      hardestCounts,
      hearAboutCounts
    }
  }, [parsedItems])

  const handleDeleteConfirm = async () => {
    if (!deleteCandidate) return
    try {
      setDeleting(true)
      await deleteQuestionnaire(deleteCandidate.id)
      setQuestionnaires((prev) => prev.filter((q) => q.id !== deleteCandidate.id))
      setFeedback({ type: 'success', text: 'A kérdőív kitöltés sikeresen törölve lett.' })
      setDeleteCandidate(null)
      if (selectedResponse && selectedResponse.id === deleteCandidate.id) {
        setSelectedResponse(null)
      }
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message || 'Hiba történt a törlés során.' })
    } finally {
      setDeleting(false)
    }
  }

  // Export to CSV
  const handleExportCsv = () => {
    if (parsedItems.length === 0) return

    const headers = [
      'ID',
      'E-mail',
      'Név',
      'Csapat',
      'Szabálykönyv (1-5)',
      'Szervezés (1-5)',
      'Versenyszámok elégedettség (1-5)',
      'Versenyszámok nehézsége (1-5)',
      'Kedvenc versenyszám',
      'Legnehezebb versenyszám',
      'Lebonyolítás (1-5)',
      'Ajánlás (1-5)',
      'Hol hallott a versenyről',
      'Észrevétel, vélemény',
      'Beküldve'
    ]

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""'
      const str = String(val).replace(/"/g, '""')
      return `"${str}"`
    }

    const rows = parsedItems.map((item) => [
      item.id,
      escapeCsv(item.email),
      escapeCsv(item.name),
      escapeCsv(item.teamName),
      item.rulesClarity,
      item.organization,
      item.competitionsSatisfaction,
      item.competitionsDifficulty,
      escapeCsv(item.favoriteCompetition),
      escapeCsv(item.hardestCompetition),
      item.eventConduct,
      item.recommendation,
      escapeCsv(item.hearAbout),
      escapeCsv(item.feedback),
      item.submittedAt ? new Date(item.submittedAt).toLocaleString('hu-HU') : '–'
    ])

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `brickathlon_kerdoivek_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <main className="container-fluid container-xl py-4">
      <FloatingFeedback message={feedback} onClose={() => setFeedback(null)} />

      {/* Címsor */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <span className="home-kicker">Adminisztráció</span>
          <h1 className="h3 fw-bold mb-1">
            <i className="bi bi-ui-checks-grid text-primary me-2" />
            Kérdőívek és értékelési statisztikák
          </h1>
          <p className="text-muted small mb-0">
            A verseny után beérkezett csapatvisszajelzések, értékelések és statisztikai elemzések.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
            onClick={loadData}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? 'spin' : ''}`} />
            Frissítés
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
            onClick={handleExportCsv}
            disabled={parsedItems.length === 0}
          >
            <i className="bi bi-file-earmark-spreadsheet me-1" />
            CSV Exportálás
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-4">{error}</div>}

      {/* KPI Kártyák */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-md-4 col-xl-2">
          <div className="p-3 bg-white border rounded-4 shadow-sm h-100">
            <div className="text-muted small fw-semibold">Összes kitöltés</div>
            <div className="fs-2 fw-bold text-dark font-monospace mt-1">{stats.total}</div>
            <div className="small text-muted">beérkezett válasz</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-4 col-xl-2">
          <div className="p-3 bg-white border rounded-4 shadow-sm h-100">
            <div className="text-muted small fw-semibold">Lebonyolítás</div>
            <div className="fs-2 fw-bold text-success font-monospace mt-1">{stats.avgConduct} <span className="fs-6 fw-normal text-muted">/ 5</span></div>
            <div className="small text-muted">átlagos értékelés</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-4 col-xl-2">
          <div className="p-3 bg-white border rounded-4 shadow-sm h-100">
            <div className="text-muted small fw-semibold">Szervezés</div>
            <div className="fs-2 fw-bold text-primary font-monospace mt-1">{stats.avgOrg} <span className="fs-6 fw-normal text-muted">/ 5</span></div>
            <div className="small text-muted">átlagos értékelés</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-4 col-xl-2">
          <div className="p-3 bg-white border rounded-4 shadow-sm h-100">
            <div className="text-muted small fw-semibold">Szabálykönyv</div>
            <div className="fs-2 fw-bold text-info font-monospace mt-1">{stats.avgRules} <span className="fs-6 fw-normal text-muted">/ 5</span></div>
            <div className="small text-muted">egyértelműségi átlag</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-4 col-xl-2">
          <div className="p-3 bg-white border rounded-4 shadow-sm h-100">
            <div className="text-muted small fw-semibold">Nehézség</div>
            <div className="fs-2 fw-bold text-warning font-monospace mt-1" style={{ color: '#d97706' }}>{stats.avgCompDiff} <span className="fs-6 fw-normal text-muted">/ 5</span></div>
            <div className="small text-muted">versenyszámok nehézsége</div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-md-4 col-xl-2">
          <div className="p-3 bg-white border rounded-4 shadow-sm h-100">
            <div className="text-muted small fw-semibold">Ajánlás</div>
            <div className="fs-2 fw-bold text-danger font-monospace mt-1">{stats.avgRec} <span className="fs-6 fw-normal text-muted">/ 5</span></div>
            <div className="small text-muted">ajánlási hajlandóság</div>
          </div>
        </div>
      </div>

      {/* Részletes statisztikai sávok és diagramok */}
      {stats.total > 0 && (
        <div className="row g-3 mb-4">
          {/* Értékelési átlagok sávjai */}
          <div className="col-12 col-lg-6">
            <div className="p-4 bg-white border rounded-4 shadow-sm h-100">
              <h2 className="h6 fw-bold mb-3 text-dark d-flex align-items-center gap-2">
                <i className="bi bi-bar-chart-fill text-primary" />
                Átlagos értékelési pontszámok (1–5 skála)
              </h2>

              <div className="d-flex flex-column gap-3 mt-2">
                <div>
                  <div className="d-flex justify-content-between small fw-bold mb-1">
                    <span>Szabálykönyv egyértelműsége</span>
                    <span className="font-monospace text-primary">{stats.avgRules} / 5</span>
                  </div>
                  <div className="progress" style={{ height: '10px' }}>
                    <div className="progress-bar bg-info" style={{ width: `${(stats.avgRules / 5) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small fw-bold mb-1">
                    <span>Szervezéssel való elégedettség</span>
                    <span className="font-monospace text-primary">{stats.avgOrg} / 5</span>
                  </div>
                  <div className="progress" style={{ height: '10px' }}>
                    <div className="progress-bar bg-primary" style={{ width: `${(stats.avgOrg / 5) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small fw-bold mb-1">
                    <span>Versenyszámokkal való elégedettség</span>
                    <span className="font-monospace text-primary">{stats.avgCompSat} / 5</span>
                  </div>
                  <div className="progress" style={{ height: '10px' }}>
                    <div className="progress-bar bg-success" style={{ width: `${(stats.avgCompSat / 5) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small fw-bold mb-1">
                    <span>Versenyszámok nehézsége (1: könnyű, 5: nehéz)</span>
                    <span className="font-monospace text-primary">{stats.avgCompDiff} / 5</span>
                  </div>
                  <div className="progress" style={{ height: '10px' }}>
                    <div className="progress-bar bg-warning" style={{ width: `${(stats.avgCompDiff / 5) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small fw-bold mb-1">
                    <span>Lebonyolítás minősége</span>
                    <span className="font-monospace text-primary">{stats.avgConduct} / 5</span>
                  </div>
                  <div className="progress" style={{ height: '10px' }}>
                    <div className="progress-bar bg-success" style={{ width: `${(stats.avgConduct / 5) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small fw-bold mb-1">
                    <span>Ajánlaná másoknak</span>
                    <span className="font-monospace text-primary">{stats.avgRec} / 5</span>
                  </div>
                  <div className="progress" style={{ height: '10px' }}>
                    <div className="progress-bar bg-danger" style={{ width: `${(stats.avgRec / 5) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Kedvenc és legnehezebb versenyszámok eloszlása */}
          <div className="col-12 col-lg-6">
            <div className="p-4 bg-white border rounded-4 shadow-sm h-100 d-flex flex-column justify-content-between">
              <div>
                <h2 className="h6 fw-bold mb-3 text-dark d-flex align-items-center gap-2">
                  <i className="bi bi-trophy-fill text-warning" />
                  Melyik versenyszám tetszett a legjobban?
                </h2>
                <div className="row g-2 mb-4">
                  {COMPETITION_NAMES.map((name) => {
                    const count = stats.favoriteCounts[name] || 0
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
                    return (
                      <div className="col-6" key={`fav-stat-${name}`}>
                        <div className="p-2 border rounded-3 bg-light">
                          <div className="d-flex justify-content-between small fw-semibold">
                            <span>{name}</span>
                            <span className="text-primary fw-bold">{count} ({pct}%)</span>
                          </div>
                          <div className="progress mt-1" style={{ height: '6px' }}>
                            <div className="progress-bar bg-primary" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <h2 className="h6 fw-bold mb-3 text-dark d-flex align-items-center gap-2">
                  <i className="bi bi-lightning-charge-fill text-danger" />
                  Melyik versenyszám volt a legnehezebb?
                </h2>
                <div className="row g-2">
                  {COMPETITION_NAMES.map((name) => {
                    const count = stats.hardestCounts[name] || 0
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
                    return (
                      <div className="col-6" key={`hard-stat-${name}`}>
                        <div className="p-2 border rounded-3 bg-light">
                          <div className="d-flex justify-content-between small fw-semibold">
                            <span>{name}</span>
                            <span className="text-danger fw-bold">{count} ({pct}%)</span>
                          </div>
                          <div className="progress mt-1" style={{ height: '6px' }}>
                            <div className="progress-bar bg-danger" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Honnan hallottak a Brickathlonról */}
          <div className="col-12">
            <div className="p-4 bg-white border rounded-4 shadow-sm">
              <h2 className="h6 fw-bold mb-3 text-dark d-flex align-items-center gap-2">
                <i className="bi bi-megaphone-fill text-primary" />
                Hol hallottak a Brickathlonról?
              </h2>
              <div className="row g-2">
                {HEAR_ABOUT_SOURCES.map((source) => {
                  const count = stats.hearAboutCounts[source] || 0
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
                  return (
                    <div className="col-12 col-sm-6 col-md-4 col-lg-2" key={`hear-stat-${source}`}>
                      <div className="p-2 border rounded-3 bg-light">
                        <div className="d-flex justify-content-between small fw-semibold">
                          <span>{source}</span>
                          <span className="text-primary fw-bold">{count} ({pct}%)</span>
                        </div>
                        <div className="progress mt-1" style={{ height: '6px' }}>
                          <div className="progress-bar bg-info" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Kérdőívek táblázata */}
      <div className="card border-0 rounded-4 shadow-sm bg-white overflow-hidden mb-4">
        <div className="card-header bg-white border-bottom p-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-list-check text-primary fs-5" />
            <h2 className="h6 fw-bold mb-0">Beérkezett kitöltések ({filteredItems.length})</h2>
          </div>

          <div style={{ maxWidth: '320px', width: '100%' }}>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light border-end-0">
                <i className="bi bi-search text-muted" />
              </span>
              <input
                type="text"
                className="form-control bg-light border-start-0"
                placeholder="Keresés név, email, csapat..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setSearchTerm('')}
                >
                  <i className="bi bi-x" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: '50px' }}>#</th>
                <th>Kitöltő</th>
                <th>Csapat</th>
                <th className="text-center">Kedvenc</th>
                <th className="text-center">Legnehezebb</th>
                <th className="text-center">Forrás</th>
                <th className="text-center">Értékelések (átlag)</th>
                <th>Beküldve</th>
                <th className="text-end" style={{ width: '120px' }}>Műveletek</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-muted">
                    <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
                    Kérdőívek betöltése...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-muted">
                    {searchTerm ? 'Nincs a keresésnek megfelelő kitöltés.' : 'Még nem érkezett be kitöltött kérdőív.'}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const ratingAvg = (
                    (item.rulesClarity +
                      item.organization +
                      item.competitionsSatisfaction +
                      item.eventConduct +
                      item.recommendation) /
                    5
                  ).toFixed(1)

                  return (
                    <tr key={item.id}>
                      <td className="fw-bold text-muted small">{idx + 1}</td>
                      <td>
                        <div className="fw-bold text-dark">{item.email}</div>
                        {item.name && <div className="small text-muted">{item.name}</div>}
                      </td>
                      <td>
                        <span className="badge text-bg-light border text-dark">
                          {item.teamName || '–'}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                          {item.favoriteCompetition}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                          {item.hardestCompetition}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="badge text-bg-light border text-secondary" title={item.hearAbout}>
                          {item.hearAbout || '–'}
                        </span>
                      </td>
                      <td className="text-center font-monospace fw-bold">
                        <span className={`badge ${ratingAvg >= 4.5 ? 'text-bg-success' : ratingAvg >= 3.5 ? 'text-bg-primary' : 'text-bg-warning text-dark'}`}>
                          {ratingAvg} / 5
                        </span>
                      </td>
                      <td className="small text-muted">
                        {item.submittedAt ? new Date(item.submittedAt).toLocaleString('hu-HU') : '–'}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary me-1"
                          onClick={() => setSelectedResponse(item)}
                          title="Részletek megtekintése"
                        >
                          <i className="bi bi-eye" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => setDeleteCandidate(item)}
                          title="Törlés"
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Részletek Modal */}
      {selectedResponse && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-light">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-clipboard-data text-primary me-2" />
                  Kérdőív részletei: {selectedResponse.name || selectedResponse.email}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedResponse(null)}
                />
              </div>
              <div className="modal-body p-4">
                <div className="row g-2 mb-3 p-3 bg-light rounded-3 border">
                  <div className="col-12 col-sm-6">
                    <span className="text-muted small d-block">E-mail-cím:</span>
                    <strong className="text-dark">{selectedResponse.email}</strong>
                    {selectedResponse.name && <div className="small text-muted">{selectedResponse.name}</div>}
                  </div>
                  <div className="col-12 col-sm-6">
                    <span className="text-muted small d-block">Nyers válasz (answers mező):</span>
                    <code className="text-dark bg-white px-2 py-1 rounded border small font-monospace d-inline-block">
                      {selectedResponse.rawAnswers || '–'}
                    </code>
                  </div>
                </div>

                <h6 className="fw-bold mb-2">Értékelési válaszok:</h6>
                <div className="table-responsive mb-3">
                  <table className="table table-bordered table-sm align-middle small mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Kérdés</th>
                        <th style={{ width: '120px' }} className="text-center">Érték</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>1. Szabálykönyv egyértelműsége</td>
                        <td className="text-center font-monospace fw-bold">{selectedResponse.rulesClarity} / 5</td>
                      </tr>
                      <tr>
                        <td>2. Szervezéssel való elégedettség</td>
                        <td className="text-center font-monospace fw-bold">{selectedResponse.organization} / 5</td>
                      </tr>
                      <tr>
                        <td>3. Négy versenyszámmal való elégedettség</td>
                        <td className="text-center font-monospace fw-bold">{selectedResponse.competitionsSatisfaction} / 5</td>
                      </tr>
                      <tr>
                        <td>4. Versenyszámok nehézsége</td>
                        <td className="text-center font-monospace fw-bold">{selectedResponse.competitionsDifficulty} / 5</td>
                      </tr>
                      <tr>
                        <td>5. Kedvenc versenyszám</td>
                        <td className="text-center fw-bold text-primary">{selectedResponse.favoriteCompetition}</td>
                      </tr>
                      <tr>
                        <td>6. Legnehezebb versenyszám</td>
                        <td className="text-center fw-bold text-danger">{selectedResponse.hardestCompetition}</td>
                      </tr>
                      <tr>
                        <td>7. Lebonyolítás minősége</td>
                        <td className="text-center font-monospace fw-bold">{selectedResponse.eventConduct} / 5</td>
                      </tr>
                      <tr>
                        <td>8. Ajánlaná másnak a versenyt</td>
                        <td className="text-center font-monospace fw-bold">{selectedResponse.recommendation} / 5</td>
                      </tr>
                      <tr>
                        <td>9. Hol hallottál a Brickathlonról?</td>
                        <td className="text-center fw-bold text-primary">{selectedResponse.hearAbout || '–'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <h6 className="fw-bold mb-1">Szöveges észrevétel, ötlet:</h6>
                <div className="p-3 bg-light rounded-3 border text-dark">
                  {selectedResponse.feedback ? (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{selectedResponse.feedback}</div>
                  ) : (
                    <em className="text-muted">Nem adott meg szöveges észrevételt.</em>
                  )}
                </div>
              </div>
              <div className="modal-footer bg-light">
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm me-auto"
                  onClick={() => {
                    const target = selectedResponse
                    setSelectedResponse(null)
                    setDeleteCandidate(target)
                  }}
                >
                  <i className="bi bi-trash me-1" />
                  Kitöltés törlése
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedResponse(null)}
                >
                  Bezárás
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Törlés ConfirmModal */}
      <ConfirmModal
        open={Boolean(deleteCandidate)}
        title="Kitöltés törlése"
        confirmLabel={deleting ? 'Törlés...' : 'Törlés'}
        cancelLabel="Mégse"
        confirmVariant="danger"
        busy={deleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteCandidate(null)}
      >
        <p className="mb-0">
          Biztosan törölni szeretnéd a(z) <strong>{deleteCandidate?.email}</strong> címről beérkezett kérdőívet?
        </p>
      </ConfirmModal>
    </main>
  )
}
