import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../contexts/AuthContext'
import Container from '../ui/Container'

const RequireAuth = () => {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <Container className="py-12">
        <p role="status" className="text-sm text-ink-muted">
          Carregando...
        </p>
      </Container>
    )
  }

  if (status === 'guest') {
    // Guarda também a query string (ex.: ?session_id=... na volta do Stripe).
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    )
  }

  return <Outlet />
}

export default RequireAuth