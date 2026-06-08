import { useState, useCallback } from 'react'
import { message, Modal } from 'antd'
import usePagination from './usePagination'
import useAuth from './useAuth'

function useListPage(fetchAPI, options = {}) {
  const {
    defaultPageSize = 10,
    defaultFilters = {},
    createAPI,
    updateAPI,
    deleteAPI,
  } = options

  const { canManageCases, canManageRestorations } = useAuth()

  const [modalVisible, setModalVisible] = useState(false)
  const [editingRecord, setEditingRecord] = useState(null)
  const [form] = useState(() => (options.Form ? options.Form.useForm()[0] : null))

  const fetchData = useCallback(
    async (params) => {
      return await fetchAPI(params)
    },
    [fetchAPI]
  )

  const pagination = usePagination(fetchData, {
    defaultPageSize,
    defaultFilters,
  })

  const handleCreate = useCallback(() => {
    setEditingRecord(null)
    setModalVisible(true)
    if (form) form.resetFields()
  }, [form])

  const handleEdit = useCallback(
    (record) => {
      setEditingRecord(record)
      setModalVisible(true)
      if (form) form.setFieldsValue(record)
    },
    [form]
  )

  const handleCloseModal = useCallback(() => {
    setModalVisible(false)
    setEditingRecord(null)
    if (form) form.resetFields()
  }, [form])

  const handleSubmit = useCallback(
    async (values, transformFn) => {
      try {
        const transformedValues = transformFn
          ? transformFn(values)
          : values

        if (editingRecord && updateAPI) {
          await updateAPI(editingRecord.id, transformedValues)
          message.success('更新成功')
        } else if (createAPI) {
          await createAPI(transformedValues)
          message.success('创建成功')
        }

        handleCloseModal()
        pagination.loadData()
      } catch (error) {
        console.error('Failed to submit:', error)
      }
    },
    [editingRecord, createAPI, updateAPI, handleCloseModal, pagination]
  )

  const handleDelete = useCallback(
    async (id, confirmMessage = '确定要删除这条记录吗？') => {
      if (!deleteAPI) return

      Modal.confirm({
        title: '确认删除',
        content: confirmMessage,
        onOk: async () => {
          try {
            await deleteAPI(id)
            message.success('删除成功')
            pagination.loadData()
          } catch (error) {
            console.error('Failed to delete:', error)
          }
        },
      })
    },
    [deleteAPI, pagination]
  )

  return {
    ...pagination,
    modalVisible,
    setModalVisible,
    editingRecord,
    setEditingRecord,
    form,
    handleCreate,
    handleEdit,
    handleCloseModal,
    handleSubmit,
    handleDelete,
    canManageCases,
    canManageRestorations,
  }
}

export default useListPage
