import { useState } from 'react'
import { Download, ShieldCheck } from 'lucide-react'
import { exportWorkspaceData } from '../services/workspace'
import './WorkspacePages.css'
import './Settings.css'

function Settings({ user }) {
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [exporting, setExporting] = useState(false)

  async function handleExport() {
    setError('')
    setNotice('')
    setExporting(true)
    try {
      const backup = await exportWorkspaceData()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `devnest-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setNotice('Workspace backup downloaded.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="dashboard workspace-page">
      <header className="workspace-page-header">
        <div>
          <p className="eyebrow">ACCOUNT</p>
          <h1>Settings</h1>
          <p>Manage your account details and download a backup of your workspace.</p>
        </div>
      </header>

      {error && <div className="workspace-error" role="alert">{error}</div>}
      {notice && <div className="settings-success" role="status">{notice}</div>}

      <section className="settings-grid">
        <article className="settings-panel">
          <div className="settings-panel-header">
            <div>
              <p className="eyebrow">PROFILE</p>
              <h2>Account Details</h2>
            </div>
            <ShieldCheck size={19} color="var(--info-text)" />
          </div>
          <div className="settings-account-rows">
            <div className="settings-account-row">
              <span>Name</span>
              <strong>{user?.name}</strong>
            </div>
            <div className="settings-account-row">
              <span>Email</span>
              <strong>{user?.email}</strong>
            </div>
            <div className="settings-account-row">
              <span>Workspace access</span>
              <strong>All features available</strong>
            </div>
          </div>
        </article>

        <article className="settings-panel">
          <div className="settings-panel-header">
            <div>
              <p className="eyebrow">WORKSPACE BACKUP</p>
              <h2>Export your data</h2>
            </div>
            <Download size={19} color="var(--text-muted)" />
          </div>
          <p className="settings-note">
            Download your tasks, habits, DSA progress, subjects, projects, skills, hackathons, and applications as JSON.
          </p>
          <div className="settings-actions">
            <button
              type="button"
              className="workspace-primary"
              onClick={handleExport}
              disabled={exporting}
            >
              <Download size={16} />
              {exporting ? 'Preparing backup...' : 'Download JSON Backup'}
            </button>
          </div>
        </article>
      </section>
    </main>
  )
}

export default Settings
