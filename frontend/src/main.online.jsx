import './onlineApi.js'
import './main.jsx'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'

const note = document.createElement('div')
note.style.cssText = 'padding:10px 16px;text-align:center;font:13px/1.4 system-ui,sans-serif;color:#5b524c;background:#f3ece4'
document.body.append(note)
createRoot(note).render(createElement('span', null, 'Class project demo with sample data. Bookings are saved only in this browser.'))
