import React, { useEffect, useMemo, useState } from 'react'
import { useUserAuth } from '../context/UserAuthContext'
import { db } from '../firebase'
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  deleteDoc,
  doc,
  updateDoc
} from 'firebase/firestore'
import EventModal from './EventModal'
import { EventList } from './EventList'

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

// Get current time rounded down to the hour and +1 hour
function getCurrentTimeRange() {
  const now = new Date()
  const currentHour = now.getHours()
  const nextHour = (currentHour + 1) % 24
  
  const timeFrom = `${String(currentHour).padStart(2, '0')}:00`
  const timeTo = `${String(nextHour).padStart(2, '0')}:00`
  
  return { timeFrom, timeTo }
}

export default function Calendar() {
  const { user } = useUserAuth()
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [editingEvent, setEditingEvent] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [showMonthPicker, setShowMonthPicker] = useState(false)
  const [events, setEvents] = useState([]) // all events for this user (or local)
  const [isDragging, setIsDragging] = useState(false)
  const [formData, setFormData] = useState(() => {
    const { timeFrom, timeTo } = getCurrentTimeRange()
    return {
      title: '',
      date: new Date(),
      timeFrom,
      timeTo,
      description: '',
      location: '',
      notes: ''
    }
  })

  // Debug: Log events state changes
  useEffect(() => {
    console.log('📊 Events state updated:', events.length, 'events')
    if (events.length > 0) {
      console.table(events.map(e => ({
        title: e.title,
        date: (e.eventAt?.toDate ? e.eventAt.toDate() : new Date(e.eventAt)).toLocaleDateString(),
        id: e.id
      })))
    }
  }, [events])

  // Firestore subscription when user is logged in
  useEffect(() => {
    if (!user?.uid) {
      // no remote subscription for anonymous user
      console.log('❌ No user logged in')
      return
    }

    console.log('✅ Setting up Firestore listener for user:', user.uid)

    // Query without orderBy to avoid composite index requirement
    const q = query(
      collection(db, 'events'),
      where('uid', '==', user.uid)
    )

    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      
      // Sort on client side instead
      docs.sort((a, b) => {
        const dateA = a.eventAt?.toDate ? a.eventAt.toDate() : new Date(a.eventAt)
        const dateB = b.eventAt?.toDate ? b.eventAt.toDate() : new Date(b.eventAt)
        return dateA - dateB
      })
      
      console.log('📅 Loaded events from Firestore:', docs.length)
      if (docs.length > 0) {
        console.log('First event:', docs[0].title, 'on', docs[0].eventAt)
      }
      setEvents(docs)
    }, (err) => {
      console.error('❌ Firestore snapshot error:', err)
      console.error('Error code:', err.code)
      console.error('Error message:', err.message)
    })

    return () => unsub()
  }, [user])

  // generate a calendar grid for currentMonth (dynamic rows based on month)
  const grid = useMemo(() => {
    const first = startOfMonth(currentMonth)
    const start = addDays(first, -first.getDay()) // back to Sunday
    
    // Calculate how many weeks we need
    const lastDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
    const lastDate = lastDayOfMonth.getDate()
    const firstDayOfWeek = first.getDay()
    
    // Total days needed = days before month starts + days in month
    const totalDaysNeeded = firstDayOfWeek + lastDate
    
    // Calculate number of weeks (round up to nearest week)
    const weeksNeeded = Math.ceil(totalDaysNeeded / 7)
    const totalDays = weeksNeeded * 7
    
    const days = []
    for (let i = 0; i < totalDays; i++) {
      days.push(addDays(start, i))
    }
    
    console.log('📊 Calendar info:', {
      month: currentMonth.toLocaleDateString('en-US', { month: 'long' }),
      weeksNeeded,
      totalDays,
      firstDayOfWeek
    })
    
    return days
  }, [currentMonth])

  function prevMonth() {
    setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))
  }
  function nextMonth() {
    setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))
  }

  function eventsForDay(d) {
    const dayEvents = events.filter(e => {
      const dt = e.eventAt?.toDate ? e.eventAt.toDate() : (e.eventAt instanceof Date ? e.eventAt : new Date(e.eventAt))
      const matches = sameDay(dt, d)
      return matches
    })
    
    // Debug log for selected date
    if (sameDay(d, selectedDate) && dayEvents.length > 0) {
      console.log(`📆 Events for ${d.toLocaleDateString()}:`, dayEvents.length)
    }
    
    return dayEvents
  }

  async function handleSubmit(formData) {
    try {
      // Validate formData
      if (!formData || !formData.title) {
        throw new Error('Event title is required')
      }

      // Use timeFrom for the main event date
      const [hh, mm] = (formData.timeFrom || '09:00').split(':')
      
      // Use local date components to avoid timezone issues
      let date = formData.date
      if (typeof date === 'string') {
        // If date is a string, parse it carefully
        const parts = date.split('-')
        date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]))
      } else if (!(date instanceof Date)) {
        date = new Date(date)
      }
      
      // Validate date
      if (isNaN(date.getTime())) {
        throw new Error('Invalid date')
      }
      
      // Create date using local timezone components (not UTC)
      const eventDate = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        parseInt(hh || '0', 10),
        parseInt(mm || '0', 10),
        0
      )
      
      console.log('🗓️ Date debug:', {
        formDataDate: formData.date,
        parsedDate: date.toLocaleDateString(),
        eventDate: eventDate.toLocaleDateString(),
        fullEventDate: eventDate.toString()
      })

      const eventData = {
        title: formData.title,
        description: formData.description || '',
        location: formData.location || '',
        notes: formData.notes || '',
        timeFrom: formData.timeFrom || '09:00',
        timeTo: formData.timeTo || '10:00',
        eventAt: eventDate,
        createdAt: new Date()
      }

      console.log('💾 Saving event:', {
        title: eventData.title,
        date: eventDate.toLocaleDateString(),
        timeFrom: eventData.timeFrom,
        timeTo: eventData.timeTo,
        user: user?.uid || 'anonymous'
      })

      if (editingEvent) {
        if (editingEvent.id.startsWith('local-')) {
          // Update local event
          setEvents(prev => prev.map(e => 
            e.id === editingEvent.id ? { ...e, ...eventData } : e
          ))
          console.log('✅ Local event updated')
        } else if (user?.uid) {
          // Update Firestore event
          await updateDoc(doc(db, 'events', editingEvent.id), eventData)
          console.log('✅ Event updated in Firestore:', editingEvent.id)
        } else {
          throw new Error('User not authenticated')
        }
      } else {
        if (user?.uid) {
          // Add new Firestore event
          const docRef = await addDoc(collection(db, 'events'), {
            uid: user.uid,
            ...eventData
          })
          console.log('✅ Event added to Firestore!')
          console.log('   ID:', docRef.id)
          console.log('   Title:', eventData.title)
          console.log('   Date:', eventDate.toLocaleDateString())
        } else {
          // Add new local event
          const id = `local-${Date.now()}`
          setEvents(prev => [...prev, { id, uid: null, ...eventData }])
          console.log('✅ Local event added:', id)
          console.log('Event added locally with ID:', id)
        }
      }

      // Reset form and close modal
      setFormData({
        title: '',
        date: new Date(),
        time: '12:00',
        description: '',
        location: '',
        notes: ''
      })
      setEditingEvent(null)
      setShowModal(false)
    } catch (err) {
      console.error('event operation failed', err)
      // Re-throw error so EventModal can catch it
      throw err
    }
  }

  function handleEditEvent(event) {
    const dt = event.eventAt?.toDate ? event.eventAt.toDate() : new Date(event.eventAt)
    setFormData({
      title: event.title || '',
      date: dt,
      timeFrom: event.timeFrom || dt.toLocaleTimeString('en-US', { hour12: false }).slice(0, 5),
      timeTo: event.timeTo || '',
      description: event.description || '',
      location: event.location || '',
      notes: event.notes || ''
    })
    setEditingEvent(event)
    setShowModal(true)
  }

  async function handleDelete(id) {
    // if id looks like server doc id (not starting with local-), try delete from firestore
    if (id && !String(id).startsWith('local-') && user?.uid) {
      try {
        await deleteDoc(doc(db, 'events', id))
      } catch (err) {
        console.error('delete error', err)
        alert('Failed to delete')
      }
    } else {
      setEvents(prev => prev.filter(e => e.id !== id))
    }
  }

  return (
    <div className="calendar-component">
      {/* Header */}
      <div className="d-flex align-items-center mb-3">
        <button className="btn btn-sm btn-outline-secondary me-2" onClick={prevMonth}>&lt;</button>
        <div 
          style={{flex:1, textAlign:'center', cursor: 'pointer'}}
          onClick={() => setShowMonthPicker(true)}
        >
          <strong>{currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</strong>
        </div>
        <button className="btn btn-sm btn-outline-secondary ms-2" onClick={nextMonth}>&gt;</button>
      </div>

      {/* Main Layout: Calendar on Left, Events on Right */}
      <div className="row">
        {/* Left Column: Calendar */}
        <div className="col-lg-8 col-md-7">
          <div className="weekdays text-muted" style={{display:'grid', gridTemplateColumns:'repeat(7,1fr)', textAlign:'center'}}>
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=> (
              <div key={d} style={{padding:'6px 4px'}}>{d}</div>
            ))}
          </div>

          <div className="calendar-grid" style={{display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:4}}>
        {grid.map((d,i) => {
          const isCurrentMonth = d.getMonth() === currentMonth.getMonth()
          const isSelected = sameDay(d, selectedDate)
          const dayEvents = eventsForDay(d)
          return (
            <div
              key={i}
              onClick={(e) => {
                // Create date at noon to avoid timezone issues
                const clickedDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0)
                
                // If clicked date is from different month, change to that month
                if (!isCurrentMonth) {
                  setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1))
                  console.log('📅 Changed to month:', d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }))
                }
                
                setSelectedDate(clickedDate)
              }}
              onDoubleClick={(e) => {
                // Open modal on double-click
                e.stopPropagation()
                // Create date at noon to avoid timezone issues
                const clickedDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0)
                const { timeFrom, timeTo } = getCurrentTimeRange()
                console.log('🖱️ Double-clicked date:', {
                  original: d.toLocaleDateString(),
                  created: clickedDate.toLocaleDateString(),
                  year: d.getFullYear(),
                  month: d.getMonth(),
                  date: d.getDate(),
                  timeFrom,
                  timeTo
                })
                setSelectedDate(clickedDate)
                // Set form date to clicked date with current time
                setFormData(prev => ({
                  ...prev,
                  date: clickedDate,
                  title: '',
                  timeFrom,
                  timeTo,
                  description: '',
                  location: '',
                  notes: ''
                }))
                setEditingEvent(null)
                setShowModal(true)
              }}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                e.currentTarget.style.backgroundColor = '#d4edda'
                e.currentTarget.style.borderColor = '#28a745'
                e.currentTarget.style.transform = 'scale(1.02)'
              }}
              onDragLeave={(e) => {
                e.currentTarget.style.backgroundColor = isSelected ? '#e9f5ff' : '#fff'
                e.currentTarget.style.borderColor = '#eee'
                e.currentTarget.style.transform = 'scale(1)'
              }}
              onDrop={async (e) => {
                e.preventDefault()
                e.currentTarget.style.backgroundColor = isSelected ? '#e9f5ff' : '#fff'
                e.currentTarget.style.borderColor = '#eee'
                e.currentTarget.style.transform = 'scale(1)'
                
                try {
                  const eventData = JSON.parse(e.dataTransfer.getData('text/plain'))
                  
                  console.log('📦 Event data received:', eventData)
                  
                  // Get original time from the event
                  let originalDate
                  if (eventData.eventAt?.seconds) {
                    // Firestore Timestamp
                    originalDate = new Date(eventData.eventAt.seconds * 1000)
                  } else if (eventData.eventAt?.toDate) {
                    originalDate = eventData.eventAt.toDate()
                  } else {
                    originalDate = new Date(eventData.eventAt)
                  }
                  
                  console.log('📅 Original date:', originalDate.toString())
                  console.log('🎯 Target day:', d.toString())
                  
                  // Validate original date
                  if (isNaN(originalDate.getTime())) {
                    throw new Error('Invalid original date')
                  }
                  
                  // Create new date with target day but preserve original time
                  // Ensure d is a valid Date object
                  const targetDay = new Date(d)
                  if (isNaN(targetDay.getTime())) {
                    throw new Error('Invalid target date')
                  }
                  
                  const targetDate = new Date(
                    targetDay.getFullYear(),
                    targetDay.getMonth(),
                    targetDay.getDate(),
                    originalDate.getHours(),
                    originalDate.getMinutes(),
                    originalDate.getSeconds(),
                    0
                  )
                  
                  console.log('✨ New date created:', targetDate.toString())
                  
                  // Validate target date
                  if (isNaN(targetDate.getTime())) {
                    throw new Error('Invalid target date created')
                  }
                  
                  console.log('🎯 Moving event:', {
                    title: eventData.title,
                    from: originalDate.toLocaleDateString(),
                    to: targetDate.toLocaleDateString(),
                    time: `${originalDate.getHours()}:${String(originalDate.getMinutes()).padStart(2, '0')}`
                  })
                  
                  // Update event
                  if (eventData.id.startsWith('local-')) {
                    setEvents(prev => prev.map(e => 
                      e.id === eventData.id ? { ...e, eventAt: targetDate } : e
                    ))
                    console.log('✅ Local event moved')
                  } else if (user?.uid) {
                    await updateDoc(doc(db, 'events', eventData.id), {
                      eventAt: targetDate
                    })
                    console.log('✅ Firestore event moved')
                  }
                } catch (err) {
                  console.error('❌ Failed to move event:', err)
                  console.error('Error details:', err.message)
                  alert('Failed to move event: ' + err.message)
                }
              }}
              style={{
                minHeight:80,
                padding:6,
                border: '1px solid #eee',
                background: isSelected ? '#e9f5ff' : '#fff',
                opacity: isCurrentMonth ? 1 : 0.5,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{fontSize:14, fontWeight:600}}>{d.getDate()}</div>
              <div style={{marginTop:6}}>
                {dayEvents.slice(0,3).map(ev => {
                  const timeText = ev.timeFrom ? ev.timeFrom.slice(0, 5) : ''
                  return (
                    <div 
                      key={ev.id} 
                      style={{
                        fontSize:11, 
                        cursor: 'move',
                        backgroundColor: '#f8f9fa',
                        padding: '3px 5px',
                        borderRadius: '3px',
                        marginBottom: '2px',
                        border: '1px solid #e0e0e0',
                        transition: 'all 0.2s ease'
                      }}
                      draggable="true"
                      onDragStart={(e) => {
                        e.stopPropagation()
                        setIsDragging(true)
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', JSON.stringify(ev))
                        e.currentTarget.style.opacity = '0.5'
                        console.log('🎬 Started dragging:', ev.title)
                      }}
                      onDragEnd={(e) => {
                        e.currentTarget.style.opacity = '1'
                        setTimeout(() => setIsDragging(false), 100)
                        console.log('🏁 Finished dragging:', ev.title)
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!isDragging) {
                          handleEditEvent(ev)
                        }
                      }}
                      onMouseDown={(e) => {
                        // Allow drag to start
                        e.stopPropagation()
                      }}
                    >
                      <div style={{overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontWeight: 600}}>
                        {ev.title}
                      </div>
                      {timeText && (
                        <div style={{fontSize: 10, color: '#666', marginTop: 1}}>
                          🕒 {timeText}
                        </div>
                      )}
                    </div>
                  )
                })}
                {dayEvents.length > 3 && <div style={{fontSize:12}}>+{dayEvents.length - 3} more</div>}
              </div>
            </div>
          )
        })}
      </div>
        </div>

        {/* Right Column: Events List */}
        <div className="col-lg-4 col-md-5">
          <div className="border rounded p-3" style={{backgroundColor: '#f8f9fa', minHeight: '400px', position: 'sticky', top: '20px', display: 'flex', flexDirection: 'column'}}>
            <div style={{flex: 1}}>
              <EventList 
                date={selectedDate}
                events={eventsForDay(selectedDate)}
                onDelete={handleDelete}
                onEdit={handleEditEvent}
              />
            </div>
            
            {/* Add Event Button */}
            <div className="mt-3 d-flex justify-content-center">
              <button className="btn btn-primary w-100" onClick={() => setShowModal(true)}>
                + Add Event
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Event Modal */}
      <EventModal
        showModal={showModal}
        formData={formData}
        setFormData={setFormData}
        editingEvent={editingEvent}
        onClose={() => {
          setShowModal(false)
          setEditingEvent(null)
          const { timeFrom, timeTo } = getCurrentTimeRange()
          setFormData({
            title: '',
            date: selectedDate || new Date(),
            timeFrom,
            timeTo,
            description: '',
            location: '',
            notes: ''
          })
        }}
        onSubmit={handleSubmit}
      />

      {/* Month/Year Picker Modal */}
      {showMonthPicker && (
        <div 
          className="modal show d-block" 
          style={{backgroundColor: 'rgba(0,0,0,0.5)'}}
          onClick={() => setShowMonthPicker(false)}
        >
          <div 
            className="modal-dialog modal-dialog-centered"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Select Month & Year</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowMonthPicker(false)}
                ></button>
              </div>
              <div className="modal-body">
                {/* Year Selector */}
                <div className="mb-3">
                  <label className="form-label">Year</label>
                  <select 
                    className="form-select"
                    value={currentMonth.getFullYear()}
                    onChange={(e) => {
                      const newYear = parseInt(e.target.value)
                      setCurrentMonth(new Date(newYear, currentMonth.getMonth(), 1))
                    }}
                  >
                    {Array.from({ length: 21 }, (_, i) => new Date().getFullYear() - 10 + i).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                {/* Month Selector */}
                <div className="mb-3">
                  <label className="form-label">Month</label>
                  <div className="row g-2">
                    {['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'].map((month, idx) => (
                      <div key={idx} className="col-4">
                        <button
                          className={`btn btn-sm w-100 ${
                            currentMonth.getMonth() === idx 
                              ? 'btn-primary' 
                              : 'btn-outline-secondary'
                          }`}
                          onClick={() => {
                            setCurrentMonth(new Date(currentMonth.getFullYear(), idx, 1))
                            setShowMonthPicker(false)
                          }}
                        >
                          {month.slice(0, 3)}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  className="btn btn-secondary" 
                  onClick={() => setShowMonthPicker(false)}
                >
                  Close
                </button>
                <button 
                  className="btn btn-primary" 
                  onClick={() => {
                    setCurrentMonth(new Date())
                    setShowMonthPicker(false)
                  }}
                >
                  Today
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}