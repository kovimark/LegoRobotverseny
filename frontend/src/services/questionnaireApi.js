import { authFetch } from './apiClient'

const API_BASE = 'https://brickathlon.runasp.net/api/Questionnaire'

export const getAllQuestionnaires = async () => {
  const response = await authFetch(API_BASE, {
    headers: { accept: '*/*' }
  })
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || 'Nem sikerült betölteni a kérdőíveket.')
  }
  const data = await response.json()
  return Array.isArray(data) ? data : []
}

export const getQuestionnaireByEmail = async (email) => {
  if (!email) return null
  const cleanEmail = email.trim().toLowerCase()
  try {
    const response = await authFetch(`${API_BASE}/${encodeURIComponent(cleanEmail)}`, {
      headers: { accept: '*/*' }
    })
    if (response.ok) {
      const data = await response.json()
      if (Array.isArray(data)) {
        if (data.length > 0) return data[0]
      } else if (data && (data.id || data.email)) {
        return data
      }
    }
  } catch (err) {
    console.warn('Hiba a kérdőív e-mail lekérdezésekor:', err)
  }

  // Biztonsági tartalék: a teljes listában is ellenőrizzük az e-mailt
  try {
    const all = await getAllQuestionnaires()
    const match = all.find((item) => item.email && item.email.trim().toLowerCase() === cleanEmail)
    return match || null
  } catch (err) {
    console.warn('Hiba a kérdőívek ellenőrzésekor:', err)
    return null
  }
}

export const postQuestionnaire = async ({ email, answers }) => {
  const answersValue =
    typeof answers === 'string'
      ? answers
      : Array.isArray(answers)
        ? answers.join(',')
        : typeof answers === 'object' && answers !== null
          ? Object.values(answers).join(',')
          : String(answers || '')

  const payload = {
    id: 0,
    email: email.trim().toLowerCase(),
    answers: answersValue
  }
  const response = await authFetch(API_BASE, {
    method: 'POST',
    headers: {
      accept: '*/*',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || 'A kérdőív beküldése sikertelen volt.')
  }
  const text = await response.text()
  return text
}

export const updateQuestionnaire = async (id, { email, answers }) => {
  const answersValue =
    typeof answers === 'string'
      ? answers
      : Array.isArray(answers)
        ? answers.join(',')
        : typeof answers === 'object' && answers !== null
          ? Object.values(answers).join(',')
          : String(answers || '')

  const payload = {
    id: Number(id),
    email: email.trim().toLowerCase(),
    answers: answersValue
  }
  const response = await authFetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      accept: '*/*',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || 'A kérdőív módosítása sikertelen volt.')
  }
  const text = await response.text()
  return text
}

export const deleteQuestionnaire = async (id) => {
  const response = await authFetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { accept: '*/*' }
  })
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || 'A kérdőív törlése sikertelen volt.')
  }
  const text = await response.text()
  return text
}
