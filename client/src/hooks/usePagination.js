import { useState, useEffect, useCallback } from 'react'

function usePagination(fetchData, options = {}) {
  const {
    defaultPageSize = 10,
    immediate = true,
    defaultFilters = {},
  } = options

  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: defaultPageSize,
  })
  const [filters, setFilters] = useState(defaultFilters)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchData({
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters,
      })

      const recordKey = Object.keys(result).find(
        (key) =>
          key !== 'total' && key !== 'page' && key !== 'pageSize'
      )

      if (recordKey) {
        setData(result[recordKey] || [])
        setTotal(result.total || 0)
      } else {
        setData(result || [])
      }
    } catch (error) {
      console.error('Failed to load data:', error)
      setData([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [fetchData, pagination.current, pagination.pageSize, filters])

  useEffect(() => {
    if (immediate) {
      loadData()
    }
  }, [loadData, immediate])

  const handlePageChange = useCallback((page, pageSize) => {
    setPagination({ current: page, pageSize })
  }, [])

  const handleFilterChange = useCallback((newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
    setPagination((prev) => ({ ...prev, current: 1 }))
  }, [])

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters)
    setPagination((prev) => ({ ...prev, current: 1 }))
  }, [defaultFilters])

  const tablePagination = {
    ...pagination,
    total,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total) => `共 ${total} 条记录`,
    onChange: handlePageChange,
  }

  return {
    loading,
    data,
    setData,
    total,
    pagination,
    filters,
    setFilters,
    tablePagination,
    loadData,
    handlePageChange,
    handleFilterChange,
    resetFilters,
  }
}

export default usePagination
