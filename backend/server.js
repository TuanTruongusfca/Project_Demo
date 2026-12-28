import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const port = Number(process.env.PORT || 3001)
const host = process.env.HOST || '127.0.0.1'
const dataDirectory = join(dirname(fileURLToPath(import.meta.url)), 'data')
mkdirSync(dataDirectory, { recursive: true })

const database = new DatabaseSync(join(dataDirectory, 'salon.sqlite'))
database.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    initials TEXT NOT NULL,
    color TEXT NOT NULL,
    on_shift INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    price REAL NOT NULL CHECK (price >= 0),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    description TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    client TEXT NOT NULL,
    service_id TEXT NOT NULL REFERENCES services(id),
    employee_id TEXT REFERENCES employees(id),
    price REAL NOT NULL CHECK (price >= 0),
    status TEXT NOT NULL CHECK (status IN ('Booked', 'In service', 'Completed')),
    assignment_type TEXT NOT NULL CHECK (assignment_type IN ('auto', 'manual', 'unassigned'))
  );
  CREATE INDEX IF NOT EXISTS appointments_by_date ON appointments(date, time);
  CREATE INDEX IF NOT EXISTS appointments_by_employee ON appointments(date, employee_id, status);
`)

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const dateOffset = (offset) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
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

const seedAppointments = [
  { id: 'seed-1', date: dateOffset(0), time: '09:00', client: 'Olivia Bennett', service: 'Gel manicure', employeeId: 'emp-1', status: 'Completed' },
  { id: 'seed-2', date: dateOffset(0), time: '10:30', client: 'Emma Wilson', service: 'Signature manicure', employeeId: 'emp-2', status: 'In service' },
  { id: 'seed-3', date: dateOffset(0), time: '12:00', client: 'Amelia Brooks', service: 'Spa pedicure', employeeId: 'emp-4', status: 'Booked' },
  { id: 'seed-4', date: dateOffset(0), time: '13:30', client: 'Charlotte Lee', service: 'Nail art', employeeId: 'emp-1', price: 82, status: 'Booked' },
  { id: 'seed-5', date: dateOffset(-1), time: '11:00', client: 'Grace Taylor', service: 'Gel manicure', employeeId: 'emp-2', status: 'Completed' },
  { id: 'seed-6', date: dateOffset(-2), time: '14:00', client: 'Ava Martinez', service: 'Spa pedicure', employeeId: 'emp-4', status: 'Completed' },
  { id: 'seed-7', date: dateOffset(-3), time: '10:00', client: 'Mia Thompson', service: 'Signature manicure', employeeId: 'emp-1', status: 'Completed' },
  { id: 'seed-8', date: dateOffset(-4), time: '15:30', client: 'Harper Davis', service: 'Gel manicure', employeeId: 'emp-2', status: 'Completed' },
  { id: 'seed-9', date: dateOffset(-5), time: '12:30', client: 'Evelyn Clark', service: 'Nail art', employeeId: 'emp-4', price: 82, status: 'Completed' },
  { id: 'seed-10', date: dateOffset(-6), time: '09:30', client: 'Isabella Moore', service: 'Signature manicure', employeeId: 'emp-1', status: 'Completed' },
]

const seedDatabase = () => {
  const insertEmployee = database.prepare('INSERT OR IGNORE INTO employees (id, name, role, initials, color, on_shift) VALUES (?, ?, ?, ?, ?, ?)')
  const insertService = database.prepare('INSERT OR IGNORE INTO services (id, name, category, price, duration_minutes, description) VALUES (?, ?, ?, ?, ?, ?)')
  const insertAppointment = database.prepare(`
    INSERT OR IGNORE INTO appointments
      (id, date, time, client, service_id, employee_id, price, status, assignment_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  database.exec('BEGIN')
  try {
    employees.forEach((employee) => insertEmployee.run(employee.id, employee.name, employee.role, employee.initials, employee.color, Number(employee.onShift)))
    services.forEach((service) => insertService.run(service.id, service.name, service.category, service.price, service.durationMinutes, service.description))

    const appointmentCount = database.prepare('SELECT COUNT(*) AS count FROM appointments').get().count
    if (appointmentCount === 0) {
      for (const appointment of seedAppointments) {
        const service = services.find((item) => item.name === appointment.service)
        insertAppointment.run(
          appointment.id,
          appointment.date,
          appointment.time,
          appointment.client,
          service.id,
          appointment.employeeId,
          appointment.price ?? service.price,
          appointment.status,
          'manual',
        )
      }
    }

    database.prepare("UPDATE appointments SET price = 82 WHERE id IN ('seed-4', 'seed-9') AND price = 22").run()
    database.exec('COMMIT')
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }
}

seedDatabase()

const readEmployees = () => database.prepare(`
  SELECT id, name, role, initials, color, on_shift
  FROM employees
  ORDER BY rowid
`).all().map(({ on_shift, ...employee }) => ({ ...employee, onShift: Boolean(on_shift) }))

const readServices = () => database.prepare(`
  SELECT id, name, category, price, duration_minutes AS durationMinutes, description
  FROM services
  ORDER BY rowid
`).all()

const appointmentSelect = `
  SELECT a.id, a.date, a.time, a.client, s.name AS service, s.id AS serviceId,
    s.duration_minutes AS durationMinutes, a.employee_id AS employeeId,
    a.price, a.status, a.assignment_type AS assignmentType
  FROM appointments a
  JOIN services s ON s.id = a.service_id
`

const readAppointments = () => database.prepare(`${appointmentSelect} ORDER BY a.date DESC, a.time`).all()
const readAppointment = (id) => database.prepare(`${appointmentSelect} WHERE a.id = ?`).get(id)
const readServiceByName = (name) => database.prepare('SELECT * FROM services WHERE name = ?').get(name)
const readEmployee = (id) => database.prepare('SELECT * FROM employees WHERE id = ?').get(id)
const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

const chooseEmployee = ({ date, time, serviceId, preferredEmployeeId = '', excludeAppointmentId = '' }) => {
  const service = database.prepare('SELECT duration_minutes FROM services WHERE id = ?').get(serviceId)
  const start = timeToMinutes(time)
  const end = start + service.duration_minutes
  const candidates = readEmployees().filter((employee) => employee.onShift && (!preferredEmployeeId || employee.id === preferredEmployeeId))

  if (preferredEmployeeId && candidates.length === 0) {
    throw new ApiError(409, 'That nail artist is not currently on shift.')
  }

  const available = candidates.filter((employee) => {
    const existingAppointments = database.prepare(`
      SELECT a.id, a.time, s.duration_minutes AS durationMinutes
      FROM appointments a
      JOIN services s ON s.id = a.service_id
      WHERE a.date = ? AND a.employee_id = ? AND a.status IN ('Booked', 'In service')
        AND a.id != ?
    `).all(date, employee.id, excludeAppointmentId)

    return existingAppointments.every((appointment) => {
      const existingStart = timeToMinutes(appointment.time)
      const existingEnd = existingStart + appointment.durationMinutes
      return start >= existingEnd || existingStart >= end
    })
  })

  if (preferredEmployeeId) {
    if (available.length === 0) throw new ApiError(409, 'That nail artist already has an appointment at this time.')
    return available[0].id
  }

  const countTurns = database.prepare('SELECT COUNT(*) AS count FROM appointments WHERE date = ? AND employee_id = ?')
  return available.sort((a, b) => Number(countTurns.get(date, a.id).count) - Number(countTurns.get(date, b.id).count))[0]?.id || ''
}

const validDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const [year, month, day] = date.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day
}

const timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00']
const isFutureTime = (date, time) => {
  if (date !== dateOffset(0)) return true
  const now = new Date()
  return timeToMinutes(time) > now.getHours() * 60 + now.getMinutes()
}
const sendJson = (response, status, value) => {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(value))
}

const readJson = async (request) => {
  const chunks = []
  let length = 0
  for await (const chunk of request) {
    length += chunk.length
    if (length > 1024 * 1024) throw new ApiError(413, 'Request body is too large.')
    chunks.push(chunk)
  }

  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected an object.')
    return parsed
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON.')
  }
}

const getAvailability = (date, service, preferredEmployeeId = '') => timeSlots.filter((time) => {
  if (!isFutureTime(date, time)) return false
  try {
    return Boolean(chooseEmployee({ date, time, serviceId: service.id, preferredEmployeeId }))
  } catch (error) {
    if (error instanceof ApiError) return false
    throw error
  }
})

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || '127.0.0.1'}`)

  try {
    if (request.method === 'GET' && url.pathname === '/api/health') {
      sendJson(response, 200, { status: 'ok' })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/bootstrap') {
      sendJson(response, 200, { employees: readEmployees(), services: readServices(), appointments: readAppointments() })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/availability') {
      const date = url.searchParams.get('date') || ''
      const service = readServiceByName(url.searchParams.get('service') || '')
      const preferredEmployeeId = url.searchParams.get('employeeId') || ''
      if (!validDate(date) || !service) throw new ApiError(400, 'Choose a valid date and service.')
      sendJson(response, 200, { date, service: service.name, times: getAvailability(date, service, preferredEmployeeId) })
      return
    }

    if (request.method === 'POST' && url.pathname === '/api/appointments') {
      const body = await readJson(request)
      const client = typeof body.client === 'string' ? body.client.trim() : ''
      const service = readServiceByName(body.service)
      const date = typeof body.date === 'string' ? body.date : ''
      const time = typeof body.time === 'string' ? body.time : ''
      const preferredEmployeeId = typeof body.employeeId === 'string' ? body.employeeId : ''
      if (!client || client.length > 100 || !service || !validDate(date) || !timeSlots.includes(time)) {
        throw new ApiError(400, 'Enter a name, service, date, and available time to book.')
      }
      if (date < dateOffset(0) || !isFutureTime(date, time)) throw new ApiError(400, 'Choose a future appointment time.')

      database.exec('BEGIN IMMEDIATE')
      try {
        const employeeId = chooseEmployee({ date, time, serviceId: service.id, preferredEmployeeId })
        if (!employeeId) throw new ApiError(409, 'No on-shift nail artist is available at that time.')
        const id = randomUUID()
        database.prepare(`
          INSERT INTO appointments
            (id, date, time, client, service_id, employee_id, price, status, assignment_type)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'Booked', ?)
        `).run(id, date, time, client, service.id, employeeId, service.price, preferredEmployeeId ? 'manual' : 'auto')
        const appointment = readAppointment(id)
        database.exec('COMMIT')
        sendJson(response, 201, appointment)
      } catch (error) {
        database.exec('ROLLBACK')
        throw error
      }
      return
    }

    const assignmentMatch = request.method === 'PATCH' && url.pathname.match(/^\/api\/appointments\/([^/]+)\/assignment$/)
    if (assignmentMatch) {
      const id = decodeURIComponent(assignmentMatch[1])
      const appointment = readAppointment(id)
      if (!appointment) throw new ApiError(404, 'Appointment not found.')
      const body = await readJson(request)
      const employeeId = typeof body.employeeId === 'string' ? body.employeeId : ''

      if (!employeeId) {
        database.prepare("UPDATE appointments SET employee_id = NULL, assignment_type = 'unassigned' WHERE id = ?").run(id)
      } else {
        if (!readEmployee(employeeId)) throw new ApiError(404, 'Employee not found.')
        chooseEmployee({ date: appointment.date, time: appointment.time, serviceId: appointment.serviceId, preferredEmployeeId: employeeId, excludeAppointmentId: id })
        database.prepare("UPDATE appointments SET employee_id = ?, assignment_type = 'manual' WHERE id = ?").run(employeeId, id)
      }
      sendJson(response, 200, readAppointment(id))
      return
    }

    const statusMatch = request.method === 'PATCH' && url.pathname.match(/^\/api\/appointments\/([^/]+)\/status$/)
    if (statusMatch) {
      const id = decodeURIComponent(statusMatch[1])
      const appointment = readAppointment(id)
      if (!appointment) throw new ApiError(404, 'Appointment not found.')
      const body = await readJson(request)
      const allowedNextStatus = { Booked: 'In service', 'In service': 'Completed', Completed: 'Completed' }
      if (body.status !== allowedNextStatus[appointment.status]) throw new ApiError(409, 'Appointment status has changed. Refresh and try again.')
      database.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(body.status, id)
      sendJson(response, 200, readAppointment(id))
      return
    }

    const shiftMatch = request.method === 'PATCH' && url.pathname.match(/^\/api\/employees\/([^/]+)\/shift$/)
    if (shiftMatch) {
      const id = decodeURIComponent(shiftMatch[1])
      const employee = readEmployee(id)
      if (!employee) throw new ApiError(404, 'Employee not found.')
      const body = await readJson(request)
      if (typeof body.onShift !== 'boolean') throw new ApiError(400, 'Provide an on-shift value.')
      if (!body.onShift) {
        const activeAppointments = database.prepare(`
          SELECT COUNT(*) AS count
          FROM appointments
          WHERE employee_id = ? AND date >= ? AND status IN ('Booked', 'In service')
        `).get(id, dateOffset(0)).count
        if (activeAppointments > 0) throw new ApiError(409, 'Reassign or complete this employee’s upcoming appointments before ending the shift.')
      }
      database.prepare('UPDATE employees SET on_shift = ? WHERE id = ?').run(Number(body.onShift), id)
      sendJson(response, 200, readEmployees().find((item) => item.id === id))
      return
    }

    sendJson(response, 404, { error: 'API route not found.' })
  } catch (error) {
    if (error instanceof ApiError) {
      sendJson(response, error.status, { error: error.message })
      return
    }
    console.error('API request failed:', error)
    sendJson(response, 500, { error: 'The server could not complete the request.' })
  }
})

server.listen(port, host, () => {
  console.log(`Petal Nail Studio API listening at http://${host}:${port}`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      database.close()
      process.exit(0)
    })
  })
}
