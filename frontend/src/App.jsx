import './App.css'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom'
import axios from 'axios'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_URL,
})

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [token, setToken] = useState(
    localStorage.getItem('resume_token') || '',
  )
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('resume_user') || 'null'),
  )

  useEffect(() => {
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`
    } else {
      delete api.defaults.headers.common.Authorization
    }
  }, [token])

  useEffect(() => {
    if (token) localStorage.setItem('resume_token', token)
    else localStorage.removeItem('resume_token')
  }, [token])

  useEffect(() => {
    if (user) localStorage.setItem('resume_user', JSON.stringify(user))
    else localStorage.removeItem('resume_user')
  }, [user])

  const login = (authData) => {
    setToken(authData.token)
    setUser(authData.user)
  }

  const logout = async () => {
    try {
      if (token) await api.post('/auth/logout')
    } catch (error) {
      console.error('Logout request failed', error)
    } finally {
      setToken('')
      setUser(null)
    }
  }

  const value = useMemo(
    () => ({ token, user, login, logout }),
    [token, user],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}

function ProtectedRoute({ children, requiredRole }) {
  const { token, user } = useAuth()
  const location = useLocation()

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <Navigate
        to={user?.role === 'admin' ? '/admin' : '/dashboard'}
        replace
      />
    )
  }

  return children
}

function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const handleHomeClick = (event) => {
    event.preventDefault()
    navigate('/')
    window.setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
    }, 0)
  }

  return (
    <div className="app-shell">
      {!user && (
        <header className="topbar">
          <a href="/" className="brand" onClick={handleHomeClick}>
            <span className="brand-icon">▤</span>
            <span>ResumeManager</span>
          </a>

          <nav className="desktop-nav">
            <a href="/" onClick={handleHomeClick}>Home</a>
            <a href="/#features">Features</a>
            <a href="/#how-it-works">How It Works</a>
            <a href="/#about">About</a>
            <a href="/#contact">Contact</a>
          </nav>

          <div className="topbar-actions">
            <Link to="/login" className="gradient-btn small-btn">
              User Login
            </Link>
            <Link to="/admin-login" className="outline-btn small-btn">
              Admin Login
            </Link>
          </div>
        </header>
      )}

      {children}
    </div>
  )
}

function PasswordField({ value, onChange, name = 'password', placeholder = 'Enter your password', showPassword, setShowPassword }) {
  return (
    <div className="password-field">
      <input
        type={showPassword ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        title={showPassword ? 'Hide password' : 'Show password'}
      >
        {showPassword ? '◉' : '◌'}
      </button>
    </div>
  )
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    setMessage(
      'Password reset is not connected to the backend yet. The frontend option is ready, but a reset API and email/OTP service are required for a real password reset.'
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <div className="auth-card glass-card forgot-card">
        <div className="auth-card-icon">?</div>
        <h1>Forgot Password?</h1>
        <p className="auth-subtitle">
          Enter your registered email address to request a password reset.
        </p>

        <form className="card-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />
          </label>

          {message && <p className="info-text">{message}</p>}

          <button type="submit" className="gradient-btn full-btn">
            Send Reset Request
          </button>
        </form>

        <p className="auth-switch">
          Remember your password? <Link to="/login">Back to Login</Link>
        </p>
      </div>
    </div>
  )
}

function AuthForm({ mode }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const isRegister = mode === 'register'
  const expectedRole = mode === 'admin-login' ? 'admin' : 'user'

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (event) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login'
      const response = await api.post(endpoint, form)
      const authData = response.data.data

      if (!isRegister && authData.user?.role !== expectedRole) {
        setError(
          mode === 'admin-login'
            ? 'This account is not an administrator account.'
            : 'Please use the Admin Login for administrator accounts.',
        )
        return
      }

      login(authData)

      navigate(
        authData.user.role === 'admin' ? '/admin' : '/dashboard',
      )
    } catch (apiError) {
      setError(
        apiError.response?.data?.message || 'Authentication failed.',
      )
    } finally {
      setLoading(false)
    }
  }

  const title = isRegister
    ? 'Create your account'
    : mode === 'admin-login'
      ? 'Admin Login'
      : 'User Login'

  const subtitle = isRegister
    ? 'Start managing your resumes securely.'
    : mode === 'admin-login'
      ? 'Secure administrator access.'
      : 'Welcome back. Manage your resumes in one place.'

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <div className="auth-visual">
        <div className="auth-visual-icon">
          {mode === 'admin-login' ? '♜' : '◉'}
        </div>
        <span className="eyebrow">
          {mode === 'admin-login'
            ? 'SECURE ADMIN ACCESS'
            : isRegister
              ? 'RESUMEMANAGER'
              : 'WELCOME BACK'}
        </span>
        <h2>
          {mode === 'admin-login'
            ? 'Manage every resume from one secure place.'
            : 'Your resumes, organized and ready.'}
        </h2>
        <p>
          Upload, preview, download and manage resumes through a clean,
          secure workflow.
        </p>

        <div className="auth-feature-list">
          <div><span>✓</span> Secure role-based access</div>
          <div><span>✓</span> Fast resume management</div>
          <div><span>✓</span> PDF preview and download</div>
        </div>
      </div>

      <div className="auth-card glass-card">
        <div className="auth-card-icon">
          {mode === 'admin-login' ? '♜' : isRegister ? '+' : '◉'}
        </div>
        <h1>{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>

        <form className="card-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Full Name
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your name"
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
          </label>

          <label>
            Password
            <PasswordField
              value={form.password}
              onChange={handleChange}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
            />
          </label>

          {!isRegister && (
            <div className="password-options">
              <label className="remember-option">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>
          )}

          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="gradient-btn full-btn" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isRegister
                ? 'Create Account'
                : 'Login'}
          </button>
        </form>

        {isRegister ? (
          <p className="auth-switch">
            Already have an account? <Link to="/login">Login here</Link>
          </p>
        ) : mode === 'admin-login' ? (
          <p className="auth-switch">
            <Link to="/">← Back to Home</Link>
          </p>
        ) : (
          <div className="auth-bottom-links">
            <span>
              Don't have an account? <Link to="/register">Register here</Link>
            </span>
            <Link to="/admin-login">Admin Login</Link>
          </div>
        )}
      </div>
    </div>
  )
}

function LoginPage() {
  return <AuthForm mode="user-login" />
}

function AdminLoginPage() {
  return <AuthForm mode="admin-login" />
}

function RegisterPage() {
  return <AuthForm mode="register" />
}

function FeatureCard({ icon, title, text }) {
  return (
    <div className="feature-card glass-card">
      <div className="feature-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}

function LandingPage() {
  return (
    <main>
      <section className="hero-section">
        <div className="hero-content">
          <span className="eyebrow hero-eyebrow">SMART. SECURE. SIMPLE.</span>
          <h1>
            Manage Your Resumes
            <br />
            <span>Smarter,</span> Faster, Better
          </h1>
          <p>
            Upload, organize, preview and manage your resumes with ease.
            Built for users and administrators.
          </p>

          <div className="hero-actions">
            <Link to="/login" className="gradient-btn">
              ◉ User Login
            </Link>
            <Link to="/admin-login" className="outline-btn">
              ♜ Admin Login
            </Link>
          </div>

          <div className="hero-trust">
            <span>✓ Secure</span>
            <span>✓ Easy Upload</span>
            <span>✓ Quick Download</span>
          </div>
        </div>

        <div className="hero-art">
          <div className="hero-glow" />
          <div className="resume-illustration">
            <div className="folder-shape">
              <div className="resume-paper">
                <div className="paper-avatar">●</div>
                <div className="paper-lines">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className="paper-chart">
                  <b />
                  <b />
                  <b />
                  <b />
                </div>
              </div>
              <div className="shield">✓</div>
            </div>
          </div>
          <div className="floating-cloud">☁</div>
          <div className="floating-file">▤</div>
        </div>
      </section>

      <section id="features" className="features-section">
        <div className="section-heading">
          <span className="eyebrow">WHY RESUMEMANAGER?</span>
          <h2>Everything you need to manage resumes</h2>
          <p>Simple tools designed around the workflow you already use.</p>
        </div>

        <div className="feature-grid">
          <FeatureCard
            icon="☁"
            title="Easy Upload"
            text="Upload PDF, DOC and DOCX resumes quickly and securely."
          />
          <FeatureCard
            icon="▣"
            title="Organized Storage"
            text="Keep every uploaded resume organized and accessible."
          />
          <FeatureCard
            icon="✓"
            title="Secure & Private"
            text="Role-based access keeps user and administrator data separated."
          />
          <FeatureCard
            icon="↓"
            title="Quick Download"
            text="Preview PDFs and download resumes individually or as a ZIP."
          />
        </div>
      </section>

      <section id="how-it-works" className="steps-section">
        <div className="section-heading">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>From upload to management in four steps</h2>
        </div>

        <div className="steps-grid">
          {[
            ['01', 'Create Account', 'Sign up and log in to your account.'],
            ['02', 'Upload Resumes', 'Upload your supported resume files.'],
            ['03', 'Manage Resumes', 'Preview, download or delete resumes.'],
            ['04', 'Secure Access', 'Your data stays protected by role-based access.'],
          ].map(([number, title, text], index) => (
            <div className="step-item" key={number}>
              <div className="step-icon">{index === 0 ? '◉' : index === 1 ? '☁' : index === 2 ? '▣' : '✓'}</div>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="about" className="cta-section">
        <div>
          <span className="eyebrow">RESUMEMANAGER</span>
          <h2>Take control of your resumes today.</h2>
          <p>Upload, preview and manage everything from one dashboard.</p>
          <Link to="/register" className="light-btn">
            Get Started Now →
          </Link>
        </div>
        <div className="cta-screen">
          <div className="mini-window">
            <div className="mini-top" />
            <div className="mini-row"><i /><span /><b /></div>
            <div className="mini-row"><i /><span /><b /></div>
            <div className="mini-row"><i /><span /><b /></div>
          </div>
        </div>
      </section>

      <footer id="contact" className="site-footer">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span className="brand-icon">▤</span>
            <span>ResumeManager</span>
          </Link>
          <p>A smart and secure way to manage resumes for users and administrators.</p>
        </div>

        <div className="footer-column">
          <h4>Quick Links</h4>
          <a href="/#features">Features</a>
          <a href="/#how-it-works">How It Works</a>
          <a href="/#about">About</a>
        </div>

        <div className="footer-column">
          <h4>For Users</h4>
          <Link to="/login">User Login</Link>
          <Link to="/register">Register</Link>
        </div>

        <div className="footer-column">
          <h4>For Admins</h4>
          <Link to="/admin-login">Admin Login</Link>
        </div>

        <div className="footer-column">
          <h4>Contact Us</h4>
          <span>✉ support@resumemanager.com</span>
          <span>⌖ India</span>
        </div>

        <div className="footer-bottom">
          © 2026 ResumeManager. All rights reserved.
        </div>
      </footer>
    </main>
  )
}

function PreviewModal({ preview, onClose }) {
  useEffect(() => {
    if (!preview) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [preview, onClose])

  if (!preview) return null

  const isPdf =
    preview.fileType?.toLowerCase().includes('pdf') ||
    preview.name?.toLowerCase().endsWith('.pdf')

  return (
    <div className="preview-overlay" onMouseDown={onClose}>
      <div className="preview-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="preview-header">
          <div>
            <span className="preview-label">RESUME PREVIEW</span>
            <h3>{preview.name}</h3>
          </div>

          <button type="button" className="icon-btn" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="preview-body">
          {isPdf ? (
            <iframe
              title={`Preview of ${preview.name}`}
              src={preview.url}
              className="pdf-frame"
            />
          ) : (
            <div className="preview-unavailable">
              <div className="preview-big-icon">▤</div>
              <h3>Preview is available for PDF files</h3>
              <p>This file type can still be downloaded normally.</p>
              <a href={preview.url} download={preview.name} className="gradient-btn">
                Download File
              </a>
            </div>
          )}
        </div>

        <div className="preview-footer">
          <span>{preview.fileType || 'Resume file'}</span>
          <div>
            <a href={preview.url} download={preview.name} className="gradient-btn small-btn">
              Download
            </a>
            <button type="button" className="secondary small-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function createBlobUrl(response) {
  return window.URL.createObjectURL(new Blob([response.data]))
}

function UserDashboard() {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)

  const fetchResumes = async () => {
    try {
      const response = await api.get('/resumes/my')
      setResumes(response.data.data || [])
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to load resumes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchResumes()
  }, [])

  const handleUpload = async (event) => {
    event.preventDefault()
    if (!file) return

    setUploading(true)
    setError('')

    const formData = new FormData()
    formData.append('resume', file)

    try {
      await api.post('/resumes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setFile(null)
      event.target.reset()
      await fetchResumes()
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Resume upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleDownload = async (resumeId, originalName) => {
    try {
      const response = await api.get(`/resumes/${resumeId}/download`, {
        responseType: 'blob',
      })

      const url = createBlobUrl(response)
      const link = document.createElement('a')
      link.href = url
      link.download = originalName || 'resume.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Download failed.')
    }
  }

 const handlePreview = async (resume) => {
  if (!resume.original_name?.toLowerCase().endsWith('.pdf')) {
    setError('Live preview is currently available for PDF resumes.')
    return
  }

  try {
    setError('')

    const response = await api.get(
      `/resumes/${resume.id}/download`,
      {
        responseType: 'blob',
      }
    )

    const pdfBlob = new Blob(
      [response.data],
      { type: 'application/pdf' }
    )

    const pdfUrl = window.URL.createObjectURL(pdfBlob)

    window.open(
      pdfUrl,
      '_blank',
      'noopener,noreferrer'
    )

    setTimeout(() => {
      window.URL.revokeObjectURL(pdfUrl)
    }, 60000)
  } catch (apiError) {
    console.error('Preview failed:', apiError)

    setError(
      apiError.response?.data?.message ||
      'Preview failed.'
    )
  }
}

  const closePreview = () => {
    if (preview?.url) window.URL.revokeObjectURL(preview.url)
    setPreview(null)
  }

  const handleDelete = async (resumeId) => {
    try {
      await api.delete(`/resumes/${resumeId}`)
      await fetchResumes()
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to delete resume.')
    }
  }

  const totalSize = resumes.reduce((sum, resume) => sum + (resume.file_size || 0), 0)

  return (
    <>
      <DashboardShell
        title="Dashboard"
        subtitle="Welcome back. Manage your resumes from one place."
        links={[
          ['Dashboard', '/dashboard', '⌂'],
          ['My Resumes', '/dashboard', '▤'],
        ]}
      >
        <div className="stats-grid">
          <StatCard icon="▤" label="Total Resumes" value={resumes.length} />
          <StatCard
            icon="◈"
            label="Total Size"
            value={`${(totalSize / 1024 / 1024).toFixed(2)} MB`}
          />
          <StatCard
            icon="◷"
            label="Latest Upload"
            value={resumes[0]?.uploaded_at ? new Date(resumes[0].uploaded_at).toLocaleDateString() : '—'}
          />
          <StatCard icon="◉" label="Account Type" value="User" />
        </div>

        <div className="dashboard-two-column">
          <section className="dashboard-card">
            <div className="card-heading">
              <div>
                <span className="eyebrow">UPLOAD</span>
                <h2>Upload New Resume</h2>
              </div>
            </div>

            <form onSubmit={handleUpload} className="upload-zone">
              <div className="upload-icon">☁</div>
              <h3>Upload your resume</h3>
              <p>Drag & drop or select a file</p>

              <label className="gradient-btn upload-button">
                Choose File
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(event) => setFile(event.target.files[0])}
                  hidden
                />
              </label>

              {file && <strong className="selected-file">{file.name}</strong>}

              <small>PDF, DOC, DOCX</small>

              <button type="submit" className="gradient-btn upload-submit" disabled={uploading || !file}>
                {uploading ? 'Uploading...' : 'Upload Resume'}
              </button>
            </form>

            {error && <p className="error-text">{error}</p>}
          </section>

          <section className="dashboard-card">
            <div className="card-heading">
              <div>
                <span className="eyebrow">LIBRARY</span>
                <h2>My Resumes</h2>
              </div>
              <button type="button" className="refresh-btn" onClick={fetchResumes}>↻ Refresh</button>
            </div>

            {loading ? (
              <div className="empty-state">Loading resumes...</div>
            ) : resumes.length === 0 ? (
              <div className="empty-state">
                <div>▤</div>
                <h3>No resumes yet</h3>
                <p>Upload your first resume to see it here.</p>
              </div>
            ) : (
              <div className="resume-list">
                {resumes.map((resume) => (
                  <div key={resume.id} className="resume-card">
                    <div className="file-info">
                      <div className="file-icon">PDF</div>
                      <div>
                        <strong>{resume.original_name}</strong>
                        <p>{resume.file_type || 'Resume'}</p>
                        <small>{Math.round((resume.file_size || 0) / 1024)} KB</small>
                      </div>
                    </div>

                    <div className="inline-actions">
                      {resume.original_name?.toLowerCase().endsWith('.pdf') && (
                        <button
                          type="button"
                          className="preview-btn"
                          onClick={() => handlePreview(resume)}
                          title="Preview"
                        >
                          ◉
                        </button>
                      )}

                      <button
                        type="button"
                        className="download-btn"
                        onClick={() => handleDownload(resume.id, resume.original_name)}
                        title="Download"
                      >
                        ↓
                      </button>

                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => handleDelete(resume.id)}
                        title="Delete"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </DashboardShell>

      <PreviewModal preview={preview} onClose={closePreview} />
    </>
  )
}

function StatCard({ icon, label, value }) {
  return (
    <div className="stat-card glass-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  )
}

function DashboardShell({ children, title, subtitle, links }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="dashboard-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <Link to="/" className="brand sidebar-brand">
          <span className="brand-icon">▤</span>
          <span>ResumeManager</span>
        </Link>

        <nav className="sidebar-nav">
          {links.map(([label, path, icon]) => (
            <Link key={label} to={path} className={label === title || (title === 'Dashboard' && label === 'Dashboard') ? 'active' : ''}>
              <span>{icon}</span>
              {label}
            </Link>
          ))}
        </nav>

        <button type="button" className="sidebar-logout" onClick={handleLogout}>
          ↪ Logout
        </button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header">
          <button type="button" className="mobile-menu" onClick={() => setSidebarOpen((v) => !v)}>
            ☰
          </button>
          <div>
            <span className="eyebrow">RESUMEMANAGER</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="dashboard-user">
            <div className="avatar">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</div>
            <div>
              <strong>{user?.name || 'User'}</strong>
              <span>{user?.role || 'user'}</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </section>
    </div>
  )
}

function AdminDashboard() {
  const [users, setUsers] = useState([])
  const [resumes, setResumes] = useState([])
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)

  const fetchAdminData = async () => {
    try {
      const [usersResponse, resumesResponse] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/resumes'),
      ])

      setUsers(usersResponse.data.data.users || [])
      setResumes(resumesResponse.data.data.resumes || [])
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to load admin data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAdminData()
  }, [])

  const toggleSelection = (resumeId) => {
    setSelected((prev) =>
      prev.includes(resumeId)
        ? prev.filter((id) => id !== resumeId)
        : [...prev, resumeId],
    )
  }

  const handleAdminDownload = async (resumeId, originalName) => {
    try {
      const response = await api.get(`/admin/resumes/${resumeId}/download`, {
        responseType: 'blob',
      })

      const url = createBlobUrl(response)
      const link = document.createElement('a')
      link.href = url
      link.download = originalName || 'resume.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Download failed.')
    }
  }

  const handleAdminPreview = async (resume) => {
  if (!resume.original_name?.toLowerCase().endsWith('.pdf')) {
    setError('Live preview is currently available for PDF resumes.')
    return
  }

  try {
    setError('')

    const response = await api.get(
      `/admin/resumes/${resume.id}/download`,
      {
        responseType: 'blob',
      }
    )

    const pdfBlob = new Blob(
      [response.data],
      { type: 'application/pdf' }
    )

    const pdfUrl = window.URL.createObjectURL(pdfBlob)

    window.open(
      pdfUrl,
      '_blank',
      'noopener,noreferrer'
    )

    setTimeout(() => {
      window.URL.revokeObjectURL(pdfUrl)
    }, 60000)

  } catch (apiError) {
    console.error('Admin preview failed:', apiError)

    setError(
      apiError.response?.data?.message ||
      'Preview failed.'
    )
  }
}

  const closePreview = () => {
    if (preview?.url) window.URL.revokeObjectURL(preview.url)
    setPreview(null)
  }

  const handleZipDownload = async () => {
    try {
      const response = await api.post(
        '/admin/resumes/zip',
        { resumeIds: selected },
        { responseType: 'blob' },
      )

      const url = createBlobUrl(response)
      const link = document.createElement('a')
      link.href = url
      link.download = 'resumes.zip'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'ZIP download failed.')
    }
  }

  const handleDelete = async (resumeId) => {
    try {
      await api.delete(`/admin/resumes/${resumeId}`)
      setSelected((prev) => prev.filter((id) => id !== resumeId))
      await fetchAdminData()
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Unable to delete resume.')
    }
  }

  if (loading) {
    return <div className="admin-loading">Loading admin dashboard...</div>
  }

  const totalSize = resumes.reduce((sum, resume) => sum + (resume.file_size || 0), 0)

  return (
    <>
      <DashboardShell
        title="Admin Dashboard"
        subtitle="Manage users and resumes from one secure control center."
        links={[
          ['Admin Dashboard', '/admin', '⌂'],
          ['Users', '/admin', '◉'],
          ['All Resumes', '/admin', '▤'],
        ]}
      >
        {error && <p className="error-text admin-error">{error}</p>}

        <div className="stats-grid">
          <StatCard icon="◉" label="Total Users" value={users.length} />
          <StatCard icon="▤" label="Total Resumes" value={resumes.length} />
          <StatCard icon="◈" label="Total Size" value={`${(totalSize / 1024 / 1024).toFixed(2)} MB`} />
          <StatCard icon="↓" label="Selected" value={selected.length} />
        </div>

        <div className="admin-panels">
          <section className="dashboard-card">
            <div className="card-heading">
              <div>
                <span className="eyebrow">ACCOUNT DIRECTORY</span>
                <h2>Users</h2>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td><span className="role-pill">{user.role}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dashboard-card">
            <div className="card-heading">
              <div>
                <span className="eyebrow">RESUME LIBRARY</span>
                <h2>All Resumes</h2>
              </div>
              <button
                type="button"
                className="gradient-btn small-btn"
                onClick={handleZipDownload}
                disabled={selected.length === 0}
              >
                ↓ Download ZIP
              </button>
            </div>

            <div className="resume-list">
              {resumes.length === 0 ? (
                <div className="empty-state">
                  <h3>No resumes available</h3>
                </div>
              ) : (
                resumes.map((resume) => (
                  <div key={resume.id} className="resume-card admin-resume-card">
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={selected.includes(resume.id)}
                        onChange={() => toggleSelection(resume.id)}
                      />
                    </label>

                    <div className="file-info">
                      <div className="file-icon">PDF</div>
                      <div>
                        <strong>{resume.original_name}</strong>
                        <p>{resume.user_name}</p>
                        <small>{resume.user_email}</small>
                      </div>
                    </div>

                    <div className="inline-actions">
                      {resume.original_name?.toLowerCase().endsWith('.pdf') && (
                        <button
                          type="button"
                          className="preview-btn"
                          onClick={() => handleAdminPreview(resume)}
                          title="Preview"
                        >
                          ◉
                        </button>
                      )}

                      <button
                        type="button"
                        className="download-btn"
                        onClick={() => handleAdminDownload(resume.id, resume.original_name)}
                        title="Download"
                      >
                        ↓
                      </button>

                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => handleDelete(resume.id)}
                        title="Delete"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </DashboardShell>

      <PreviewModal preview={preview} onClose={closePreview} />
    </>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin-login" element={<AdminLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute requiredRole="user">
                  <UserDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
