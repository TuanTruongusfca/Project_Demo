import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Flower2,
  Menu,
  Plus,
  Scissors,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react'

const today = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const dateOffset = (offset) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const services = [
  { name: 'Signature manicure', category: 'NAIL CARE', price: 38, duration: '45 min', description: 'A little reset for your hands. Shape, cuticle care, gentle exfoliation, and your favorite polish.', icon: Flower2 },
  { name: 'Gel manicure', category: 'MOST LOVED', price: 58, duration: '60 min', description: 'Long-lasting, high-shine color with careful prep and a flawless, chip-resistant finish.', icon: Sparkles },
  { name: 'Nail art', category: 'MAKE IT YOURS', price: 22, duration: '30 min+', description: 'From a tiny detail to a full set of tiny masterpieces. Pricing varies by design.', icon: Scissors },
  { name: 'Spa pedicure', category: 'SLOW DOWN', price: 64, duration: '60 min', description: 'A warm soak, thoughtful care, and a relaxing massage. Leave the day at the door.', icon: Flower2 },
]

const designs = [
  { title: 'Sunday in bloom', detail: 'Hand-painted florals · gel', image: 'photo-1632345031435-8727f6897d53' },
  { title: 'Soft focus', detail: 'Milky nude · glazed finish', image: 'photo-1604654894610-df63bc536371' },
  { title: 'A little cherry', detail: 'Playful details · short almond', image: 'photo-1610992015732-2449b76344bc' },
]

const apiRequest = async (path, options = {}) => {
  let response
  try {
    response = await fetch(path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
  } catch {
    throw new Error('Cannot connect to the salon server. Start it with `cd backend && npm run dev`.')
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('The salon API returned an invalid response. Check that the backend is running.')
  }
  if (!response.ok) throw new Error(result.error || 'The salon server could not complete the request.')
  return result
}

const mergeServices = (apiServices) => apiServices.map((apiService) => {
  const presentation = services.find((service) => service.name === apiService.name)
  return {
    ...presentation,
    ...apiService,
    duration: `${apiService.durationMinutes} min`,
    icon: presentation?.icon || Sparkles,
  }
})

const currency = (amount) => `$${amount.toLocaleString('en-US')}`
const displayDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
const durationInMinutes = (appointment) => appointment.durationMinutes || Number.parseInt(services.find((service) => service.name === appointment.service)?.duration, 10) || 45

function BookingDialog({ onClose, onBook, employees, services: serviceList }) {
  const [form, setForm] = useState({
    client: '',
    service: serviceList[0].name,
    date: today(),
    time: '',
    employeeId: '',
  })
  const [availableTimes, setAvailableTimes] = useState([])
  const [availabilityLoading, setAvailabilityLoading] = useState(true)
  const [availabilityError, setAvailabilityError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  useEffect(() => {
    let active = true
    const query = new URLSearchParams({ date: form.date, service: form.service })
    if (form.employeeId) query.set('employeeId', form.employeeId)
    setAvailabilityLoading(true)
    setAvailabilityError('')

    apiRequest(`/api/availability?${query}`)
      .then(({ times }) => {
        if (!active) return
        setAvailableTimes(times)
        setForm((current) => ({ ...current, time: times.includes(current.time) ? current.time : times[0] || '' }))
      })
      .catch((error) => {
        if (!active) return
        setAvailableTimes([])
        setAvailabilityError(error.message)
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false)
      })

    return () => { active = false }
  }, [form.date, form.service, form.employeeId])

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setSubmitError('')
    try {
      const saved = await onBook(form)
      if (!saved) throw new Error('We could not save your appointment. Please try again.')
      setSubmitted(true)
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="booking-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <button className="icon-button dialog-close" onClick={onClose} aria-label="Close booking dialog"><X size={19} /></button>
        {submitted ? (
          <div className="booking-success">
            <span className="success-icon"><Check size={24} /></span>
            <p className="eyebrow">YOU'RE ON OUR CALENDAR</p>
            <h2 id="booking-title">A little time for you.</h2>
            <p>We've saved your appointment. We can't wait to see you at the studio.</p>
            <button className="button button-dark" onClick={onClose}>Lovely, thanks</button>
          </div>
        ) : (
          <>
            <p className="eyebrow">YOUR LITTLE MOMENT</p>
            <h2 id="booking-title">Book an appointment</h2>
            <p className="dialog-intro">Tell us what you have in mind and we'll take it from here.</p>
            <form className="booking-form" onSubmit={submit}>
              <label>Your name<input autoFocus required value={form.client} onChange={(event) => update('client', event.target.value)} placeholder="First and last name" /></label>
              <label>Choose a service<select value={form.service} onChange={(event) => update('service', event.target.value)}>{serviceList.map((service) => <option key={service.name}>{service.name}</option>)}</select></label>
              <div className="form-row">
                <label>Date<input type="date" min={today()} required value={form.date} onChange={(event) => update('date', event.target.value)} /></label>
                <label>Available time<select required disabled={availabilityLoading || !availableTimes.length} value={form.time} onChange={(event) => update('time', event.target.value)}>{availableTimes.length ? availableTimes.map((time) => <option key={time} value={time}>{new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</option>) : <option value="">{availabilityLoading ? 'Checking times…' : 'No times available'}</option>}</select></label>
              </div>
              <label>Nail artist<select value={form.employeeId} onChange={(event) => update('employeeId', event.target.value)}><option value="">Auto-assign (recommended)</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · choose manually</option>)}</select></label>
              {availabilityError && <p className="form-error" role="alert">{availabilityError}</p>}
              {submitError && <p className="form-error" role="alert">{submitError}</p>}
              <button className="button button-dark booking-submit" type="submit" disabled={submitting || availabilityLoading || !availableTimes.length}>{submitting ? 'Saving appointment…' : 'Request appointment'} {!submitting && <ArrowRight size={16} />}</button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

function ApiNotice({ error, onRetry }) {
  if (!error) return null
  return <div className="api-notice" role="alert"><span>{error}</span><button onClick={onRetry}>Reconnect</button></div>
}

function SalonWebsite({ onBook, onOpenDashboard, services: serviceList, apiError, onRetry }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <main className="salon-site">
      <ApiNotice error={apiError} onRetry={onRetry} />
      <div className="announcement"><Sparkles size={13} /> A softer kind of self-care, right around the corner <span>·</span> Walk-ins welcome</div>
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Petal Nail Studio home"><span className="brand-flower"><Flower2 size={25} strokeWidth={1.5} /></span><span>petal<span className="wordmark-small">nail studio</span></span></a>
        <button className="mobile-menu icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        <nav className={menuOpen ? 'site-nav nav-open' : 'site-nav'} aria-label="Main navigation">
          <a onClick={() => setMenuOpen(false)} href="#services">Our services</a>
          <a onClick={() => setMenuOpen(false)} href="#gallery">Nail diary</a>
          <a onClick={() => setMenuOpen(false)} href="#about">Our little studio</a>
          <button className="button button-dark nav-book" onClick={() => { setMenuOpen(false); onBook() }}>Book a little time <ArrowUpRight size={15} /></button>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <span className="hero-kicker"><span className="kicker-line" /> YOUR NEIGHBORHOOD NAIL STUDIO</span>
          <h1>Pretty nails.<br /><span>Unhurried</span> moments.</h1>
          <p>Good nails, lovely people, and nowhere else you need to be. Come as you are. Leave a little lighter.</p>
          <div className="hero-actions"><button className="button button-dark" onClick={onBook}>Find your appointment <ArrowRight size={16} /></button><a className="text-link" href="#services">Take a little look <ArrowDownRight size={15} /></a></div>
          <div className="hero-note"><span className="avatar-stack"><i>J</i><i>S</i><i>M</i></span><span>Loved by your neighbors <strong>♡</strong></span></div>
        </div>
        <div className="hero-visual">
          <img src="https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1400&q=85" alt="Tortoiseshell nail art and a glossy black manicure" />
          <div className="photo-tag"><span className="tag-sparkle">✳</span><span>Small details,<br /><em>big feel-good.</em></span></div>
          <span className="hero-side-note">A LITTLE LOVE, RIGHT DOWN TO YOUR FINGERTIPS</span>
        </div>
        <div className="hero-bottom"><span>01 — 03</span><div className="hero-progress"><i /></div><span>SCROLL A LITTLE <ArrowDownRight size={13} /></span></div>
      </section>

      <section className="services-section section-wrap" id="services">
        <div className="section-heading">
          <div><p className="eyebrow">A MENU FOR YOUR MOOD</p><h2>Just what you<br className="mobile-break" /> <em>feel like.</em></h2></div>
          <p className="section-aside">Thoughtful treatments, lovely products, and the kind of attention that makes all the difference.</p>
        </div>
        <div className="service-list">
          {serviceList.map((service, index) => {
            const Icon = service.icon
            return <article className="service-row" key={service.name}>
              <span className="service-number">0{index + 1}</span><span className="service-icon"><Icon size={20} strokeWidth={1.5} /></span>
              <div className="service-content"><span className="service-category">{service.category}</span><h3>{service.name}</h3><p>{service.description}</p></div>
              <div className="service-meta"><span>{service.duration}</span><strong>from ${service.price}</strong></div>
              <button className="service-book" onClick={onBook} aria-label={`Book ${service.name}`}><ArrowUpRight size={19} /></button>
            </article>
          })}
        </div>
        <p className="service-footnote">Not sure what to book? <button onClick={onBook}>We'll help you figure it out <ArrowRight size={13} /></button></p>
      </section>

      <section className="gallery-section" id="gallery">
        <div className="gallery-top"><div><p className="eyebrow">FRESH FROM THE STUDIO</p><h2>A little <em>inspo.</em></h2></div><a href="#booking" onClick={(event) => { event.preventDefault(); onBook() }} className="instagram-link"><Camera size={17} /> Book your look <ArrowUpRight size={14} /></a></div>
        <div className="design-grid">{designs.map((design, index) => <article className={`design-card design-${index + 1}`} key={design.title}><img src={`https://images.unsplash.com/${design.image}?auto=format&fit=crop&w=850&q=82`} alt={`Nail design inspiration: ${design.title}`} loading="lazy" /><div className="design-caption"><div><h3>{design.title}</h3><p>{design.detail}</p></div><span>↗</span></div></article>)}</div>
        <p className="gallery-note">Your nails, your rules. <span>Bring us a screenshot, or just bring yourself.</span></p>
      </section>

      <section className="about-section" id="about">
        <div className="about-image"><img src="https://images.unsplash.com/photo-1610992015732-2449b76344bc?auto=format&fit=crop&w=1000&q=82" alt="A close-up of a detailed manicure" loading="lazy" /><span className="about-stamp">GOOD HANDS<br />GOOD PEOPLE</span></div>
        <div className="about-copy"><p className="eyebrow">A SMALL SPACE TO EXHALE</p><h2>Good hands.<br /><em>Good people.</em></h2><p>Petal is your neighborhood hideaway for a bit of color and a lot of care. We're big on clean tools, thoughtful details, and remembering how you take your coffee.</p><div className="about-details"><span><Clock3 size={15} /> Tue–Sun, 9am–6pm</span><span><Flower2 size={15} /> 48 Rosewood Lane, Brooklyn</span></div><button className="button button-light" onClick={onBook}>Come say hello <ArrowRight size={16} /></button></div>
      </section>

      <section className="closing-cta"><span className="cta-flower">✳</span><p className="eyebrow">A GOOD LITTLE THING TO DO FOR YOURSELF</p><h2>Your next favorite<br /><em>hour starts here.</em></h2><button className="button button-dark" onClick={onBook}>Book your appointment <ArrowRight size={16} /></button></section>

      <footer className="site-footer"><a className="wordmark footer-mark" href="#home"><span className="brand-flower"><Flower2 size={23} strokeWidth={1.5} /></span><span>petal<span className="wordmark-small">nail studio</span></span></a><p>A little more lovely, one visit at a time.</p><div><a href="#services">Services</a><a href="#gallery">Nail diary</a><button onClick={onOpenDashboard}>Team sign in <ArrowUpRight size={13} /></button></div><span className="copyright">© 2026 PETAL NAIL STUDIO</span></footer>
    </main>
  )
}

function StaffDashboard({ employees, appointments, onStatusChange, onAssignmentChange, onShiftChange, onBook, onBack, apiError, onRetry }) {
  const [selectedDate, setSelectedDate] = useState(today())
  const [staffView, setStaffView] = useState('Today')

  const dailyAppointments = useMemo(() => appointments.filter((appointment) => appointment.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time)), [appointments, selectedDate])
  const turnOrder = employees
    .map((employee, rosterOrder) => ({
      ...employee,
      rosterOrder,
      turns: dailyAppointments.filter((appointment) => appointment.employeeId === employee.id).length,
    }))
    .sort((a, b) => Number(b.onShift) - Number(a.onShift) || a.turns - b.turns || a.rosterOrder - b.rosterOrder)
  const nextEmployee = turnOrder.find((employee) => employee.onShift)
  const completedAppointments = appointments.filter((appointment) => appointment.status === 'Completed')
  const todayRevenue = completedAppointments.filter((appointment) => appointment.date === today()).reduce((sum, appointment) => sum + appointment.price, 0)
  const weekRevenue = completedAppointments.filter((appointment) => appointment.date >= dateOffset(-6) && appointment.date <= today()).reduce((sum, appointment) => sum + appointment.price, 0)
  const completedToday = dailyAppointments.filter((appointment) => appointment.status === 'Completed').length
  const activeStaff = employees.filter((employee) => employee.onShift)
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = dateOffset(index - 6)
    const total = completedAppointments.filter((appointment) => appointment.date === date).reduce((sum, appointment) => sum + appointment.price, 0)
    return { date, total, day: new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }) }
  })
  const maxRevenue = Math.max(...weekDays.map((day) => day.total), 1)

  const changeStatus = (appointment) => onStatusChange(appointment.id, appointment.status === 'Booked' ? 'In service' : 'Completed')
  const assignEmployee = (id, employeeId) => onAssignmentChange(id, employeeId)
  const toggleShift = (employee) => onShiftChange(employee.id, !employee.onShift)
  const moveDate = (step) => {
    const date = new Date(`${selectedDate}T12:00:00`)
    date.setDate(date.getDate() + step)
    setSelectedDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)
  }
  const appointmentCount = appointments.filter((appointment) => appointment.date === today()).length

  return (
    <main className="dashboard">
      <ApiNotice error={apiError} onRetry={onRetry} />
      <header className="dashboard-header">
        <a className="wordmark dashboard-brand" href="#home" onClick={(event) => { event.preventDefault(); onBack() }}><span className="brand-flower"><Flower2 size={23} strokeWidth={1.5} /></span><span>petal<span className="wordmark-small">studio manager</span></span></a>
        <div className="dashboard-header-right"><span className="dashboard-date"><span className="live-dot" /> STUDIO IS OPEN</span><button className="button button-dark dashboard-book" onClick={onBook}><Plus size={16} /> New appointment</button><button className="dashboard-back" onClick={onBack}><ArrowLeft size={15} /> Website</button></div>
      </header>
      <div className="dashboard-main">
        <div className="dashboard-welcome"><div><p className="eyebrow">YOUR STUDIO, AT A GLANCE</p><h1>Good morning, <em>Petal.</em></h1><p className="welcome-date">{displayDate(today())} <span>·</span> Here's how your studio is doing.</p></div><button className="date-picker" onClick={() => setSelectedDate(today())}><CalendarDays size={16} /> {displayDate(selectedDate)} <ChevronDown size={14} /></button></div>

        <section className="stats-grid" aria-label="Today's studio metrics">
          <article className="stat-card"><div className="stat-top"><span>Today's revenue</span><span className="stat-icon mint"><Wallet size={17} /></span></div><strong>{currency(todayRevenue)}</strong><small><span className="positive"><ArrowUpRight size={13} /> {completedToday} completed</span> appointments</small></article>
          <article className="stat-card"><div className="stat-top"><span>Appointments</span><span className="stat-icon lavender"><CalendarDays size={17} /></span></div><strong>{appointmentCount.toString().padStart(2, '0')}</strong><small>{dailyAppointments.filter((appointment) => appointment.status !== 'Completed').length} still to come today</small></article>
          <article className="stat-card"><div className="stat-top"><span>Team on shift</span><span className="stat-icon peach"><Users size={17} /></span></div><strong>{activeStaff.length}<span className="stat-out-of"> / {employees.length}</span></strong><small>Lovely people, ready to go</small></article>
          <article className="stat-card"><div className="stat-top"><span>Revenue this week</span><span className="stat-icon blue"><ArrowUpRight size={17} /></span></div><strong>{currency(weekRevenue)}</strong><small><span className="positive"><CheckCircle2 size={13} /> On the up</span> · last 7 days</small></article>
        </section>

        <div className="dashboard-columns">
          <section className="panel appointments-panel">
            <div className="panel-heading"><div><p className="eyebrow">THE DAY, ALL SORTED</p><h2>Appointments</h2></div><div className="day-controls"><button className="icon-button" onClick={() => moveDate(-1)} aria-label="Previous day"><ArrowLeft size={16} /></button><button className="icon-button" onClick={() => moveDate(1)} aria-label="Next day"><ArrowRight size={16} /></button></div></div>
            <div className="appointment-date-label"><CalendarDays size={14} /> {displayDate(selectedDate)} <span>{dailyAppointments.length} bookings</span></div>
            {dailyAppointments.length ? <div className="appointment-list">{dailyAppointments.map((appointment) => {
              const employee = employees.find((person) => person.id === appointment.employeeId)
              return <article className="appointment-row" key={appointment.id}>
                <div className="appointment-time">{new Date(`2000-01-01T${appointment.time}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}<span>{appointment.status === 'In service' ? 'NOW' : `${durationInMinutes(appointment)} MIN`}</span></div>
                <div className="appointment-person"><span className={`person-avatar ${employee?.color || 'lilac'}`}>{appointment.client.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><div><strong>{appointment.client}</strong><span>{appointment.service}</span></div></div>
                <label className="assign-select"><span className="visually-hidden">Assign nail artist for {appointment.client}</span><select value={appointment.employeeId || ''} onChange={(event) => assignEmployee(appointment.id, event.target.value)}><option value="">Unassigned</option>{employees.map((person) => <option key={person.id} value={person.id}>{person.name.split(' ')[0]}</option>)}</select>{appointment.assignmentType && appointment.assignmentType !== 'unassigned' && <span className={`assignment-mode assignment-${appointment.assignmentType}`}>{appointment.assignmentType.toUpperCase()}</span>}</label>
                <div className="appointment-end"><strong>{currency(appointment.price)}</strong><button className={`status-pill status-${appointment.status.toLowerCase().replace(' ', '-')}`} disabled={appointment.status === 'Completed'} onClick={() => changeStatus(appointment)}>{appointment.status === 'Completed' ? <><Check size={12} /> Done</> : appointment.status === 'In service' ? 'Mark done' : 'Start visit'}</button></div>
              </article>
            })}</div> : <div className="empty-day"><CalendarDays size={23} /><strong>A little breathing room.</strong><span>No appointments on this day yet.</span><button onClick={onBook}>Add an appointment</button></div>}
            <button className="panel-footer-action" onClick={onBook}>Add an appointment <Plus size={14} /></button>
          </section>

          <div className="dashboard-side">
            <section className="panel next-turn-panel" aria-label="Employee turn order">
              <div className="panel-heading"><div><p className="eyebrow">EMPLOYEE ROTATION</p><h2>Who's next?</h2></div><span className="team-count">{activeStaff.length} on shift</span></div>
              <div className="turn-order-list">{turnOrder.map((employee, index) => (
                <div className={`turn-order-row ${employee.onShift ? '' : 'turn-off-shift'}`} key={employee.id}>
                  <span className={`turn-position ${employee.id === nextEmployee?.id ? 'turn-position-next' : ''}`}>{index + 1}</span>
                  <span className={`person-avatar ${employee.color}`}>{employee.initials}</span>
                  <div className="turn-employee"><strong>{employee.name}</strong><span>{employee.id === nextEmployee?.id ? 'Next in turn' : employee.onShift ? 'On shift' : 'Off shift'}</span></div>
                  <div className="turn-count"><strong>{employee.turns}</strong><span>{employee.turns === 1 ? 'turn' : 'turns'}</span></div>
                  {employee.id === nextEmployee?.id && <span className="next-turn-badge">NEXT</span>}
                </div>
              ))}</div>
              {!nextEmployee && <p className="next-turn-empty">No employees are on shift.</p>}
            </section>
            <section className="panel team-panel">
              <div className="panel-heading"><div><p className="eyebrow">THE PEOPLE BEHIND THE POLISH</p><h2>Your lovely team</h2></div><span className="team-count">{activeStaff.length} on shift</span></div>
              <div className="team-list">{employees.map((employee) => {
                const staffRevenue = completedAppointments.filter((appointment) => appointment.employeeId === employee.id && (staffView === 'Today' ? appointment.date === today() : appointment.date >= dateOffset(-6) && appointment.date <= today())).reduce((sum, appointment) => sum + appointment.price, 0)
                return <article className="team-member" key={employee.id}><span className={`person-avatar ${employee.color}`}>{employee.initials}</span><div className="team-person-info"><strong>{employee.name}</strong><span>{employee.role}</span></div><div className="team-person-right"><strong>{currency(staffRevenue)}</strong><button className={employee.onShift ? 'shift-toggle on-shift' : 'shift-toggle'} onClick={() => toggleShift(employee)} aria-label={`${employee.onShift ? 'End' : 'Start'} ${employee.name}'s shift`} title={`${employee.onShift ? 'End' : 'Start'} shift`}><span />{employee.onShift ? 'On shift' : 'Off shift'}</button></div></article>
              })}</div>
              <button className="panel-footer-action" onClick={() => setStaffView(staffView === 'Today' ? 'Week' : 'Today')}>{staffView === 'Today' ? 'See this week’s team earnings' : 'Back to today’s earnings'} <ArrowRight size={14} /></button>
            </section>
            <section className="panel revenue-panel">
              <div className="panel-heading"><div><p className="eyebrow">THE LITTLE WINS ADD UP</p><h2>Weekly revenue</h2></div><span className="revenue-trend"><ArrowUpRight size={14} /> {currency(weekRevenue)}</span></div>
              <div className="revenue-chart" aria-label="Daily revenue for the last seven days">{weekDays.map((day) => <div className="chart-column" key={day.date} title={`${day.day}: ${currency(day.total)}`}><span className="chart-value">{day.total ? `$${day.total}` : ''}</span><div className="chart-track"><i style={{ height: `${day.total ? Math.max(day.total / maxRevenue * 100, 8) : 3}%` }} /></div><span className="chart-day">{day.day}</span></div>)}</div>
              <div className="revenue-foot"><span><i /> Daily takings, last 7 days</span><span><ArrowDownRight size={14} /> {completedAppointments.length} visits completed</span></div>
            </section>
          </div>
        </div>
        <p className="dashboard-footnote">A lovely day starts with a lovely team. <Flower2 size={14} /></p>
      </div>
    </main>
  )
}

export default function App() {
  const [view, setView] = useState(() => window.location.hash === '#manager' ? 'dashboard' : 'website')
  const [bookingOpen, setBookingOpen] = useState(false)
  const [employees, setEmployees] = useState([])
  const [appointments, setAppointments] = useState([])
  const [serviceCatalog, setServiceCatalog] = useState([])
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)

  const refreshData = useCallback(async () => {
    const snapshot = await apiRequest('/api/bootstrap')
    setEmployees(snapshot.employees)
    setAppointments(snapshot.appointments)
    setServiceCatalog(mergeServices(snapshot.services))
    setHasLoaded(true)
    setApiError('')
  }, [])

  useEffect(() => {
    let active = true
    const sync = async () => {
      try {
        await refreshData()
      } catch (error) {
        if (active) setApiError(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    sync()
    const interval = window.setInterval(sync, 10000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [refreshData])

  useEffect(() => {
    const syncView = () => setView(window.location.hash === '#manager' ? 'dashboard' : 'website')
    window.addEventListener('hashchange', syncView)
    return () => window.removeEventListener('hashchange', syncView)
  }, [])

  const retryConnection = async () => {
    setLoading(true)
    try {
      await refreshData()
    } catch (error) {
      setApiError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const createAppointment = async (appointment) => {
    try {
      const saved = await apiRequest('/api/appointments', {
        method: 'POST',
        body: JSON.stringify(appointment),
      })
      setAppointments((current) => current.some((item) => item.id === saved.id)
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved])
      setApiError('')
      return true
    } catch (error) {
      setApiError(error.message)
      throw error
    }
  }

  const changeAppointmentStatus = async (id, status) => {
    try {
      const appointment = await apiRequest(`/api/appointments/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setAppointments((current) => current.map((item) => item.id === id ? appointment : item))
      setApiError('')
    } catch (error) {
      setApiError(error.message)
    }
  }

  const changeAppointmentAssignment = async (id, employeeId) => {
    try {
      const appointment = await apiRequest(`/api/appointments/${encodeURIComponent(id)}/assignment`, {
        method: 'PATCH',
        body: JSON.stringify({ employeeId: employeeId || null }),
      })
      setAppointments((current) => current.map((item) => item.id === id ? appointment : item))
      setApiError('')
    } catch (error) {
      setApiError(error.message)
    }
  }

  const changeEmployeeShift = async (id, onShift) => {
    try {
      const employee = await apiRequest(`/api/employees/${encodeURIComponent(id)}/shift`, {
        method: 'PATCH',
        body: JSON.stringify({ onShift }),
      })
      setEmployees((current) => current.map((item) => item.id === id ? employee : item))
      setApiError('')
    } catch (error) {
      setApiError(error.message)
    }
  }

  const navigate = (nextView) => {
    const hash = nextView === 'dashboard' ? '#manager' : '#home'
    if (window.location.hash !== hash) window.history.pushState(null, '', hash)
    setView(nextView)
  }

  if (loading && !hasLoaded) {
    return <main className="connection-state"><span className="connection-spinner" /><h1>Opening the studio…</h1><p>Connecting to the salon schedule.</p></main>
  }

  if (!hasLoaded) {
    return <main className="connection-state"><h1>The studio server is unavailable.</h1><p>{apiError}</p><button className="button button-dark" onClick={retryConnection}>Try again</button></main>
  }

  return (
    <>
      {view === 'website'
        ? <SalonWebsite services={serviceCatalog} apiError={apiError} onRetry={retryConnection} onBook={() => setBookingOpen(true)} onOpenDashboard={() => navigate('dashboard')} />
        : <StaffDashboard employees={employees} appointments={appointments} onStatusChange={changeAppointmentStatus} onAssignmentChange={changeAppointmentAssignment} onShiftChange={changeEmployeeShift} apiError={apiError} onRetry={retryConnection} onBook={() => setBookingOpen(true)} onBack={() => navigate('website')} />}
      {bookingOpen && <BookingDialog employees={employees} services={serviceCatalog} onClose={() => setBookingOpen(false)} onBook={createAppointment} />}
    </>
  )
}
