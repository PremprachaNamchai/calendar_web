import React from 'react'

export default function EventModal({
  showModal,
  formData,
  setFormData,
  editingEvent,
  onClose,
  onSubmit
}) {
  if (!showModal) return null

  return (
    <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{editingEvent ? 'Edit Event' : 'Add Event'}</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label">Date</label>
                <input 
                  type="date" 
                  className="form-control"
                  value={formData.date instanceof Date ? formData.date.toISOString().split('T')[0] : ''}
                  onChange={e => setFormData({
                    ...formData,
                    date: new Date(e.target.value)
                  })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Time From</label>
                <input 
                  type="time" 
                  className="form-control" 
                  value={formData.timeFrom || '09:00'}
                  onChange={e => setFormData({
                    ...formData,
                    timeFrom: e.target.value
                  })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Time To</label>
                <input 
                  type="time" 
                  className="form-control" 
                  value={formData.timeTo || '10:00'}
                  onChange={e => setFormData({
                    ...formData,
                    timeTo: e.target.value
                  })}
                />
              </div>
              <div className="col-12">
                <label className="form-label">Event Title</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter event title"
                  value={formData.title}
                  onChange={e => setFormData({
                    ...formData,
                    title: e.target.value
                  })}
                />
              </div>
              <div className="col-12">
                <label className="form-label">Location (optional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Add event location"
                  value={formData.location}
                  onChange={e => setFormData({
                    ...formData,
                    location: e.target.value
                  })}
                />
              </div>
              <div className="col-12">
                <label className="form-label">Description (optional)</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Add event description"
                  value={formData.description}
                  onChange={e => setFormData({
                    ...formData,
                    description: e.target.value
                  })}
                ></textarea>
              </div>
              <div className="col-12">
                <label className="form-label">Additional Notes (optional)</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Add additional notes"
                  value={formData.notes}
                  onChange={e => setFormData({
                    ...formData,
                    notes: e.target.value
                  })}
                ></textarea>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={async () => {
              // Validate form
              if (!formData.title) {
                alert('Please enter an event title')
                return
              }
              
              // Show loading state
              const submitButton = document.querySelector('.modal-footer .btn-primary')
              const originalText = submitButton.innerHTML
              if (submitButton) {
                submitButton.disabled = true
                submitButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...'
              }
              
              try {
                // Call onSubmit and wait for it
                await onSubmit(formData)
                
                // Show success message only after successful save
                const toast = document.createElement('div')
                toast.className = 'toast show position-fixed bottom-0 end-0 m-3'
                toast.setAttribute('role', 'alert')
                toast.innerHTML = `
                  <div class="toast-header bg-success text-white">
                    <strong class="me-auto">Success</strong>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
                  </div>
                  <div class="toast-body">
                    Event ${editingEvent ? 'updated' : 'added'} successfully!
                  </div>
                `
                document.body.appendChild(toast)
                setTimeout(() => {
                  toast.remove()
                }, 3000)
              } catch (err) {
                console.error('Save failed:', err)
                
                // Show error message
                const toast = document.createElement('div')
                toast.className = 'toast show position-fixed bottom-0 end-0 m-3'
                toast.setAttribute('role', 'alert')
                toast.innerHTML = `
                  <div class="toast-header bg-danger text-white">
                    <strong class="me-auto">Error</strong>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
                  </div>
                  <div class="toast-body">
                    Failed to save event. Please try again.
                  </div>
                `
                document.body.appendChild(toast)
                setTimeout(() => {
                  toast.remove()
                }, 3000)
                
                // Restore button state
                if (submitButton) {
                  submitButton.disabled = false
                  submitButton.innerHTML = originalText
                }
              }
            }}>
              {editingEvent ? 'Save Changes' : 'Add Event'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}