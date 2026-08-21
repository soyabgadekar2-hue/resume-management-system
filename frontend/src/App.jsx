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

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_URL,
})

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [token, setToken] = useState(
    localStorage.getItem('resume_token') || ''
  )

  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('resume_user') || 'null')
  )

  useEffect(() => {
    if (token) {
      api.defaults.headers.common.Authorization = `Bearer ${token}`
    } else {
      delete api.defaults.headers.common.Authorization
    }
  }, [token])

  useEffect(() => {
    localStorage.setItem('resume_token', token)
  }, [token])

  useEffect(() => {
    localStorage.setItem(
      'resume_user',
      JSON.stringify(user || null)
    )
  }, [user])

  const login = (authData) => {
    setToken(authData.token)
    setUser(authData.user)
  }

  const logout = async () => {
    try {
      if (token) {
        await api.post('/auth/logout')
      }
    } catch (error) {
      console.error('Logout request failed', error)
    } finally {
      setToken('')
      setUser(null)
    }
  }

  const value = useMemo(
    () => ({
      token,
      user,
      login,
      logout,
    }),
    [token, user]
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
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}

function ProtectedRoute({ children, requiredRole }) {
  const { token, user } = useAuth()
  const location = useLocation()

  if (!token) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    )
  }

  if (
    requiredRole &&
    user?.role !== requiredRole
  ) {
    return (
      <Navigate
        to={
          user?.role === 'admin'
            ? '/admin'
            : '/dashboard'
        }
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

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>Resume Management System</h1>
        </div>

        <div className="topbar-actions">
          {user ? (
            <>
              <span className="user-badge">
                {user.name}
              </span>

              <span className="user-role">
                {user.role}
              </span>

              <button
                type="button"
                className="secondary"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="secondary"
            >
              Login
            </Link>
          )}
        </div>
      </header>

      {children}
    </div>
  )
}

function AuthForm({ isRegister }) {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
      const endpoint = isRegister
        ? '/auth/register'
        : '/auth/login'

      const response = await api.post(
        endpoint,
        form
      )

      login(response.data.data)

      navigate(
        response.data.data.user.role === 'admin'
          ? '/admin'
          : '/dashboard'
      )
    } catch (apiError) {
      setError(
        apiError.response?.data?.message ||
          'Authentication failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-panel">
      <h2>
        {isRegister
          ? 'Create account'
          : 'Welcome back'}
      </h2>

      <form
        className="card-form"
        onSubmit={handleSubmit}
      >
        {isRegister && (
          <label>
            Name

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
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
            required
          />
        </label>

        <label>
          Password

          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
          />
        </label>

        {error && (
          <p className="error-text">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
        >
          {loading
            ? 'Please wait...'
            : isRegister
              ? 'Register'
              : 'Login'}
        </button>
      </form>

      <p className="muted-link">
        {isRegister
          ? 'Already have an account?'
          : 'Need an account?'}{' '}

        <Link
          to={
            isRegister
              ? '/login'
              : '/register'
          }
        >
          {isRegister
            ? 'Login'
            : 'Register'}
        </Link>
      </p>
    </div>
  )
}

function LoginPage() {
  return <AuthForm isRegister={false} />
}

function RegisterPage() {
  return <AuthForm isRegister />
}

function UserDashboard() {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState(null)

  const fetchResumes = async () => {
    try {
      const response = await api.get(
        '/resumes/my'
      )

      setResumes(
        response.data.data || []
      )
    } catch (apiError) {
      setError(
        apiError.response?.data?.message ||
          'Unable to load resumes.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchResumes()
  }, [])

  const handleUpload = async (event) => {
    event.preventDefault()

    if (!file) {
      return
    }

    setUploading(true)
    setError('')

    const formData = new FormData()

    formData.append(
      'resume',
      file
    )

    try {
      await api.post(
        '/resumes',
        formData,
        {
          headers: {
            'Content-Type':
              'multipart/form-data',
          },
        }
      )

      setFile(null)

      event.target.reset()

      await fetchResumes()
    } catch (apiError) {
      setError(
        apiError.response?.data?.message ||
          'Resume upload failed.'
      )
    } finally {
      setUploading(false)
    }
  }

  const handleDownload = async (
    resumeId,
    originalName
  ) => {
    try {
      const response = await api.get(
        `/resumes/${resumeId}/download`,
        {
          responseType: 'blob',
        }
      )

      const blob = new Blob([
        response.data,
      ])

      const url =
        window.URL.createObjectURL(
          blob
        )

      const link =
        document.createElement('a')

      link.href = url

      link.download =
        originalName || 'resume.pdf'

      document.body.appendChild(link)

      link.click()

      link.remove()

      window.URL.revokeObjectURL(url)
    } catch (apiError) {
      setError(
        apiError.response?.data?.message ||
          'Download failed.'
      )
    }
  }

  const handleDelete = async (
    resumeId
  ) => {
    try {
      await api.delete(
        `/resumes/${resumeId}`
      )

      await fetchResumes()
    } catch (apiError) {
      setError(
        apiError.response?.data?.message ||
          'Unable to delete resume.'
      )
    }
  }

  return (
    <div className="page-grid">
      <section className="panel">
        <h2>Upload Resume</h2>

        <form
          onSubmit={handleUpload}
          className="card-form"
        >
          <label>
            Select file

            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(event) =>
                setFile(
                  event.target.files[0]
                )
              }
            />
          </label>

          <button
            type="submit"
            disabled={
              uploading || !file
            }
          >
            {uploading
              ? 'Uploading...'
              : 'Upload resume'}
          </button>
        </form>

        {error && (
          <p className="error-text">
            {error}
          </p>
        )}
      </section>

      <section className="panel">
        <h2>My Resumes</h2>

        {loading ? (
          <p>Loading...</p>
        ) : resumes.length === 0 ? (
          <p>
            No resumes uploaded yet.
          </p>
        ) : (
          <div className="resume-list">
            {resumes.map(
              (resume) => (
                <div
                  key={resume.id}
                  className="resume-card"
                >
                  <div>
                    <strong>
                      {
                        resume.original_name
                      }
                    </strong>

                    <p>
                      {
                        resume.file_type
                      }
                    </p>

                    <small>
                      {Math.round(
                        (resume.file_size ||
                          0) / 1024
                      )}{' '}
                      KB
                    </small>
                  </div>

                  <div className="inline-actions">
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload(
                          resume.id,
                          resume.original_name
                        )
                      }
                    >
                      Download
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        handleDelete(
                          resume.id
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}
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

  const fetchAdminData = async () => {
    try {
      const [
        usersResponse,
        resumesResponse,
      ] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/resumes'),
      ])

      setUsers(
        usersResponse.data.data.users ||
          []
      )

      setResumes(
        resumesResponse.data.data.resumes ||
          []
      )
    } catch (apiError) {
      setError(
        apiError.response?.data?.message ||
          'Unable to load admin data.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAdminData()
  }, [])

  /*
    ADMIN SINGLE RESUME DOWNLOAD
  */
  const handleAdminDownload = async (
    resumeId,
    originalName
  ) => {
    console.log(
      'Admin download clicked:',
      resumeId
    )

    try {
      const response = await api.get(
        `/admin/resumes/${resumeId}/download`,
        {
          responseType: 'blob',
        }
      )

      const blob = new Blob([
        response.data,
      ])

      const url =
        window.URL.createObjectURL(
          blob
        )

      const link =
        document.createElement('a')

      link.href = url

      link.download =
        originalName || 'resume.pdf'

      document.body.appendChild(link)

      link.click()

      link.remove()

      window.URL.revokeObjectURL(url)
    } catch (apiError) {
      console.error(
        'Admin download error:',
        apiError
      )

      setError(
        apiError.response?.data?.message ||
          'Download failed.'
      )
    }
  }

  const toggleSelection = (
    resumeId
  ) => {
    setSelected((prev) =>
      prev.includes(resumeId)
        ? prev.filter(
            (id) => id !== resumeId
          )
        : [
            ...prev,
            resumeId,
          ]
    )
  }

  const handleZipDownload =
    async () => {
      if (selected.length === 0) {
        return
      }

      try {
        const response =
          await api.post(
            '/admin/resumes/zip',
            {
              resumeIds: selected,
            },
            {
              responseType:
                'blob',
            }
          )

        const blob = new Blob([
          response.data,
        ])

        const url =
          window.URL.createObjectURL(
            blob
          )

        const link =
          document.createElement('a')

        link.href = url

        link.download =
          'resumes.zip'

        document.body.appendChild(
          link
        )

        link.click()

        link.remove()

        window.URL.revokeObjectURL(
          url
        )
      } catch (apiError) {
        setError(
          apiError.response?.data?.message ||
            'ZIP download failed.'
        )
      }
    }

  const handleDelete = async (
    resumeId
  ) => {
    try {
      await api.delete(
        `/admin/resumes/${resumeId}`
      )

      setSelected((prev) =>
        prev.filter(
          (id) => id !== resumeId
        )
      )

      await fetchAdminData()
    } catch (apiError) {
      setError(
        apiError.response?.data?.message ||
          'Unable to delete resume.'
      )
    }
  }

  if (loading) {
    return (
      <p>
        Loading admin dashboard...
      </p>
    )
  }

  return (
    <div className="page-grid admin-layout">
      <section className="panel">
        <h2>Users</h2>

        <div className="list-stack">
          {users.map(
            (user) => (
              <div
                key={user.id}
                className="list-item"
              >
                <div>
                  <strong>
                    {user.name}
                  </strong>

                  <p>
                    {user.email}
                  </p>
                </div>

                <span className="badge">
                  {user.role}
                </span>
              </div>
            )
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Resumes</h2>

          <button
            type="button"
            onClick={
              handleZipDownload
            }
            disabled={
              selected.length === 0
            }
          >
            Download ZIP
          </button>
        </div>

        {error && (
          <p className="error-text">
            {error}
          </p>
        )}

        {resumes.length === 0 ? (
          <p>
            No resumes uploaded.
          </p>
        ) : (
          <div className="resume-list">
            {resumes.map(
              (resume) => (
                <div
                  key={resume.id}
                  className="resume-card admin-card"
                >
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={selected.includes(
                        resume.id
                      )}
                      onChange={() =>
                        toggleSelection(
                          resume.id
                        )
                      }
                    />

                    <span>
                      {
                        resume.original_name
                      }
                    </span>
                  </label>

                  <div>
                    <p>
                      {
                        resume.user_name
                      }
                    </p>

                    <small>
                      {
                        resume.user_email
                      }
                    </small>
                  </div>

                  <div className="inline-actions">
                    <button
                      type="button"
                      onClick={() =>
                        handleAdminDownload(
                          resume.id,
                          resume.original_name
                        )
                      }
                    >
                      Download
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        handleDelete(
                          resume.id
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </section>
    </div>
  )
}

function LandingPage() {
  return (
    <div className="landing">
      <h2>
        Resume Workflow Made Simple
      </h2>

      <p>
        Upload, manage, and review
        resumes with a secure user
        and admin dashboard.
      </p>

      <div className="cta-row">
        <Link
          className="primary"
          to="/login"
        >
          Login
        </Link>

        <Link
          className="secondary"
          to="/register"
        >
          Register
        </Link>
      </div>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route
              path="/"
              element={
                <LandingPage />
              }
            />

            <Route
              path="/login"
              element={
                <LoginPage />
              }
            />

            <Route
              path="/register"
              element={
                <RegisterPage />
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute
                  requiredRole="admin"
                >
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={
                <Navigate
                  to="/"
                  replace
                />
              }
            />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App