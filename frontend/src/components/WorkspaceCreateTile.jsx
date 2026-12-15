import { Plus } from 'lucide-react'

function WorkspaceCreateTile({ title, description, onClick, compact = false }) {
  return (
    <button
      type="button"
      className={`workspace-create-tile${compact ? ' workspace-create-tile--compact' : ''}`}
      onClick={onClick}
    >
      <span className="workspace-create-tile-icon" aria-hidden="true">
        <Plus size={compact ? 24 : 36} strokeWidth={2.5} />
      </span>
      <span className="workspace-create-tile-copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
    </button>
  )
}

export default WorkspaceCreateTile
