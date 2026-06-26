import { Modal } from './Modal'
import { Button } from './Button'

export function ConfirmDialog({ open, title, description, onConfirm, onCancel }) {
  return (
    <Modal open={open} title={title} description={description} onClose={onCancel}>
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" onClick={onConfirm}>Delete</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </Modal>
  )
}
