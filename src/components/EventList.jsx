import React from 'react'

export default function EventItem({ event, onDelete, onEdit }) {
  const dt = event.eventAt?.toDate ? event.eventAt.toDate() : (event.eventAt instanceof Date ? event.eventAt : new Date(event.eventAt))
  
  // Display time range if available
  const timeDisplay = event.timeFrom && event.timeTo 
    ? `${event.timeFrom} - ${event.timeTo}`
    : dt.toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'})
  
  return (
    <li className="list-group-item" key={event.id}>
      <div className="d-flex justify-content-between align-items-start">
        <div style={{flex: 1}}>
          <div className="d-flex justify-content-between align-items-center">
            <div style={{fontWeight:600}}>{event.title}</div>
            <div className="text-muted" style={{fontSize:14}}>
              🕒 {timeDisplay}
            </div>
          </div>
          {event.location && (
            <div className="text-muted mt-1" style={{fontSize:14}}>
              <i className="bi bi-geo-alt"></i> {event.location}
            </div>
          )}
          {event.description && <div className="mt-1" style={{fontSize:14}}>{event.description}</div>}
          {event.notes && <div className="mt-1 text-muted" style={{fontSize:13}}>{event.notes}</div>}
        </div>
        <div className="ms-3 d-flex gap-2">
          <button 
            className="btn btn-sm btn-outline-primary" 
            onClick={() => onEdit(event)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-outline-danger" 
            onClick={() => onDelete(event.id)}
          >
            Delete
          </button>
        </div>
      </div>
    </li>
  )
}

export function EventList({ date, events, onDelete, onEdit }) {
  return (
    <div className="mt-3">
      <h6 className="mb-3">
        Events on {date.toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}
      </h6>
      {events.length === 0 && <div className="text-muted">No events scheduled</div>}
      <ul className="list-group">
        {events.map(event => (
          <EventItem 
            key={event.id} 
            event={event} 
            onDelete={onDelete} 
            onEdit={onEdit}
          />
        ))}
      </ul>
    </div>
  )
}