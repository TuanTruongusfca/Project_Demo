// Browser-only stand-in for backend/server.js, used by the online demo build.
// It answers the same /api routes with the same rules, and keeps bookings in
// this browser's localStorage. Nothing is sent to a server.
const KEY = 'petal-nail-studio-demo-v1'

const pad = (value) => String(value).padStart(2, '0')
const dateOffset = (offset) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const services = [
  { id: 'service-manicure', name: 'Signature manicure', category: 'NAIL CARE', price: 38, durationMinutes: 45, description: 'A little reset for your hands. Shape, cuticle care, gentle exfoliation, and your favorite polish.' },
  { id: 'service-gel', name: 'Gel manicure', category: 'MOST LOVED', price: 58, durationMinutes: 60, description: 'Long-lasting, high-shine color with careful prep and a flawless, chip-resistant finish.' },
  { id: 'service-art', name: 'Nail art', category: 'MAKE IT YOURS', price: 22, durationMinutes: 30, description: 'From a tiny detail to a full set of tiny masterpieces. Pricing varies by design.' },
  { id: 'service-pedicure', name: 'Spa pedicure', category: 'SLOW DOWN', price: 64, durationMinutes: 60, description: 'A warm soak, thoughtful care, and a relaxing massage. Leave the day at the door.' },
]

const employees = [
  { id: 'emp-1', name: 'Sophie Chen', role: 'Senior nail artist', initials: 'SC', color: 'lilac', onShift: true },
  { id: 'emp-2', name: 'Maya Patel', role: 'Nail artist', initials: 'MP', color: 'peach', onShift: true },
  { id: 'emp-3', name: 'Jules Martin', role: 'Nail artist', initials: 'JM', color: 'sage', onShift: false },
  { id: 'emp-4', name: 'Nina Kim', role: 'Nail artist', initials: 'NK', color: 'blue', onShift: true },
]

// [days from today, time, client, service index, employee, status, price]
const samples = [
  [0, '09:00', 'Olivia Bennett', 1, 'emp-1', 'Completed'],
  [0, '10:30', 'Emma Wilson', 0, 'emp-2', 'In service'],
  [0, '12:00', 'Amelia Brooks', 3, 'emp-4', 'Booked'],
  [0, '13:30', 'Charlotte Lee', 2, 'emp-1', 'Booked', 82],
  [-1, '11:00', 'Grace Taylor', 1, 'emp-2', 'Completed'],
  [-2, '14:00', 'Ava Martinez', 3, 'emp-4', 'Completed'],
  [-3, '10:00', 'Mia Thompson', 0, 'emp-1', 'Completed'],
  [-4, '15:30', 'Harper Davis', 1, 'emp-2', 'Completed'],
  [-5, '12:30', 'Evelyn Clark', 2, 'emp-4', 'Completed', 82],
  [-6, '09:30', 'Isabella Moore', 0, 'emp-1', 'Completed'],
]

const sampleAppointments = () => samples.map(([offset, time, client, service, employeeId, status, price], index) => ({
  id: `seed-${index + 1}`,
  date: dateOffset(offset),
  time,
  client,
  service: services[service].name,
  serviceId: services[service].id,
  durationMinutes: services[service].durationMinutes,
  employeeId,
  price: price ?? services[service].price,
  status,
  assignmentType: 'manual',
}))

let memory = null // used when the browser blocks localStorage
const save = (state) => {
  memory = state
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* keep the in-memory copy */ }
}
const load = () => {
  let state = memory
  try { state = JSON.parse(localStorage.getItem(KEY)) || memory } catch { /* use the in-memory copy */ }
  const day = dateOffset(0)
  if (!state) {
    state = { day, employees: employees.map((employee) => ({ ...employee })), appointments: sampleAppointments() }
    save(state)
  } else if (state.day !== day) {
    // New day: move the sample bookings to today, keep the visitor's own bookings.
    state = { ...state, day, appointments: [...sampleAppointments(), ...state.appointments.filter((item) => !item.id.startsWith('seed-'))] }
    save(state)
  }
  return state
}

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const minutes = (time) => {
  const [hours, mins] = time.split(':').map(Number)
  return hours * 60 + mins
}
const timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00']
const validDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(`${date}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}
const isFutureTime = (date, time) => {
  if (date !== dateOffset(0)) return true
  const now = new Date()
  return minutes(time) > now.getHours() * 60 + now.getMinutes()
}

const chooseEmployee = (state, { date, time, durationMinutes, preferred = '', exclude = '' }) => {
  const start = minutes(time)
  const end = start + durationMinutes
  const candidates = state.employees.filter((employee) => employee.onShift && (!preferred || employee.id === preferred))
  if (preferred && !candidates.length) throw new ApiError(409, 'That nail artist is not currently on shift.')
  const available = candidates.filter((employee) => state.appointments
    .filter((item) => item.date === date && item.employeeId === employee.id && item.status !== 'Completed' && item.id !== exclude)
    .every((item) => start >= minutes(item.time) + item.durationMinutes || minutes(item.time) >= end))
  if (preferred) {
    if (!available.length) throw new ApiError(409, 'That nail artist already has an appointment at this time.')
    return preferred
  }
  const turns = (id) => state.appointments.filter((item) => item.date === date && item.employeeId === id).length
  return available.sort((a, b) => turns(a.id) - turns(b.id))[0]?.id || ''
}

const newId = () => globalThis.crypto?.randomUUID?.() || `booking-${Date.now()}-${Math.random().toString(16).slice(2)}`

const handle = (method, url, body) => {
  const state = load()
  const path = url.pathname

  if (method === 'GET' && path === '/api/health') return [200, { status: 'ok' }]
  if (method === 'GET' && path === '/api/bootstrap') {
    const appointments = [...state.appointments].sort((a, b) => b.date.localeCompare(a.date) || a.time.localeCompare(b.time))
    return [200, { employees: state.employees, services, appointments }]
  }

  if (method === 'GET' && path === '/api/availability') {
    const date = url.searchParams.get('date') || ''
    const service = services.find((item) => item.name === url.searchParams.get('service'))
    const preferred = url.searchParams.get('employeeId') || ''
    if (!validDate(date) || !service) throw new ApiError(400, 'Choose a valid date and service.')
    const times = timeSlots.filter((time) => {
      if (!isFutureTime(date, time)) return false
      try {
        return Boolean(chooseEmployee(state, { date, time, durationMinutes: service.durationMinutes, preferred }))
      } catch (error) {
        if (error instanceof ApiError) return false
        throw error
      }
    })
    return [200, { date, service: service.name, times }]
  }

  if (method === 'POST' && path === '/api/appointments') {
    const client = typeof body.client === 'string' ? body.client.trim() : ''
    const service = services.find((item) => item.name === body.service)
    const { date = '', time = '', employeeId: preferred = '' } = body
    if (!client || client.length > 100 || !service || !validDate(date) || !timeSlots.includes(time)) throw new ApiError(400, 'Enter a name, service, date, and available time to book.')
    if (date < dateOffset(0) || !isFutureTime(date, time)) throw new ApiError(400, 'Choose a future appointment time.')
    const employeeId = chooseEmployee(state, { date, time, durationMinutes: service.durationMinutes, preferred })
    if (!employeeId) throw new ApiError(409, 'No on-shift nail artist is available at that time.')
    const appointment = { id: newId(), date, time, client, service: service.name, serviceId: service.id, durationMinutes: service.durationMinutes, employeeId, price: service.price, status: 'Booked', assignmentType: preferred ? 'manual' : 'auto' }
    state.appointments.push(appointment)
    save(state)
    return [201, appointment]
  }

  const match = method === 'PATCH' && path.match(/^\/api\/(appointments|employees)\/([^/]+)\/(assignment|status|shift)$/)
  if (match) {
    const [, collection, rawId, action] = match
    const item = state[collection].find((entry) => entry.id === decodeURIComponent(rawId))
    if (!item) throw new ApiError(404, collection === 'employees' ? 'Employee not found.' : 'Appointment not found.')
    if (collection === 'appointments' && action === 'assignment') {
      if (body.employeeId) {
        chooseEmployee(state, { date: item.date, time: item.time, durationMinutes: item.durationMinutes, preferred: body.employeeId, exclude: item.id })
        Object.assign(item, { employeeId: body.employeeId, assignmentType: 'manual' })
      } else {
        Object.assign(item, { employeeId: null, assignmentType: 'unassigned' })
      }
    } else if (collection === 'appointments' && action === 'status') {
      const next = { Booked: 'In service', 'In service': 'Completed', Completed: 'Completed' }
      if (body.status !== next[item.status]) throw new ApiError(409, 'Appointment status has changed. Refresh and try again.')
      item.status = body.status
    } else if (collection === 'employees' && action === 'shift') {
      if (!body.onShift && state.appointments.some((entry) => entry.employeeId === item.id && entry.date >= dateOffset(0) && entry.status !== 'Completed')) {
        throw new ApiError(409, 'Reassign or complete this employee’s upcoming appointments before ending the shift.')
      }
      item.onShift = Boolean(body.onShift)
    } else {
      throw new ApiError(404, 'API route not found.')
    }
    save(state)
    return [200, item]
  }
  throw new ApiError(404, 'API route not found.')
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input, options = {}) => {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return realFetch(input, options)
  let status
  let value
  try {
    [status, value] = handle(options.method || 'GET', new URL(input, 'http://demo.local'), options.body ? JSON.parse(options.body) : {})
  } catch (error) {
    if (!(error instanceof ApiError)) console.error(error)
    status = error.status || 500
    value = { error: error.status ? error.message : 'The demo could not complete the request.' }
  }
  return new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } })
}
