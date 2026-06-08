import { useState, useEffect, useCallback } from 'react'

const ROLES = {
  ADMIN: 'admin',
  JUDGE: 'judge',
  COLLABORATOR: 'collaborator',
}

const getUserFromStorage = () => {
  try {
    const userStr = localStorage.getItem('user')
    return userStr ? JSON.parse(userStr) : null
  } catch {
    return null
  }
}

function useAuth() {
  const [user, setUser] = useState(getUserFromStorage())
  const [token, setToken] = useState(localStorage.getItem('token'))

  useEffect(() => {
    const handleStorageChange = () => {
      setUser(getUserFromStorage())
      setToken(localStorage.getItem('token'))
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const login = useCallback((token, user) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    setToken(token)
    setUser(user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }, [])

  const hasRole = useCallback(
    (...roles) => {
      if (!user || !user.role) return false
      return roles.includes(user.role)
    },
    [user]
  )

  const isAdmin = useCallback(() => {
    return hasRole(ROLES.ADMIN)
  }, [hasRole])

  const isJudge = useCallback(() => {
    return hasRole(ROLES.JUDGE)
  }, [hasRole])

  const isCollaborator = useCallback(() => {
    return hasRole(ROLES.COLLABORATOR)
  }, [hasRole])

  const canManageCases = useCallback(() => {
    return hasRole(ROLES.ADMIN, ROLES.JUDGE)
  }, [hasRole])

  const canManageClues = useCallback(() => {
    return hasRole(ROLES.ADMIN, ROLES.COLLABORATOR)
  }, [hasRole])

  const canReviewClues = useCallback(() => {
    return hasRole(ROLES.ADMIN, ROLES.JUDGE)
  }, [hasRole])

  const canManageRestorations = useCallback(() => {
    return hasRole(ROLES.ADMIN, ROLES.JUDGE)
  }, [hasRole])

  const canViewAllCourts = useCallback(() => {
    return hasRole(ROLES.ADMIN)
  }, [hasRole])

  const canViewAllDepartments = useCallback(() => {
    return hasRole(ROLES.ADMIN)
  }, [hasRole])

  const getDataScope = useCallback(() => {
    if (!user) return { type: 'none' }

    if (user.role === ROLES.ADMIN) {
      return { type: 'all' }
    } else if (user.role === ROLES.JUDGE) {
      return { type: 'court', courtId: user.courtId }
    } else if (user.role === ROLES.COLLABORATOR) {
      return { type: 'department', department: user.department }
    }

    return { type: 'none' }
  }, [user])

  const hasAccessToCourt = useCallback(
    (courtId) => {
      if (!user) return false
      if (user.role === ROLES.ADMIN) return true
      if (user.role === ROLES.JUDGE) return user.courtId === courtId
      return false
    },
    [user]
  )

  const hasAccessToDepartment = useCallback(
    (department) => {
      if (!user) return false
      if (user.role === ROLES.ADMIN) return true
      if (user.role === ROLES.COLLABORATOR) return user.department === department
      return false
    },
    [user]
  )

  return {
    user,
    token,
    isAuthenticated: !!token && !!user,
    login,
    logout,
    hasRole,
    isAdmin,
    isJudge,
    isCollaborator,
    canManageCases,
    canManageClues,
    canReviewClues,
    canManageRestorations,
    canViewAllCourts,
    canViewAllDepartments,
    getDataScope,
    hasAccessToCourt,
    hasAccessToDepartment,
    ROLES,
  }
}

export default useAuth
